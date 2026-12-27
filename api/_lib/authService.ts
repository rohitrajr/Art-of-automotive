import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const ADMIN_EMAIL = 'rr9831204@gmail.com';
const FIREBASE_WEB_API_KEY =
  process.env.FIREBASE_WEB_API_KEY?.trim() ||
  process.env.VITE_FIREBASE_API_KEY?.trim() ||
  'AIzaSyAyUxKGZ4PXLh_g6ocFWvf9kVl5RMtaUPk';

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 16 * 1024;

const FORGOT_PASSWORD_GENERIC_MESSAGE =
  'If an account matches that username, a password reset link has been sent to its registered email address.';

export type AdminInitReason = 'ok' | 'missing' | 'invalid_format' | 'init_error';

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

interface ServiceAccountJson {
  project_id?: string;
  client_email?: string;
  private_key?: string;
  [key: string]: unknown;
}

interface RateEntry {
  count: number;
  resetAt: number;
}

export interface ServerlessRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
  on?: (event: string, listener: (...args: unknown[]) => void) => unknown;
}

export interface ServerlessResponse {
  statusCode?: number;
  setHeader: (name: string, value: string) => unknown;
  status?: (code: number) => ServerlessResponse;
  json?: (body: unknown) => unknown;
  end: (chunk?: string) => unknown;
}

const rateBuckets = new Map<string, RateEntry>();

function isRateLimited(bucketKey: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return false;
  }
  existing.count += 1;
  return existing.count > maxRequests;
}

export function getClientIpFromHeaders(
  headers: Record<string, string | string[] | undefined>,
  fallback = 'unknown'
): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0 && typeof forwarded[0] === 'string') {
    return forwarded[0].split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim();
  }
  return fallback || 'unknown';
}

function escapeRawNewlinesInJsonStrings(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === '\\') {
        out += ch;
        escaped = true;
      } else if (ch === '"') {
        out += ch;
        inString = false;
      } else if (ch === '\n') {
        out += '\\n';
      } else if (ch === '\r') {
        // skip CR
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
    }
  }
  return out;
}

let adminReady = false;
let adminInitReason: AdminInitReason = 'missing';
let adminInitHint: string | null = null;
let initializedFromRaw: string | undefined;

function parseServiceAccount(rawValue: string | undefined): ServiceAccountJson | null {
  const raw = rawValue?.trim();
  if (!raw) {
    adminInitReason = 'missing';
    adminInitHint = null;
    return null;
  }

  let text = raw
    .replace(/^\uFEFF/, '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .trim();

  // Unwrap accidental surrounding single or double quotes
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }

  if (!text.startsWith('{')) {
    try {
      const decoded = Buffer.from(text, 'base64').toString('utf8').trim();
      if (decoded.startsWith('{')) {
        text = decoded;
      } else {
        adminInitReason = 'invalid_format';
        adminInitHint =
          'The secret value does not start with "{" — paste the full contents of the downloaded service account .json file (not the filename or key ID).';
        return null;
      }
    } catch {
      adminInitReason = 'invalid_format';
      adminInitHint =
        'The secret value does not start with "{" — paste the full contents of the downloaded service account .json file.';
      return null;
    }
  }

  if (!text.endsWith('}')) {
    adminInitReason = 'invalid_format';
    adminInitHint =
      'The JSON looks cut off (missing closing "}"). Select ALL text inside the .json file and paste it again.';
    return null;
  }

  const normalized = escapeRawNewlinesInJsonStrings(text);

  try {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = JSON.parse(normalized);
    }
    // Handle double-encoded JSON string
    if (typeof parsed === 'string') {
      parsed = JSON.parse(escapeRawNewlinesInJsonStrings(parsed));
    }
    const obj = parsed as ServiceAccountJson;
    if (!obj || typeof obj !== 'object') {
      adminInitReason = 'invalid_format';
      adminInitHint = 'Parsed value is not a JSON object.';
      return null;
    }
    const missing: string[] = [];
    if (typeof obj.project_id !== 'string' || !obj.project_id) missing.push('project_id');
    if (typeof obj.client_email !== 'string' || !obj.client_email) missing.push('client_email');
    if (typeof obj.private_key !== 'string' || !obj.private_key) missing.push('private_key');
    if (missing.length > 0) {
      adminInitReason = 'invalid_format';
      adminInitHint = `JSON is missing required Firebase fields: ${missing.join(', ')}. Make sure you copied the service account key JSON (not the web config).`;
      return null;
    }
    return {
      ...obj,
      private_key: (obj.private_key as string).replace(/\\n/g, '\n'),
    };
  } catch (err) {
    adminInitReason = 'invalid_format';
    adminInitHint = `JSON syntax error (${err instanceof SyntaxError ? err.message.replace(/"[^"]*"/g, '[redacted]') : 'invalid syntax'}). Try copying the entire .json file again without editing it.`;
    return null;
  }
}

function ensureAdminInitialized(): void {
  const currentRaw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (adminReady && currentRaw === initializedFromRaw) {
    return;
  }
  if (!adminReady && currentRaw === initializedFromRaw && initializedFromRaw !== undefined) {
    return;
  }

  initializedFromRaw = currentRaw;
  adminReady = false;
  adminInitHint = null;

  try {
    const serviceAccount = parseServiceAccount(currentRaw);
    if (serviceAccount) {
      if (getApps().length === 0) {
        initializeApp({
          credential: cert(serviceAccount as Parameters<typeof cert>[0]),
          projectId: serviceAccount.project_id,
        });
      }
      adminReady = true;
      adminInitReason = 'ok';
      adminInitHint = null;
    }
  } catch {
    adminInitReason = 'init_error';
    adminInitHint =
      'FIREBASE_SERVICE_ACCOUNT_KEY was parsed, but Firebase Admin failed to initialize. Verify the replacement key is active.';
    console.error('Firebase Admin init failed.');
  }
}

// Eagerly check once at module load for faster first request.
ensureAdminInitialized();

function getAdminServices() {
  ensureAdminInitialized();
  if (!adminReady) return null;
  return {
    adminAuth: getAuth(),
    adminDb: getFirestore(),
  };
}

function normalizeUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!USERNAME_RE.test(trimmed)) return null;
  return trimmed;
}

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 180 || !EMAIL_RE.test(trimmed)) return null;
  return trimmed;
}

function asRecord(input: unknown): Record<string, unknown> {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    return input as Record<string, unknown>;
  }
  return {};
}

async function verifyPasswordWithIdentityToolkit(
  email: string,
  password: string
): Promise<boolean> {
  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
    FIREBASE_WEB_API_KEY
  )}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      password,
      returnSecureToken: false,
    }),
  });
  return res.ok;
}

async function triggerPasswordResetEmail(email: string): Promise<void> {
  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(
    FIREBASE_WEB_API_KEY
  )}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestType: 'PASSWORD_RESET',
      email,
    }),
  });
  if (!res.ok) {
    console.warn(`Firebase password reset request returned HTTP ${res.status}`);
  }
}

export function handleAuthHealth(): ApiResult {
  ensureAdminInitialized();
  const messages: Record<AdminInitReason, string> = {
    ok: 'Username authentication server is active.',
    missing:
      'FIREBASE_SERVICE_ACCOUNT_KEY is not set in the server environment yet. Add it in your hosting environment variables.',
    invalid_format:
      'FIREBASE_SERVICE_ACCOUNT_KEY was found, but its value is not valid Firebase service account JSON (or base64 JSON).',
    init_error:
      'FIREBASE_SERVICE_ACCOUNT_KEY was parsed, but Firebase Admin failed to initialize. Verify the replacement key is active.',
  };

  return {
    status: 200,
    body: {
      configured: adminReady,
      reason: adminInitReason,
      message: adminInitHint || messages[adminInitReason],
    },
  };
}

export async function handleAuthRegister(rawBody: unknown, ip: string): Promise<ApiResult> {
  if (isRateLimited(`reg:${ip}`, 10, 15 * 60 * 1000)) {
    return {
      status: 429,
      body: { error: 'Too many registration attempts. Please try again later.' },
    };
  }

  const services = getAdminServices();
  if (!services) {
    return {
      status: 503,
      body: {
        error:
          'Server authentication is not configured yet. Add FIREBASE_SERVICE_ACCOUNT_KEY in Secrets to enable customer registration.',
        code: 'SERVER_AUTH_UNCONFIGURED',
      },
    };
  }

  const body = asRecord(rawBody);
  const username = normalizeUsername(body.username);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

  if (!username) {
    return {
      status: 400,
      body: {
        error: 'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.',
      },
    };
  }
  if (!email) {
    return { status: 400, body: { error: 'Please enter a valid recovery email address.' } };
  }
  if (email === ADMIN_EMAIL.toLowerCase()) {
    return {
      status: 400,
      body: {
        error: 'This email address is reserved for the administrator Google account.',
      },
    };
  }
  if (password.length < 8 || password.length > 128) {
    return { status: 400, body: { error: 'Password must be between 8 and 128 characters.' } };
  }
  if (password !== confirmPassword) {
    return { status: 400, body: { error: 'Password and confirmation do not match.' } };
  }

  const usernameLower = username.toLowerCase();
  const { adminAuth, adminDb } = services;
  const usernameRef = adminDb.collection('usernames').doc(usernameLower);

  let reserved = false;
  try {
    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(usernameRef);
      if (snap.exists) {
        throw new Error('USERNAME_TAKEN');
      }
      tx.create(usernameRef, {
        uid: 'pending',
        createdAt: FieldValue.serverTimestamp(),
      });
    });
    reserved = true;
  } catch (err) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      return {
        status: 409,
        body: { error: 'That username is already taken. Please choose another.' },
      };
    }
    console.error('Username reservation error');
    return {
      status: 500,
      body: { error: 'Could not verify username availability right now.' },
    };
  }

  let createdUid: string | null = null;
  try {
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: username,
      emailVerified: false,
    });
    createdUid = userRecord.uid;

    const batch = adminDb.batch();
    batch.set(usernameRef, {
      uid: userRecord.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
    batch.set(adminDb.collection('customers').doc(userRecord.uid), {
      username,
      usernameLower,
      email,
      createdAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();

    const customToken = await adminAuth.createCustomToken(userRecord.uid);
    return { status: 201, body: { customToken, username } };
  } catch (err) {
    if (createdUid) {
      await adminAuth.deleteUser(createdUid).catch(() => {});
    }
    if (reserved) {
      await usernameRef.delete().catch(() => {});
    }
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/email-already-exists') {
      return {
        status: 409,
        body: {
          error:
            'An account with that recovery email already exists. Try signing in or resetting your password.',
        },
      };
    }
    if (code === 'auth/invalid-password' || code === 'auth/weak-password') {
      return {
        status: 400,
        body: { error: 'Password does not meet security requirements (minimum 8 characters).' },
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        status: 503,
        body: {
          error:
            'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.',
        },
      };
    }
    console.error('Customer registration failed:', code || 'unknown');
    return {
      status: 500,
      body: { error: 'Unable to create account right now. Please try again.' },
    };
  }
}

export async function handleAuthLogin(rawBody: unknown, ip: string): Promise<ApiResult> {
  const body = asRecord(rawBody);
  const username = normalizeUsername(body.username);
  const password = typeof body.password === 'string' ? body.password : '';
  const usernameLower = username ? username.toLowerCase() : 'invalid';

  if (
    isRateLimited(`login-ip:${ip}`, 20, 10 * 60 * 1000) ||
    isRateLimited(`login-user:${ip}:${usernameLower}`, 8, 10 * 60 * 1000)
  ) {
    return {
      status: 429,
      body: { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' },
    };
  }

  const services = getAdminServices();
  if (!services) {
    return {
      status: 503,
      body: {
        error:
          'Server authentication is not configured yet. Add FIREBASE_SERVICE_ACCOUNT_KEY in Secrets to enable username login.',
        code: 'SERVER_AUTH_UNCONFIGURED',
      },
    };
  }

  if (!username || password.length === 0 || password.length > 128) {
    return { status: 401, body: { error: 'Invalid username or password.' } };
  }

  const { adminAuth, adminDb } = services;
  try {
    const unameSnap = await adminDb.collection('usernames').doc(usernameLower).get();
    if (!unameSnap.exists) {
      return { status: 401, body: { error: 'Invalid username or password.' } };
    }

    const uid = unameSnap.get('uid');
    if (typeof uid !== 'string' || !uid || uid === 'pending') {
      return { status: 401, body: { error: 'Invalid username or password.' } };
    }

    const authUser = await adminAuth.getUser(uid);
    if (!authUser.email) {
      return { status: 401, body: { error: 'Invalid username or password.' } };
    }

    // Block admin email from signing in via customer username/password route
    if (authUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      return {
        status: 403,
        body: {
          error: 'Administrator accounts must sign in with Google at /admin.',
        },
      };
    }

    const valid = await verifyPasswordWithIdentityToolkit(authUser.email, password);
    if (!valid) {
      return { status: 401, body: { error: 'Invalid username or password.' } };
    }

    const customToken = await adminAuth.createCustomToken(uid);
    return { status: 200, body: { customToken, username: authUser.displayName || username } };
  } catch {
    return { status: 401, body: { error: 'Invalid username or password.' } };
  }
}

export async function handleAuthForgotPassword(rawBody: unknown, ip: string): Promise<ApiResult> {
  if (isRateLimited(`reset:${ip}`, 8, 15 * 60 * 1000)) {
    return {
      status: 429,
      body: { error: 'Too many password reset requests. Please try again later.' },
    };
  }

  const services = getAdminServices();
  if (!services) {
    return {
      status: 503,
      body: {
        error:
          'Server authentication is not configured yet. Add FIREBASE_SERVICE_ACCOUNT_KEY in Secrets to enable password reset emails.',
        code: 'SERVER_AUTH_UNCONFIGURED',
      },
    };
  }

  const body = asRecord(rawBody);
  const username = normalizeUsername(body.username);
  if (!username) {
    return { status: 200, body: { ok: true, message: FORGOT_PASSWORD_GENERIC_MESSAGE } };
  }

  const { adminAuth, adminDb } = services;
  try {
    const unameSnap = await adminDb.collection('usernames').doc(username.toLowerCase()).get();
    if (unameSnap.exists) {
      const uid = unameSnap.get('uid');
      if (typeof uid === 'string' && uid && uid !== 'pending') {
        const authUser = await adminAuth.getUser(uid);
        if (authUser.email && authUser.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
          await triggerPasswordResetEmail(authUser.email);
        }
      }
    }
  } catch {
    // Never disclose account existence or lookup errors on forgot-password
  }

  return { status: 200, body: { ok: true, message: FORGOT_PASSWORD_GENERIC_MESSAGE } };
}

export function sendApiResult(res: ServerlessResponse, result: ApiResult): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (typeof res.status === 'function') {
    const next = res.status(result.status);
    if (typeof next.json === 'function') {
      next.json(result.body);
      return;
    }
    next.end(JSON.stringify(result.body));
    return;
  }
  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}

export async function readJsonBody(
  req: ServerlessRequest
): Promise<{ ok: true; data: unknown } | { ok: false; result: ApiResult }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return { ok: false, result: { status: 413, body: { error: 'Request payload too large.' } } };
      }
      try {
        return { ok: true, data: req.body ? JSON.parse(req.body) : {} };
      } catch {
        return { ok: false, result: { status: 400, body: { error: 'Invalid JSON body.' } } };
      }
    }
    return { ok: true, data: req.body };
  }

  if (typeof req.on !== 'function') {
    return { ok: true, data: {} };
  }

  return new Promise((resolve) => {
    let size = 0;
    const chunks: Buffer[] = [];
    let settled = false;

    const finish = (outcome: { ok: true; data: unknown } | { ok: false; result: ApiResult }) => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };

    req.on?.('data', (chunk: unknown) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      size += buf.length;
      if (size > MAX_BODY_BYTES) {
        finish({ ok: false, result: { status: 413, body: { error: 'Request payload too large.' } } });
        return;
      }
      chunks.push(buf);
    });

    req.on?.('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        finish({ ok: true, data: {} });
        return;
      }
      try {
        finish({ ok: true, data: JSON.parse(raw) });
      } catch {
        finish({ ok: false, result: { status: 400, body: { error: 'Invalid JSON body.' } } });
      }
    });

    req.on?.('error', () => {
      finish({ ok: false, result: { status: 400, body: { error: 'Failed to read request body.' } } });
    });
  });
}

export function methodNotAllowed(res: ServerlessResponse, allow: string): void {
  res.setHeader('Allow', allow);
  sendApiResult(res, {
    status: 405,
    body: { error: `Method not allowed. Use ${allow}.` },
  });
}
