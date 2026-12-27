import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuthFleet } from '../../context/AuthFleetContext';
import {
  adminUpdateRequest,
  deleteCarDoc,
  formatUserFriendlyFirestoreError,
  importDefaultFourCarsToFirestore,
  updateCarDoc,
} from '../../firebase';
import {
  ADMIN_EMAIL,
  DEFAULT_FOUR_CARS,
  findOverlappingApprovedRequests,
  formatCurrency,
  type BookingRequestRecord,
  type CarRecord,
  type RequestStatus,
} from '../../types/fleet';
import { CarFormModal } from './CarFormModal';

interface AdminPanelViewProps {
  onBackHome: () => void;
}

const FILTER_OPTIONS: Array<'All' | RequestStatus> = [
  'All',
  'Pending',
  'Approved',
  'Rejected',
  'Completed',
  'Cancelled',
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ onBackHome }) => {
  const {
    firebaseConfigured,
    authReady,
    user,
    isAdmin,
    authBusy,
    authError,
    signInWithGoogle,
    signOut,
    cars,
    firestoreCarIds,
    carsLoadedFromFirestore,
    carsLoading,
    carsError,
    adminRequests,
    adminRequestsLoading,
    adminRequestsError,
    adminCustomers,
    adminCustomersLoading,
    adminCustomersError,
  } = useAuthFleet();

  const [activeTab, setActiveTab] = useState<'requests' | 'cars' | 'customers'>('requests');
  const [customerSearch, setCustomerSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Conflict warning modal state before approving overlapping booking
  const [overlapWarning, setOverlapWarning] = useState<{
    candidate: BookingRequestRecord;
    conflicts: BookingRequestRecord[];
    note: string;
  } | null>(null);

  // Car modal & delete confirmation
  const [carModalOpen, setCarModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<CarRecord | null>(null);
  const [deletingCarId, setDeletingCarId] = useState<string | null>(null);
  const [importingDefaults, setImportingDefaults] = useState(false);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      Total: adminRequests.length,
      Pending: 0,
      Approved: 0,
      Rejected: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const r of adminRequests) {
      map[r.status] = (map[r.status] || 0) + 1;
    }
    return map;
  }, [adminRequests]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return adminRequests.filter((req) => {
      if (statusFilter !== 'All' && req.status !== statusFilter) return false;
      if (!q) return true;
      return (
        req.name.toLowerCase().includes(q) ||
        req.email.toLowerCase().includes(q) ||
        req.phone.toLowerCase().includes(q) ||
        req.carName.toLowerCase().includes(q) ||
        req.pickup.toLowerCase().includes(q) ||
        req.date.includes(q)
      );
    });
  }, [adminRequests, statusFilter, searchTerm]);

  const bookingCountsByUid = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of adminRequests) {
      map[r.userId] = (map[r.userId] || 0) + 1;
    }
    return map;
  }, [adminRequests]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return adminCustomers.filter((c) => {
      if (!q) return true;
      return (
        c.username.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [adminCustomers, customerSearch]);

  const formatSignupDate = (raw: unknown): string => {
    const ts = raw as { toDate?: () => Date } | undefined;
    if (ts && typeof ts.toDate === 'function') {
      return ts.toDate().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
    return '—';
  };

  const getNoteFor = (req: BookingRequestRecord) =>
    noteDrafts[req.id] !== undefined ? noteDrafts[req.id] : req.adminNote || '';

  const performRequestUpdate = async (
    req: BookingRequestRecord,
    nextStatus: RequestStatus,
    note: string
  ) => {
    setBusyId(req.id);
    setFeedback(null);
    try {
      await adminUpdateRequest(req.id, nextStatus, note);
      setFeedback({
        type: 'ok',
        text: `Request from ${req.name} updated to ${nextStatus}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatUserFriendlyFirestoreError(err) });
    } finally {
      setBusyId(null);
      setOverlapWarning(null);
    }
  };

  const handleStatusAction = async (req: BookingRequestRecord, nextStatus: RequestStatus) => {
    const note = getNoteFor(req);
    if (nextStatus === 'Approved') {
      const conflicts = findOverlappingApprovedRequests(req, adminRequests);
      if (conflicts.length > 0) {
        setOverlapWarning({ candidate: req, conflicts, note });
        return;
      }
    }
    await performRequestUpdate(req, nextStatus, note);
  };

  const handleToggleHideCar = async (car: CarRecord) => {
    setBusyId(car.id);
    setFeedback(null);
    try {
      await updateCarDoc(car.id, { hidden: !car.hidden });
      setFeedback({
        type: 'ok',
        text: `"${car.name}" is now ${car.hidden ? 'visible to visitors' : 'hidden from visitors'}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatUserFriendlyFirestoreError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAvailableCar = async (car: CarRecord) => {
    setBusyId(car.id);
    setFeedback(null);
    try {
      await updateCarDoc(car.id, { available: !car.available });
      setFeedback({
        type: 'ok',
        text: `"${car.name}" marked ${car.available ? 'unavailable' : 'available'}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatUserFriendlyFirestoreError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteCar = async (car: CarRecord) => {
    setBusyId(car.id);
    setFeedback(null);
    try {
      await deleteCarDoc(car.id);
      setDeletingCarId(null);
      setFeedback({ type: 'ok', text: `Deleted "${car.name}" from Firestore.` });
    } catch (err) {
      setFeedback({ type: 'err', text: formatUserFriendlyFirestoreError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleImportFourMainCars = async () => {
    setImportingDefaults(true);
    setFeedback(null);
    try {
      const existingIds = new Set(carsLoadedFromFirestore ? cars.map((c) => c.id) : []);
      const count = await importDefaultFourCarsToFirestore(existingIds);
      setFeedback({
        type: 'ok',
        text:
          count > 0
            ? `Imported ${count} main cars into Firestore with unset prices. Click Edit to enter real prices.`
            : 'All four main cars are already in Firestore.',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatUserFriendlyFirestoreError(err) });
    } finally {
      setImportingDefaults(false);
    }
  };

  const syncedCarIdSet = useMemo(() => new Set(firestoreCarIds), [firestoreCarIds]);

  const missingDefaultsCount = DEFAULT_FOUR_CARS.filter(
    (def) => !syncedCarIdSet.has(def.id)
  ).length;

  // --- AUTH GATES ---
  if (!firebaseConfigured) {
    return (
      <main className="min-h-screen bg-[#F5F1EA] text-[#111111] pt-28 pb-20 px-4 sm:px-8">
        <div className="max-w-xl mx-auto rounded-2xl border border-amber-400 bg-amber-50 p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-800">
            <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold">Firebase Setup Required</h1>
          </div>
          <p className="text-sm text-amber-900 leading-relaxed">
            The admin panel requires Firebase Authentication (Google) and Cloud Firestore. Configure
            your `VITE_FIREBASE_*` environment variables and deploy `firestore.rules` to activate
            `/admin` for <strong>{ADMIN_EMAIL}</strong>.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full border border-[#111111]/25 hover:border-[#111111] text-sm font-semibold cursor-pointer bg-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Return Home</span>
          </button>
        </div>
      </main>
    );
  }

  if (!authReady) {
    return (
      <main className="min-h-screen bg-[#F5F1EA] text-[#111111] flex items-center justify-center">
        <p className="text-sm text-[#5C5852]">Verifying admin credentials...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#F5F1EA] text-[#111111] pt-28 pb-20 px-4 sm:px-8">
        <div className="max-w-md mx-auto rounded-2xl border border-[#111111]/12 bg-white p-8 text-center space-y-5 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-[#111111]">Admin Sign-In</h1>
          <p className="text-sm text-[#5C5852]">
            Only the authorized Google account ({ADMIN_EMAIL}) can access the fleet and booking
            admin console.
          </p>
          {authError && (
            <p role="alert" className="text-xs text-red-700">
              {authError}
            </p>
          )}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={authBusy}
              onClick={signInWithGoogle}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="text-xs text-[#5C5852] hover:text-[#111111] cursor-pointer"
            >
              Back to public website
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-[#F5F1EA] text-[#111111] pt-28 pb-20 px-4 sm:px-8">
        <div className="max-w-md mx-auto rounded-2xl border border-red-300 bg-white p-8 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[#111111]">Access Restricted</h1>
          <p className="text-sm text-[#5C5852]">
            Signed in as <strong className="text-[#111111]">{user.email}</strong>. This panel is
            restricted to <strong className="text-[#111111]">{ADMIN_EMAIL}</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full border border-[#111111]/20 hover:border-red-500 text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#F45116] text-white text-sm font-semibold cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </main>
    );
  }

  // --- AUTHORIZED ADMIN WORKSPACE ---
  return (
    <main className="min-h-screen bg-[#F5F1EA] text-[#111111] pt-24 pb-20 px-4 sm:px-8 lg:px-12">
      <div className="max-w-[1380px] mx-auto space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#5C5852] hover:text-[#F45116] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to showcase</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
              Fleet & Booking Admin
            </h1>
            <p className="text-xs sm:text-sm text-[#5C5852] font-mono-tabular">
              Admin: {user.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingCar(null);
                setCarModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add New Car</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full border border-[#111111]/20 hover:border-[#111111] bg-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Status Feedback Banner */}
        {feedback && (
          <div
            role={feedback.type === 'err' ? 'alert' : 'status'}
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'ok'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-red-300 bg-red-50 text-red-900'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              {feedback.text}
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Request Counts Row */}
        <section aria-label="Request summary counts" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(['Total', 'Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled'] as const).map(
            (key) => (
              <div
                key={key}
                className="rounded-xl border border-[#111111]/10 bg-white px-4 py-3.5 shadow-sm"
              >
                <p className="text-xs text-[#5C5852]">{key}</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#111111]">
                  {counts[key]}
                </p>
              </div>
            )
          )}
        </section>

        {/* Segmented Primary Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-[#111111]/12 w-fit shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-5 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'requests'
                ? 'bg-[#F45116] text-white'
                : 'text-[#5C5852] hover:text-[#111111]'
            }`}
          >
            Booking Requests ({adminRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cars')}
            className={`px-5 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'cars'
                ? 'bg-[#F45116] text-white'
                : 'text-[#5C5852] hover:text-[#111111]'
            }`}
          >
            Manage Cars ({cars.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`px-5 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'customers'
                ? 'bg-[#F45116] text-white'
                : 'text-[#5C5852] hover:text-[#111111]'
            }`}
          >
            Customers ({adminCustomers.length})
          </button>
        </div>

        {/* REQUESTS TAB */}
        {activeTab === 'requests' && (
          <section className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, email, phone, car, or date..."
                  className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatusFilter(opt)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === opt
                        ? 'bg-[#111111] text-white'
                        : 'bg-white text-[#5C5852] border border-[#111111]/12 hover:text-[#111111]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {adminRequestsError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
              >
                {adminRequestsError}
              </div>
            )}

            {adminRequestsLoading ? (
              <p className="text-sm text-[#5C5852]">Loading requests...</p>
            ) : filteredRequests.length === 0 ? (
              <div className="rounded-2xl border border-[#111111]/10 bg-white p-10 text-center text-sm text-[#5C5852] shadow-sm">
                No booking requests match your filter.
              </div>
            ) : (
              <div className="divide-y divide-[#111111]/10 rounded-2xl border border-[#111111]/12 bg-white overflow-hidden shadow-sm">
                {filteredRequests.map((req) => {
                  const conflicts =
                    req.status === 'Pending'
                      ? findOverlappingApprovedRequests(req, adminRequests)
                      : [];
                  const isBusy = busyId === req.id;

                  return (
                    <article key={req.id} className="p-5 sm:p-6 space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span className="font-semibold text-[#F45116]">{req.status}</span>
                            <span aria-hidden="true" className="text-[#111111]/25">
                              ·
                            </span>
                            <span className="text-[#3F3B36]">
                              {req.type === 'rent' ? 'Daily Rental' : 'Curated Ride'}
                            </span>
                            <span aria-hidden="true" className="text-[#111111]/25">
                              ·
                            </span>
                            <span className="font-mono-tabular text-[#5C5852]">
                              {req.date} {req.time}
                              {req.type === 'rent' && req.returnDate ? ` → ${req.returnDate}` : ''}
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-[#111111]">
                            {req.carName} — {req.name}
                          </h3>

                          <p className="text-xs text-[#5C5852]">
                            {req.email} · {req.phone} · Pickup: {req.pickup}
                          </p>

                          {req.message && (
                            <p className="text-xs text-[#3F3B36] pt-0.5">“{req.message}”</p>
                          )}

                          {conflicts.length > 0 && (
                            <p className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-semibold pt-1">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Overlaps with {conflicts.length} approved booking
                              {conflicts.length > 1 ? 's' : ''} for this car
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusAction(req, 'Approved')}
                            className="px-3.5 py-2 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusAction(req, 'Rejected')}
                            className="px-3.5 py-2 min-h-[40px] rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusAction(req, 'Completed')}
                            className="px-3.5 py-2 min-h-[40px] rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Complete
                          </button>
                        </div>
                      </div>

                      {/* Admin Note Editor */}
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          maxLength={600}
                          value={getNoteFor(req)}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Add an admin note visible to the customer..."
                          className="flex-1 px-3.5 py-2 min-h-[42px] rounded-xl bg-[#FAF8F4] border border-[#111111]/12 focus:border-[#F45116] text-xs sm:text-sm text-[#111111] outline-none"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => performRequestUpdate(req, req.status, getNoteFor(req))}
                          className="px-4 py-2 min-h-[42px] rounded-xl border border-[#111111]/20 hover:border-[#F45116] text-xs font-semibold text-[#111111] bg-white cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          Save Note
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* CARS TAB */}
        {activeTab === 'cars' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#5C5852]">
                Manage the four main cars alongside any newly uploaded fleet listings. Prices stay
                unset until you enter real amounts.
              </p>

              {missingDefaultsCount > 0 && (
                <button
                  type="button"
                  disabled={importingDefaults}
                  onClick={handleImportFourMainCars}
                  className="px-4 py-2.5 min-h-[42px] rounded-full border border-[#F45116] text-[#F45116] hover:bg-[#F45116] hover:text-white bg-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {importingDefaults
                    ? 'Importing...'
                    : `Sync ${missingDefaultsCount} Main Car${missingDefaultsCount > 1 ? 's' : ''} to Firestore`}
                </button>
              )}
            </div>

            {carsError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
              >
                {carsError}
              </div>
            )}

            {carsLoading ? (
              <p className="text-sm text-[#5C5852]">Loading cars...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cars.map((car) => {
                  const isPreviewOnly = !syncedCarIdSet.has(car.id);
                  const isBusy = busyId === car.id;

                  return (
                    <article
                      key={car.id}
                      className="rounded-2xl border border-[#111111]/12 bg-white overflow-hidden flex flex-col shadow-sm"
                    >
                      <div className="h-48 bg-[#EDE8DF] flex items-center justify-center p-3 border-b border-[#111111]/10">
                        <img
                          src={car.image}
                          alt={car.name}
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                        />
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className={car.available ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                              {car.available ? 'Available' : 'Unavailable'}
                            </span>
                            <span aria-hidden="true" className="text-[#111111]/25">
                              ·
                            </span>
                            <span className={car.hidden ? 'text-amber-700 font-medium' : 'text-[#5C5852]'}>
                              {car.hidden ? 'Hidden' : 'Visible'}
                            </span>
                            {isPreviewOnly && (
                              <>
                                <span aria-hidden="true" className="text-[#111111]/25">
                                  ·
                                </span>
                                <span className="text-amber-700 font-medium">Not synced to Firestore yet</span>
                              </>
                            )}
                          </div>

                          <h3 className="font-display text-xl font-bold text-[#111111]">{car.name}</h3>
                          <p className="text-xs text-[#5C5852] line-clamp-2">{car.details}</p>

                          <div className="flex items-center gap-5 pt-2 text-xs tabular-nums text-[#3F3B36]">
                            <span>
                              Ride: <strong className="text-[#111111]">{formatCurrency(car.ridePrice)}</strong>
                            </span>
                            <span>
                              Rent/day: <strong className="text-[#111111]">{formatCurrency(car.rentPrice)}</strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#111111]/10">
                          {isPreviewOnly ? (
                            <button
                              type="button"
                              disabled={importingDefaults}
                              onClick={handleImportFourMainCars}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#F45116] hover:bg-[#d9410b] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <span>{importingDefaults ? 'Syncing...' : 'Sync to Firestore'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setEditingCar(car);
                                setCarModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#F5F1EA] hover:bg-[#E8E2D7] text-[#111111] text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit & Price</span>
                            </button>
                          )}

                          {!isPreviewOnly && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleAvailableCar(car)}
                                className="px-3 py-2 min-h-[40px] rounded-lg border border-[#111111]/15 hover:border-[#F45116] text-xs font-semibold cursor-pointer disabled:opacity-50 bg-white"
                              >
                                {car.available ? 'Set Unavailable' : 'Set Available'}
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleHideCar(car)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#111111]/15 hover:border-[#F45116] text-xs font-semibold cursor-pointer disabled:opacity-50 bg-white"
                              >
                                {car.hidden ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Show</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Hide</span>
                                  </>
                                )}
                              </button>

                              {deletingCarId === car.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleConfirmDeleteCar(car)}
                                    className="px-3 py-2 min-h-[40px] rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingCarId(null)}
                                    className="px-2.5 py-2 min-h-[40px] text-xs text-[#5C5852] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setDeletingCarId(car.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50 bg-white"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === 'customers' && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customers by username or email..."
                  className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                />
              </div>
              <p className="text-xs text-[#5C5852] tabular-nums">
                Showing {filteredCustomers.length} of {adminCustomers.length} registered customers
              </p>
            </div>

            {adminCustomersError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
              >
                {adminCustomersError}
              </div>
            )}

            {adminCustomersLoading ? (
              <p className="text-sm text-[#5C5852]">Loading customers...</p>
            ) : filteredCustomers.length === 0 ? (
              <div className="rounded-2xl border border-[#111111]/10 bg-white p-10 text-center text-sm text-[#5C5852] shadow-sm">
                No registered customers found yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#111111]/12 bg-white shadow-sm">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#111111]/10 bg-[#FAF8F4] text-xs font-semibold text-[#5C5852]">
                      <th className="py-3.5 px-5">Username</th>
                      <th className="py-3.5 px-5">Recovery Email</th>
                      <th className="py-3.5 px-5">Sign-Up Date</th>
                      <th className="py-3.5 px-5 text-right">Bookings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111111]/8">
                    {filteredCustomers.map((customer) => (
                      <tr key={customer.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                        <td className="py-3.5 px-5 font-semibold text-[#111111]">
                          {customer.username}
                        </td>
                        <td className="py-3.5 px-5 text-[#3F3B36] font-mono-tabular text-xs sm:text-sm">
                          {customer.email}
                        </td>
                        <td className="py-3.5 px-5 text-[#5C5852] whitespace-nowrap">
                          {formatSignupDate(customer.createdAt)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-display font-bold tabular-nums text-[#111111]">
                          {bookingCountsByUid[customer.id] || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Overlapping Booking Confirmation Warning Modal */}
      {overlapWarning && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="overlap-title"
          className="fixed inset-0 z-[98] flex items-center justify-center p-4 bg-[#111111]/45 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-amber-400 bg-white text-[#111111] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3 text-amber-800">
              <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 id="overlap-title" className="font-display text-xl font-bold text-[#111111]">
                  Overlapping Booking Warning
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#3F3B36]">
                  <strong className="text-[#111111]">{overlapWarning.candidate.carName}</strong>{' '}
                  already has {overlapWarning.conflicts.length} approved booking
                  {overlapWarning.conflicts.length > 1 ? 's' : ''} overlapping with{' '}
                  <strong className="text-[#111111]">{overlapWarning.candidate.date}</strong>
                  {overlapWarning.candidate.type === 'rent' && overlapWarning.candidate.returnDate
                    ? ` → ${overlapWarning.candidate.returnDate}`
                    : ''}
                  :
                </p>
              </div>
            </div>

            <ul className="space-y-2 rounded-xl bg-[#FAF8F4] border border-[#111111]/10 p-3 text-xs">
              {overlapWarning.conflicts.map((c) => (
                <li key={c.id} className="text-[#3F3B36]">
                  <strong className="text-[#111111]">{c.name}</strong> ({c.type}) — {c.date}{' '}
                  {c.time}
                  {c.type === 'rent' && c.returnDate ? ` → ${c.returnDate}` : ''}
                </li>
              ))}
            </ul>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setOverlapWarning(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-full border border-[#111111]/20 text-xs font-semibold cursor-pointer"
              >
                Cancel Approval
              </button>
              <button
                type="button"
                onClick={() =>
                  performRequestUpdate(
                    overlapWarning.candidate,
                    'Approved',
                    overlapWarning.note
                  )
                }
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
              >
                Approve Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Car Modal */}
      <CarFormModal
        open={carModalOpen}
        editingCar={editingCar}
        nextSortOrder={cars.length + 1}
        onClose={() => {
          setCarModalOpen(false);
          setEditingCar(null);
        }}
        onSaved={(msg) => setFeedback({ type: 'ok', text: msg })}
      />
    </main>
  );
};
