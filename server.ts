import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ADMIN_EMAIL = 'rr9831204@gmail.com';
const FIREBASE_WEB_API_KEY =
  process.env.VITE_FIREBASE_API_KEY?.trim() || 'AIzaSyAyUxKGZ4PXLh_g6ocFWvf9kVl5RMtaUPk';

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FORGOT_PASSWORD_GENERIC_MESSAGE =
  'If an account matches that username, a password reset link has been sent to its registered email address.';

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

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

let adminInitReason: 'ok' | 'missing' | 'invalid_format' | 'init_error' = 'missing';
let adminInitHint: string | null = null;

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

function parseServiceAccount(): ServiceAccountJson | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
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

let adminReady = false;
let adminInitError: string | null = null;

try {
  const serviceAccount = parseServiceAccount();
  if (serviceAccount) {
    if (getApps().length === 0) {
      initializeApp({
        credential: cert(serviceAccount as Parameters<typeof cert>[0]),
        projectId: serviceAccount.project_id,
      });
    }
    adminReady = true;
    adminInitReason = 'ok';
  }
} catch (err) {
  adminInitReason = 'init_error';
  adminInitError = err instanceof Error ? err.message : 'Unable to initialize Firebase Admin SDK.';
  console.error('Firebase Admin init failed:', adminInitError);
}

function getAdminServices() {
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
    const status = res.status;
    console.warn(`Firebase password reset request returned HTTP ${status}`);
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/auth/health', (_req, res) => {
    const messages: Record<typeof adminInitReason, string> = {
      ok: 'Username authentication server is active.',
      missing:
        'FIREBASE_SERVICE_ACCOUNT_KEY is not set in the server environment yet. Add it in AI Studio Settings → Secrets.',
      invalid_format:
        'FIREBASE_SERVICE_ACCOUNT_KEY was found, but its value is not valid Firebase service account JSON (or base64 JSON).',
      init_error:
        'FIREBASE_SERVICE_ACCOUNT_KEY was parsed, but Firebase Admin failed to initialize. Verify the replacement key is active.',
    };
    res.json({
      configured: adminReady,
      reason: adminInitReason,
      message: adminInitHint || messages[adminInitReason],
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`reg:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
      return;
    }

    const services = getAdminServices();
    if (!services) {
      res.status(503).json({
        error:
          'Server authentication is not configured yet. Add FIREBASE_SERVICE_ACCOUNT_KEY in Secrets to enable customer registration.',
        code: 'SERVER_AUTH_UNCONFIGURED',
      });
      return;
    }

    const username = normalizeUsername(req.body?.username);
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!username) {
      res.status(400).json({
        error: 'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.',
      });
      return;
    }
    if (!email) {
      res.status(400).json({ error: 'Please enter a valid recovery email address.' });
      return;
    }
    if (email === ADMIN_EMAIL.toLowerCase()) {
      res.status(400).json({
        error: 'This email address is reserved for the administrator Google account.',
      });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password and confirmation do not match.' });
      return;
    }

    const usernameLower = username.toLowerCase();
    const { adminAuth, adminDb } = services;
    const usernameRef = adminDb.collection('usernames').doc(usernameLower);

    // Reserve username atomically before creating the Auth user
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
        res.status(409).json({ error: 'That username is already taken. Please choose another.' });
        return;
      }
      console.error('Username reservation error');
      res.status(500).json({ error: 'Could not verify username availability right now.' });
      return;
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
      res.status(201).json({ customToken, username });
    } catch (err) {
      if (createdUid) {
        await adminAuth.deleteUser(createdUid).catch(() => {});
      }
      if (reserved) {
        await usernameRef.delete().catch(() => {});
      }
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/email-already-exists') {
        res.status(409).json({
          error: 'An account with that recovery email already exists. Try signing in or resetting your password.',
        });
        return;
      }
      if (code === 'auth/invalid-password' || code === 'auth/weak-password') {
        res.status(400).json({ error: 'Password does not meet security requirements (minimum 8 characters).' });
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        res.status(503).json({
          error: 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.',
        });
        return;
      }
      console.error('Customer registration failed:', code || 'unknown');
      res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const ip = getClientIp(req);
    const username = normalizeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const usernameLower = username ? username.toLowerCase() : 'invalid';

    if (
      isRateLimited(`login-ip:${ip}`, 20, 10 * 60 * 1000) ||
      isRateLimited(`login-user:${ip}:${usernameLower}`, 8, 10 * 60 * 1000)
    ) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes and try again.' });
      return;
    }

    const services = getAdminServices();
    if (!services) {
      res.status(503).json({
        error:
          'Server authentication is not configured yet. Add FIREBASE_SERVICE_ACCOUNT_KEY in Secrets to enable username login.',
        code: 'SERVER_AUTH_UNCONFIGURED',
      });
      return;
    }

    if (!username || password.length === 0 || password.length > 128) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const { adminAuth, adminDb } = services;
    try {
      const unameSnap = await adminDb.collection('usernames').doc(usernameLower).get();
      if (!unameSnap.exists) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      const uid = unameSnap.get('uid');
      if (typeof uid !== 'string' || !uid || uid === 'pending') {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      const authUser = await adminAuth.getUser(uid);
      if (!authUser.email) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      // Block admin email from signing in via customer username/password route
      if (authUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        res.status(403).json({
          error: 'Administrator accounts must sign in with Google at /admin.',
        });
        return;
      }

      const valid = await verifyPasswordWithIdentityToolkit(authUser.email, password);
      if (!valid) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      const customToken = await adminAuth.createCustomToken(uid);
      res.json({ customToken, username: authUser.displayName || username });
    } catch {
      res.status(401).json({ error: 'Invalid username or password.' });
    }
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`reset:${ip}`, 8, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many password reset requests. Please try again later.' });
      return;
    }

    const services = getAdminServices();
    if (!services) {
      res.status(503).json({
        error:
          'Server authentication is not configured yet. Add FIREBASE_SERVICE_ACCOUNT_KEY in Secrets to enable password reset emails.',
        code: 'SERVER_AUTH_UNCONFIGURED',
      });
      return;
    }

    const username = normalizeUsername(req.body?.username);
    if (!username) {
      // Return identical message so username validity cannot be probed
      res.json({ ok: true, message: FORGOT_PASSWORD_GENERIC_MESSAGE });
      return;
    }

    const { adminAuth, adminDb } = services;
    try {
      const unameSnap = await adminDb
        .collection('usernames')
        .doc(username.toLowerCase())
        .get();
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

    res.json({ ok: true, message: FORGOT_PASSWORD_GENERIC_MESSAGE });
  });

  // Frontend mounting: Vite middleware in dev, static dist in prod
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
