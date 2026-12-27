import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useAuthFleet } from '../../context/AuthFleetContext';
import {
  createBookingRequest,
  formatUserFriendlyFirestoreError,
} from '../../firebase';
import {
  formatCurrency,
  getTodayIsoDate,
  isPastDate,
  type BookingType,
  type CarRecord,
} from '../../types/fleet';
import { CustomerAuthCard } from './CustomerAuthCard';

interface BookingModalProps {
  open: boolean;
  initialCar: CarRecord | null;
  initialType: BookingType;
  onClose: () => void;
  onOpenMyRequests: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  open,
  initialCar,
  initialType,
  onClose,
  onOpenMyRequests,
}) => {
  const {
    firebaseConfigured,
    user,
    customerProfile,
    authError,
    signOut,
    visibleCars,
    firestoreCarIds,
    carsLoadedFromFirestore,
  } = useAuthFleet();

  const [type, setType] = useState<BookingType>(initialType);
  const [carId, setCarId] = useState(initialCar?.id || '');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(getTodayIsoDate());
  const [time, setTime] = useState('10:00');
  const [returnDate, setReturnDate] = useState(getTodayIsoDate());
  const [pickup, setPickup] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setType(initialType);
    setCarId(initialCar?.id || visibleCars[0]?.id || '');
    setName((prev) => prev || customerProfile?.username || user?.displayName || '');
    setError(null);
    setSubmittedId(null);
    const today = getTodayIsoDate();
    setDate(today);
    setReturnDate(today);
  }, [open, initialCar, initialType, customerProfile?.username, user?.displayName, visibleCars]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedCar =
    visibleCars.find((c) => c.id === carId) || initialCar || visibleCars[0] || null;
  const todayIso = getTodayIsoDate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firebaseConfigured) {
      setError(
        'Firebase is not connected yet. Complete Firebase setup so your booking request can be saved securely.'
      );
      return;
    }

    if (!user) {
      setError('Please sign in with your username and password before submitting your booking request.');
      return;
    }

    if (!selectedCar) {
      setError('Please select a car.');
      return;
    }
    if (!selectedCar.available) {
      setError('This car is currently unavailable for booking.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (phone.trim().length < 6 || phone.trim().length > 32) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    if (!date || isPastDate(date)) {
      setError('Past dates cannot be booked. Please select today or a future date.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setError('Please choose a valid pickup time.');
      return;
    }
    if (type === 'rent') {
      if (!returnDate || isPastDate(returnDate)) {
        setError('Please choose a valid return date.');
        return;
      }
      if (returnDate < date) {
        setError('Return date cannot be earlier than the start date.');
        return;
      }
    }
    if (pickup.trim().length < 2) {
      setError('Please enter a pickup location.');
      return;
    }

    const isCarSynced = firestoreCarIds.includes(selectedCar.id);
    if (!isCarSynced) {
      setError(
        carsLoadedFromFirestore
          ? 'This car has not been synced to Firestore yet. An admin must sync the main cars in /admin before bookings can be submitted.'
          : 'Fleet data is still loading from Firestore. Please try again in a moment.'
      );
      return;
    }

    setSubmitting(true);
    try {

      const newId = await createBookingRequest(user, {
        type,
        carId: selectedCar.id,
        carName: selectedCar.name,
        name,
        phone,
        date,
        time,
        returnDate: type === 'rent' ? returnDate : '',
        pickup,
        message,
        emailOverride: customerProfile?.email,
      });
      setSubmittedId(newId);
    } catch (err) {
      setError(formatUserFriendlyFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#111111]/45 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-white border border-[#111111]/12 text-[#111111] shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#111111]/10">
          <div>
            <p className="text-xs font-semibold text-[#F45116] mb-1">
              {type === 'rent' ? 'Daily Rental Request' : 'Curated Ride Request'}
            </p>
            <h2 id="booking-modal-title" className="font-display text-2xl font-bold tracking-tight text-[#111111]">
              {selectedCar ? selectedCar.name : 'Book a Car'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking form"
            className="w-10 h-10 rounded-full border border-[#111111]/15 flex items-center justify-center hover:border-[#F45116] hover:text-[#F45116] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {submittedId ? (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-[#111111]">Request submitted</h3>
                <p className="text-sm text-[#5C5852] max-w-sm mx-auto">
                  Your {type === 'rent' ? 'rental' : 'ride'} request for{' '}
                  <strong className="text-[#111111]">{selectedCar?.name}</strong> is now saved as{' '}
                  <strong className="text-[#111111]">Pending</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyRequests();
                  }}
                  className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold cursor-pointer"
                >
                  View My Requests
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 min-h-[44px] rounded-full border border-[#111111]/20 hover:border-[#111111] text-sm font-semibold cursor-pointer"
                >
                  Back to Cars
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {!firebaseConfigured && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Firebase is not configured yet in this environment. Complete Firebase setup so
                    your booking request can be saved securely.
                  </span>
                </div>
              )}

              {firebaseConfigured && !user && (
                <CustomerAuthCard
                  compact
                  heading="Customer Sign-In Required"
                  subheading="Sign in or register with a username and password to submit this request."
                />
              )}

              {firebaseConfigured && user && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#111111]/10 bg-[#F5F1EA] px-4 py-2.5 text-xs">
                  <span className="text-[#3F3B36] truncate">
                    Signed in as{' '}
                    <strong className="text-[#111111]">
                      {customerProfile?.username || user.displayName || user.email}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={signOut}
                    className="text-[#F45116] font-semibold hover:underline shrink-0 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}

              {/* Segmented Request Type Switch */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F1EA] border border-[#111111]/10">
                <button
                  type="button"
                  onClick={() => setType('ride')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    type === 'ride'
                      ? 'bg-[#F45116] text-white'
                      : 'text-[#5C5852] hover:text-[#111111]'
                  }`}
                >
                  Request a Ride
                  {selectedCar?.ridePrice ? ` (${formatCurrency(selectedCar.ridePrice)})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setType('rent')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    type === 'rent'
                      ? 'bg-[#F45116] text-white'
                      : 'text-[#5C5852] hover:text-[#111111]'
                  }`}
                >
                  Rent This Car
                  {selectedCar?.rentPrice ? ` (${formatCurrency(selectedCar.rentPrice)}/day)` : ''}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3F3B36]">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3F3B36]">Phone Number *</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 010 9988"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3F3B36]">Car *</span>
                <select
                  value={carId}
                  onChange={(e) => setCarId(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                >
                  {visibleCars.map((c) => (
                    <option key={c.id} value={c.id} disabled={!c.available}>
                      {c.name} {!c.available ? '(Unavailable)' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3F3B36]">
                    {type === 'rent' ? 'Start Date *' : 'Date *'}
                  </span>
                  <input
                    type="date"
                    required
                    min={todayIso}
                    value={date}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDate(next);
                      if (returnDate < next) setReturnDate(next);
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3F3B36]">Pickup Time *</span>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                  />
                </label>
              </div>

              {type === 'rent' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3F3B36]">Return Date *</span>
                  <input
                    type="date"
                    required
                    min={date || todayIso}
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                  />
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3F3B36]">Pickup Location *</span>
                <input
                  type="text"
                  required
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  placeholder="Address, track gate, or studio bay"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3F3B36]">
                  Message (optional)
                </span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Any preferred route, driver notes, or timing requests..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none resize-none"
                />
              </label>

              {(error || authError) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error || authError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 min-h-[44px] rounded-full border border-[#111111]/20 hover:border-[#111111] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !user || !firebaseConfigured}
                  className="px-6 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] disabled:bg-[#111111]/12 disabled:text-[#111111]/40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
