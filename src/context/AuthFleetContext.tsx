import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  checkServerAuthHealth,
  db,
  formatUserFriendlyFirestoreError,
  handleFirestoreError,
  isAdminUser,
  isFirebaseConfigured,
  loginCustomerViaServer,
  OperationType,
  registerCustomerViaServer,
  requestPasswordResetViaServer,
  signInWithGooglePopup,
  signOutFirebase,
  testFirestoreConnection,
} from '../firebase';
import {
  DEFAULT_FOUR_CARS,
  type BookingRequestRecord,
  type CarRecord,
  type CustomerProfileRecord,
} from '../types/fleet';

interface AuthFleetContextValue {
  firebaseConfigured: boolean;
  serverAuthConfigured: boolean;
  serverAuthMessage: string | null;
  connectionError: string | null;
  authReady: boolean;
  user: User | null;
  customerProfile: CustomerProfileRecord | null;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  registerCustomer: (payload: {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<User | null>;
  loginCustomer: (payload: { username: string; password: string }) => Promise<User | null>;
  requestPasswordReset: (username: string) => Promise<string>;
  signOut: () => Promise<void>;

  cars: CarRecord[];
  visibleCars: CarRecord[];
  firestoreCarIds: string[];
  carsLoadedFromFirestore: boolean;
  carsLoading: boolean;
  carsError: string | null;

  userRequests: BookingRequestRecord[];
  userRequestsLoading: boolean;
  userRequestsError: string | null;

  adminRequests: BookingRequestRecord[];
  adminRequestsLoading: boolean;
  adminRequestsError: string | null;

  adminCustomers: CustomerProfileRecord[];
  adminCustomersLoading: boolean;
  adminCustomersError: string | null;
}

const AuthFleetContext = createContext<AuthFleetContextValue | null>(null);

export const AuthFleetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [firestoreCars, setFirestoreCars] = useState<CarRecord[]>([]);
  const [carsLoadedFromFirestore, setCarsLoadedFromFirestore] = useState(false);
  const [carsLoading, setCarsLoading] = useState(isFirebaseConfigured);
  const [carsError, setCarsError] = useState<string | null>(null);

  const [userRequests, setUserRequests] = useState<BookingRequestRecord[]>([]);
  const [userRequestsLoading, setUserRequestsLoading] = useState(false);
  const [userRequestsError, setUserRequestsError] = useState<string | null>(null);

  const [serverAuthConfigured, setServerAuthConfigured] = useState(false);
  const [serverAuthMessage, setServerAuthMessage] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfileRecord | null>(null);

  const [adminRequests, setAdminRequests] = useState<BookingRequestRecord[]>([]);
  const [adminRequestsLoading, setAdminRequestsLoading] = useState(false);
  const [adminRequestsError, setAdminRequestsError] = useState<string | null>(null);

  const [adminCustomers, setAdminCustomers] = useState<CustomerProfileRecord[]>([]);
  const [adminCustomersLoading, setAdminCustomersLoading] = useState(false);
  const [adminCustomersError, setAdminCustomersError] = useState<string | null>(null);

  const isAdmin = useMemo(() => isAdminUser(user), [user]);

  // Startup connection + server auth health check
  useEffect(() => {
    checkServerAuthHealth().then((health) => {
      setServerAuthConfigured(health.configured);
      setServerAuthMessage(health.message || null);
    });
    if (!isFirebaseConfigured) return;
    testFirestoreConnection().then((res) => {
      if (!res.ok && res.error) setConnectionError(res.error);
    });
  }, []);

  // Auth listener
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Cars live listener (public reads for visible cars; admin reads hidden cars too)
  useEffect(() => {
    if (!db || !authReady) {
      setCarsLoading(false);
      return;
    }

    setCarsLoading(true);
    setCarsError(null);

    const carsCol = collection(db, 'cars');
    const carsQuery = isAdmin
      ? query(carsCol, orderBy('sortOrder', 'asc'), limit(100))
      : query(carsCol, where('hidden', '==', false), limit(100));

    const unsubscribe = onSnapshot(
      carsQuery,
      (snapshot) => {
        const list: CarRecord[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<CarRecord, 'id'>;
          return {
            id: d.id,
            name: String(data.name || ''),
            details: String(data.details || ''),
            image: String(data.image || ''),
            ridePrice: typeof data.ridePrice === 'number' ? data.ridePrice : null,
            rentPrice: typeof data.rentPrice === 'number' ? data.rentPrice : null,
            available: Boolean(data.available),
            hidden: Boolean(data.hidden),
            scenePreset: data.scenePreset || 'standard',
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 50,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        list.sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50));
        setFirestoreCars(list);
        setCarsLoadedFromFirestore(true);
        setCarsLoading(false);
      },
      (err) => {
        setCarsLoading(false);
        const rawMsg = err instanceof Error ? err.message : String(err);
        const isPermDenied = rawMsg.toLowerCase().includes('permission');
        setCarsError(
          isPermDenied
            ? 'Live Firestore fleet data could not be loaded yet because public read rules are not published for this Firebase project. Publish firestore.rules in the art-of-automotive Firebase Console.'
            : formatUserFriendlyFirestoreError(err)
        );
        if (isPermDenied) {
          console.warn(
            'Firestore cars listener permission denied — showing built-in preview cars until firestore.rules is published in Firebase Console.'
          );
        } else {
          try {
            handleFirestoreError(err, OperationType.LIST, 'cars');
          } catch {
            // Logged with structured JSON already
          }
        }
      }
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Authenticated user's own requests live listener
  const uid = user?.uid || null;
  useEffect(() => {
    if (!db || !authReady || !uid) {
      setUserRequests([]);
      setUserRequestsLoading(false);
      setUserRequestsError(null);
      return;
    }

    setUserRequestsLoading(true);
    setUserRequestsError(null);

    const q = query(
      collection(db, 'requests'),
      where('userId', '==', uid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: BookingRequestRecord[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<BookingRequestRecord, 'id'>;
          return { ...data, id: d.id };
        });
        rows.sort((a, b) => {
          const da = `${a.date} ${a.time}`;
          const db2 = `${b.date} ${b.time}`;
          return db2.localeCompare(da);
        });
        setUserRequests(rows);
        setUserRequestsLoading(false);
      },
      (err) => {
        setUserRequestsLoading(false);
        setUserRequestsError(formatUserFriendlyFirestoreError(err));
        try {
          handleFirestoreError(err, OperationType.LIST, 'requests');
        } catch {
          // Logged
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  // Admin all-requests live listener
  useEffect(() => {
    if (!db || !authReady || !isAdmin) {
      setAdminRequests([]);
      setAdminRequestsLoading(false);
      setAdminRequestsError(null);
      return;
    }

    setAdminRequestsLoading(true);
    setAdminRequestsError(null);

    const q = query(collection(db, 'requests'), limit(250));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: BookingRequestRecord[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<BookingRequestRecord, 'id'>;
          return { ...data, id: d.id };
        });
        rows.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          if (tb !== ta) return tb - ta;
          return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
        });
        setAdminRequests(rows);
        setAdminRequestsLoading(false);
      },
      (err) => {
        setAdminRequestsLoading(false);
        setAdminRequestsError(formatUserFriendlyFirestoreError(err));
        try {
          handleFirestoreError(err, OperationType.LIST, 'requests');
        } catch {
          // Logged
        }
      }
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Own customer profile listener (non-admin customer reads only their own doc)
  useEffect(() => {
    if (!db || !authReady || !uid || isAdmin) {
      setCustomerProfile(null);
      return;
    }
    const ref = doc(db, 'customers', uid);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setCustomerProfile(null);
          return;
        }
        const data = snap.data() as Omit<CustomerProfileRecord, 'id'>;
        setCustomerProfile({
          id: snap.id,
          username: String(data.username || ''),
          usernameLower: String(data.usernameLower || ''),
          email: String(data.email || ''),
          createdAt: data.createdAt,
        });
      },
      () => {
        setCustomerProfile(null);
      }
    );
    return unsubscribe;
  }, [authReady, uid, isAdmin]);

  // Admin customers live listener
  useEffect(() => {
    if (!db || !authReady || !isAdmin) {
      setAdminCustomers([]);
      setAdminCustomersLoading(false);
      setAdminCustomersError(null);
      return;
    }

    setAdminCustomersLoading(true);
    setAdminCustomersError(null);

    const q = query(collection(db, 'customers'), limit(250));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: CustomerProfileRecord[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<CustomerProfileRecord, 'id'>;
          return {
            id: d.id,
            username: String(data.username || ''),
            usernameLower: String(data.usernameLower || ''),
            email: String(data.email || ''),
            createdAt: data.createdAt,
          };
        });
        list.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setAdminCustomers(list);
        setAdminCustomersLoading(false);
      },
      (err) => {
        setAdminCustomersLoading(false);
        setAdminCustomersError(formatUserFriendlyFirestoreError(err));
      }
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Combine: always show the 4 flagship project cars if Firestore hasn't been populated yet (no invented prices!)
  const cars = useMemo<CarRecord[]>(() => {
    if (isFirebaseConfigured && carsLoadedFromFirestore && firestoreCars.length > 0) {
      return firestoreCars;
    }
    return DEFAULT_FOUR_CARS.map((c) => ({ ...c }));
  }, [carsLoadedFromFirestore, firestoreCars]);

  const visibleCars = useMemo(() => cars.filter((c) => !c.hidden), [cars]);
  const firestoreCarIds = useMemo(() => firestoreCars.map((c) => c.id), [firestoreCars]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const signedIn = await signInWithGooglePopup();
      return signedIn;
    } catch (err) {
      setAuthError(formatUserFriendlyFirestoreError(err));
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const registerCustomer = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      setAuthError(null);
      setAuthBusy(true);
      try {
        const res = await registerCustomerViaServer(payload);
        return res.user;
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to register account.');
        return null;
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const loginCustomer = useCallback(async (payload: { username: string; password: string }) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await loginCustomerViaServer(payload);
      return res.user;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid username or password.');
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const requestPasswordReset = useCallback(async (username: string) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      return await requestPasswordResetViaServer(username);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to request password reset.';
      setAuthError(msg);
      throw err;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOutFirebase();
    } catch (err) {
      setAuthError(formatUserFriendlyFirestoreError(err));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const value: AuthFleetContextValue = {
    firebaseConfigured: isFirebaseConfigured,
    serverAuthConfigured,
    serverAuthMessage,
    connectionError,
    authReady,
    user,
    customerProfile,
    isAdmin,
    authBusy,
    authError,
    clearAuthError: () => setAuthError(null),
    signInWithGoogle,
    registerCustomer,
    loginCustomer,
    requestPasswordReset,
    signOut: handleSignOut,
    cars,
    visibleCars,
    firestoreCarIds,
    carsLoadedFromFirestore,
    carsLoading,
    carsError,
    userRequests,
    userRequestsLoading,
    userRequestsError,
    adminRequests,
    adminRequestsLoading,
    adminRequestsError,
    adminCustomers,
    adminCustomersLoading,
    adminCustomersError,
  };

  return <AuthFleetContext.Provider value={value}>{children}</AuthFleetContext.Provider>;
};

export function useAuthFleet(): AuthFleetContextValue {
  const ctx = useContext(AuthFleetContext);
  if (!ctx) throw new Error('useAuthFleet must be used inside AuthFleetProvider');
  return ctx;
}
