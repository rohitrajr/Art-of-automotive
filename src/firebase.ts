import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCustomToken,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  DEFAULT_FOUR_CARS,
  type BookingRequestRecord,
  type CarRecord,
  type RequestStatus,
} from './types/fleet';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const defaultFirebaseConfig = {
  apiKey: 'AIzaSyAyUxKGZ4PXLh_g6ocFWvf9kVl5RMtaUPk',
  authDomain: 'art-of-automotive.firebaseapp.com',
  projectId: 'art-of-automotive',
  storageBucket: 'art-of-automotive.firebasestorage.app',
  messagingSenderId: '926524294774',
  appId: '1:926524294774:web:f9841b7909c12884994157',
  measurementId: 'G-DV5WGN2LRE',
};

const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || defaultFirebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || defaultFirebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || defaultFirebaseConfig.projectId,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || defaultFirebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
    defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || defaultFirebaseConfig.appId,
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || defaultFirebaseConfig.measurementId,
  databaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim() || '',
};

export const isFirebaseConfigured = Boolean(
  envConfig.apiKey &&
    envConfig.authDomain &&
    envConfig.projectId &&
    envConfig.appId
);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  appInstance = initializeApp({
    apiKey: envConfig.apiKey,
    authDomain: envConfig.authDomain,
    projectId: envConfig.projectId,
    storageBucket: envConfig.storageBucket || undefined,
    messagingSenderId: envConfig.messagingSenderId || undefined,
    appId: envConfig.appId,
    measurementId: envConfig.measurementId || undefined,
  });
  authInstance = getAuth(appInstance);
  dbInstance = envConfig.databaseId
    ? getFirestore(appInstance, envConfig.databaseId)
    : getFirestore(appInstance);

  if (typeof window !== 'undefined' && envConfig.measurementId) {
    isAnalyticsSupported()
      .then((supported) => {
        if (supported && appInstance) {
          getAnalytics(appInstance);
        }
      })
      .catch(() => {
        // Ignore Analytics errors in restricted or ad-blocked browser contexts
      });
  }
}

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  const usesGoogle = Boolean(user.providerData?.some((p) => p.providerId === 'google.com'));
  return usesGoogle && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatUserFriendlyFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Permission denied by Firestore rules. Publish firestore.rules in the art-of-automotive Firebase Console or sign in with an authorized account.';
      }
      if (parsed.error.toLowerCase().includes('offline')) {
        return 'Unable to reach Cloud Firestore (client appears offline). Check your connection and Firebase config.';
      }
      return parsed.error;
    }
  } catch {
    // Plain message fallback
  }
  if (raw.toLowerCase().includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (raw.toLowerCase().includes('popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Please allow popups and try again.';
  }
  if (raw.toLowerCase().includes('unauthorized-domain')) {
    return 'This preview domain is not authorized yet in Firebase Authentication. Add it under Authentication → Settings → Authorized domains in Firebase Console.';
  }
  if (raw.toLowerCase().includes('operation-not-allowed')) {
    return 'Google sign-in is not enabled yet in Firebase Console. Enable Google under Authentication → Sign-in method.';
  }
  return raw || 'Something went wrong while communicating with Firebase.';
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<{ ok: boolean; error?: string }> {
  if (!db) {
    return {
      ok: false,
      error: 'Firebase environment variables are not configured yet.',
    };
  }
  if (connectionTested) return { ok: true };
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return { ok: false, error: 'Firestore client is offline. Verify your Firebase config.' };
    }
    return { ok: true };
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  if (!auth) {
    throw new Error(
      'Firebase Authentication is not configured yet. Please connect your Firebase project first.'
    );
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithCustomerToken(customToken: string): Promise<User> {
  if (!auth) {
    throw new Error('Firebase Authentication is not configured yet.');
  }
  const cred = await signInWithCustomToken(auth, customToken);
  return cred.user;
}

export async function checkServerAuthHealth(): Promise<{ configured: boolean; message?: string }> {
  try {
    const res = await fetch('/api/auth/health');
    if (!res.ok) return { configured: false };
    const data = (await res.json()) as { configured?: boolean; message?: string };
    return { configured: Boolean(data.configured), message: data.message };
  } catch {
    return { configured: false };
  }
}

export async function registerCustomerViaServer(payload: {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<{ username: string; user: User }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    customToken?: string;
    username?: string;
    error?: string;
  };
  if (!res.ok || !data.customToken) {
    throw new Error(data.error || 'Could not create your account. Please try again.');
  }
  const user = await signInWithCustomerToken(data.customToken);
  return { username: data.username || payload.username, user };
}

export async function loginCustomerViaServer(payload: {
  username: string;
  password: string;
}): Promise<{ username: string; user: User }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    customToken?: string;
    username?: string;
    error?: string;
  };
  if (!res.ok || !data.customToken) {
    throw new Error(data.error || 'Invalid username or password.');
  }
  const user = await signInWithCustomerToken(data.customToken);
  return { username: data.username || payload.username, user };
}

export async function requestPasswordResetViaServer(username: string): Promise<string> {
  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to process password reset request right now.');
  }
  return (
    data.message ||
    'If an account matches that username, a password reset link has been sent to its registered email address.'
  );
}

export async function signOutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

// --- CAR CRUD (Admin only via Firestore Rules) ---

export async function createCarDoc(
  payload: Omit<CarRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const path = 'cars';
  try {
    const docRef = await addDoc(collection(db, path), {
      name: payload.name.trim(),
      details: payload.details.trim(),
      image: payload.image,
      ridePrice: payload.ridePrice,
      rentPrice: payload.rentPrice,
      available: Boolean(payload.available),
      hidden: Boolean(payload.hidden),
      scenePreset: payload.scenePreset,
      sortOrder: Number.isFinite(payload.sortOrder) ? payload.sortOrder : 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCarDoc(
  carId: string,
  updates: Partial<
    Pick<
      CarRecord,
      'name' | 'details' | 'image' | 'ridePrice' | 'rentPrice' | 'available' | 'hidden' | 'scenePreset' | 'sortOrder'
    >
  >
): Promise<void> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const path = `cars/${carId}`;
  try {
    await updateDoc(doc(db, 'cars', carId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCarDoc(carId: string): Promise<void> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const path = `cars/${carId}`;
  try {
    await deleteDoc(doc(db, 'cars', carId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicitly triggered by admin only: imports the 4 main project cars into Firestore
 * with null prices (never inventing prices) so they can be edited, priced, hidden, or deleted.
 */
export async function importDefaultFourCarsToFirestore(existingIds: Set<string>): Promise<number> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const toCreate = DEFAULT_FOUR_CARS.filter((c) => !existingIds.has(c.id));
  if (toCreate.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const car of toCreate) {
      const ref = doc(db, 'cars', car.id);
      batch.set(ref, {
        name: car.name,
        details: car.details,
        image: car.image,
        ridePrice: null,
        rentPrice: null,
        available: car.available,
        hidden: car.hidden,
        scenePreset: car.scenePreset,
        sortOrder: car.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return toCreate.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'cars');
  }
}

export async function ensureCarDocExists(car: Omit<CarRecord, 'createdAt' | 'updatedAt'>): Promise<void> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const ref = doc(db, 'cars', car.id);
  try {
    await setDoc(ref, {
      name: car.name,
      details: car.details,
      image: car.image,
      ridePrice: car.ridePrice,
      rentPrice: car.rentPrice,
      available: car.available,
      hidden: car.hidden,
      scenePreset: car.scenePreset,
      sortOrder: car.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `cars/${car.id}`);
  }
}

// --- BOOKING REQUEST CRUD ---

export interface NewBookingPayload {
  type: 'ride' | 'rent';
  carId: string;
  carName: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  returnDate: string;
  pickup: string;
  message: string;
  emailOverride?: string;
}

export async function createBookingRequest(
  user: User,
  payload: NewBookingPayload
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const email = (user.email || payload.emailOverride || '').trim();
  if (!email) {
    throw new Error('Your account is missing a registered email address. Please sign in again.');
  }

  const path = 'requests';
  try {
    const docRef = await addDoc(collection(db, path), {
      userId: user.uid,
      email,
      type: payload.type,
      carId: payload.carId,
      carName: payload.carName.slice(0, 100),
      name: payload.name.trim().slice(0, 100),
      phone: payload.phone.trim().slice(0, 32),
      date: payload.date,
      time: payload.time,
      returnDate: payload.type === 'rent' ? payload.returnDate : '',
      pickup: payload.pickup.trim().slice(0, 200),
      message: payload.message.trim().slice(0, 1000),
      status: 'Pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelPendingRequest(requestId: string): Promise<void> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const path = `requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'requests', requestId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateRequest(
  requestId: string,
  status: RequestStatus,
  adminNote: string
): Promise<void> {
  if (!db) throw new Error('Firebase is not configured yet.');
  const path = `requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'requests', requestId), {
      status,
      adminNote: adminNote.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type { BookingRequestRecord };
