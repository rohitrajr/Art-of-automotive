import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  LogOut,
  XCircle,
} from 'lucide-react';
import { useAuthFleet } from '../../context/AuthFleetContext';
import { cancelPendingRequest, formatUserFriendlyFirestoreError } from '../../firebase';
import type { RequestStatus } from '../../types/fleet';
import { CustomerAuthCard } from './CustomerAuthCard';

interface MyRequestsViewProps {
  onBackHome: () => void;
}

const STATUS_STYLE: Record<RequestStatus, { className: string; icon: React.ReactNode }> = {
  Pending: {
    className: 'text-amber-700',
    icon: <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  Approved: {
    className: 'text-emerald-700',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  Rejected: {
    className: 'text-red-700',
    icon: <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  Completed: {
    className: 'text-sky-700',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  Cancelled: {
    className: 'text-[#5C5852]',
    icon: <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
};

export const MyRequestsView: React.FC<MyRequestsViewProps> = ({ onBackHome }) => {
  const {
    firebaseConfigured,
    authReady,
    user,
    customerProfile,
    signOut,
    userRequests,
    userRequestsLoading,
    userRequestsError,
  } = useAuthFleet();

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleCancel = async (requestId: string) => {
    setCancellingId(requestId);
    setActionMessage(null);
    try {
      await cancelPendingRequest(requestId);
      setActionMessage({ type: 'ok', text: 'Your pending request has been cancelled.' });
    } catch (err) {
      setActionMessage({ type: 'err', text: formatUserFriendlyFirestoreError(err) });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F1EA] text-[#111111] pt-24 pb-20 px-4 sm:px-8 lg:px-12">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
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
              My Requests
            </h1>
            <p className="text-sm text-[#5C5852]">
              Track ride and rental booking statuses in real time. Pending requests can be cancelled
              anytime.
            </p>
          </div>
          {user && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs text-[#5C5852] font-mono-tabular">
                Signed in as{' '}
                <strong className="text-[#111111]">
                  {customerProfile?.username || user.displayName || user.email}
                </strong>
              </p>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#111111]/20 hover:border-[#F45116] text-xs font-semibold text-[#111111] bg-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {!firebaseConfigured ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-400 bg-amber-50 p-6 text-sm text-amber-900 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Firebase is not configured yet</p>
              <p className="text-xs opacity-90">
                Add your Firebase Web App credentials (`VITE_FIREBASE_*`) and server secret to enable
                customer sign-in and view your live booking requests.
              </p>
            </div>
          </div>
        ) : !authReady ? (
          <p className="text-sm text-[#5C5852]">Checking sign-in status...</p>
        ) : !user ? (
          <CustomerAuthCard
            heading="Sign in to view your requests"
            subheading="Use your username and password to track bookings, or register a new customer account."
          />
        ) : (
          <div className="space-y-4">
            {actionMessage && (
              <div
                role={actionMessage.type === 'err' ? 'alert' : 'status'}
                className={`rounded-xl border px-4 py-3 text-sm ${
                  actionMessage.type === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                {actionMessage.text}
              </div>
            )}

            {userRequestsError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
              >
                {userRequestsError}
              </div>
            )}

            {userRequestsLoading ? (
              <p className="text-sm text-[#5C5852]">Loading your requests...</p>
            ) : userRequests.length === 0 ? (
              <div className="rounded-2xl border border-[#111111]/12 bg-white p-10 text-center space-y-3 shadow-sm">
                <h2 className="font-display text-xl font-bold text-[#111111]">No requests yet</h2>
                <p className="text-sm text-[#5C5852]">
                  Explore the four flagship cars and submit a ride or rental request to track it
                  here.
                </p>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="mt-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold cursor-pointer"
                >
                  Browse Cars
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#111111]/10 border border-[#111111]/12 rounded-2xl bg-white overflow-hidden shadow-sm">
                {userRequests.map((req) => {
                  const st = STATUS_STYLE[req.status] ?? STATUS_STYLE.Pending;
                  return (
                    <article
                      key={req.id}
                      className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${st.className}`}>
                            {st.icon}
                            {req.status}
                          </span>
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
                            {req.date} at {req.time}
                            {req.type === 'rent' && req.returnDate ? ` → ${req.returnDate}` : ''}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#111111]">
                          {req.carName}
                        </h3>

                        <p className="text-xs sm:text-sm text-[#3F3B36]">
                          Pickup: {req.pickup}
                          {req.phone ? ` · ${req.phone}` : ''}
                        </p>

                        {req.message && (
                          <p className="text-xs text-[#5C5852] leading-relaxed">
                            “{req.message}”
                          </p>
                        )}

                        {req.adminNote && (
                          <p className="text-xs text-[#F45116] font-semibold pt-1">
                            Admin note: {req.adminNote}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-3">
                        {req.status === 'Pending' && (
                          <button
                            type="button"
                            disabled={cancellingId === req.id}
                            onClick={() => handleCancel(req.id)}
                            className="px-4 py-2.5 min-h-[44px] rounded-full border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {cancellingId === req.id ? 'Cancelling...' : 'Cancel Request'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
};
