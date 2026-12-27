export type ScenePreset =
  | 'graffiti-drift'
  | 'mountain-hairpin'
  | 'illustrated-turn'
  | 'yellow-jump'
  | 'standard';

export type BookingType = 'ride' | 'rent';

export type RequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Completed'
  | 'Cancelled';

export const ADMIN_EMAIL = 'rr9831204@gmail.com';

export interface CarRecord {
  id: string;
  name: string;
  details: string;
  image: string;
  ridePrice: number | null;
  rentPrice: number | null;
  available: boolean;
  hidden: boolean;
  scenePreset: ScenePreset;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingRequestRecord {
  id: string;
  userId: string;
  email: string;
  type: BookingType;
  carId: string;
  carName: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  returnDate: string;
  pickup: string;
  message: string;
  status: RequestStatus;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerProfileRecord {
  id: string;
  username: string;
  usernameLower: string;
  email: string;
  createdAt?: unknown;
}

/**
 * The four flagship cars already in the project (never invent prices: null until admin sets them).
 */
export const DEFAULT_FOUR_CARS: Omit<CarRecord, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'graffiti-coupe-141',
    name: '#141 Graffiti Widebody',
    details:
      'Street-tuned widebody coupe finished in full urban graffiti livery, pop-up headlamps, deep-dish matte wheels, and a high-downforce rear wing built for controlled closed-course drift runs.',
    image: '/assets/cars/graffiti_car.jpg',
    ridePrice: null,
    rentPrice: null,
    available: true,
    hidden: false,
    scenePreset: 'graffiti-drift',
    sortOrder: 1,
  },
  {
    id: 'mountain-r33-crimson',
    name: 'Crimson Fuji R33',
    details:
      'Widebody crimson coupe with exposed intercooler, carbon vented hood, and aggressive aero tuned for sweeping alpine hairpins beneath high-altitude mountain horizons.',
    image: '/assets/cars/mountain_car.jpg',
    ridePrice: null,
    rentPrice: null,
    available: true,
    hidden: false,
    scenePreset: 'mountain-hairpin',
    sortOrder: 2,
  },
  {
    id: 'illustrated-gt3rs-911',
    name: 'Porsche 911 GT3 RS #911',
    details:
      'Stylized track-spec illustration preserved in its crisp red-and-black livery with swan-neck rear wing, Michelin slicks, and sharp circuit proportions.',
    image: '/assets/cars/illustrated_red_car.jpg',
    ridePrice: null,
    rentPrice: null,
    available: true,
    hidden: false,
    scenePreset: 'illustrated-turn',
    sortOrder: 3,
  },
  {
    id: 'moodi-yellow-gt',
    name: 'MOODI Yellow GT',
    details:
      'Neon-yellow widebody endurance GT with exposed carbon wheel arches, front splitter canards, twin white racing stripes, and long-travel track suspension.',
    image: '/assets/cars/yellow_car.jpg',
    ridePrice: null,
    rentPrice: null,
    available: true,
    hidden: false,
    scenePreset: 'yellow-jump',
    sortOrder: 4,
  },
];

export const SCENE_META: Record<
  ScenePreset,
  {
    chapterLabel: string;
    headline: string;
    accentWord: string;
    description: string;
  }
> = {
  'graffiti-drift': {
    chapterLabel: 'Chapter 01 · Urban Drift',
    headline: 'Controlled',
    accentWord: 'Urban Drift.',
    description:
      'Scroll down to initiate the slide past layered graffiti concrete walls with blooming tire smoke, then straighten clean onto the exit apron.',
  },
  'mountain-hairpin': {
    chapterLabel: 'Chapter 02 · Alpine Hairpin',
    headline: 'Sweeping',
    accentWord: 'Hairpin.',
    description:
      'Multi-layer camera sweep across the high-altitude pass as speed lines rush past and distant peaks shift behind the crimson coupe.',
  },
  'illustrated-turn': {
    chapterLabel: 'Chapter 03 · Track Illustration',
    headline: 'Stylized',
    accentWord: 'Apex Turn.',
    description:
      'Original red illustration preserved untouched while banking smoothly through a high-speed corner framed by crisp vector ribbons.',
  },
  'yellow-jump': {
    chapterLabel: 'Chapter 04 · Track Crest',
    headline: 'Launch &',
    accentWord: 'Bounce.',
    description:
      'Build crest speed, lift cleanly off the studio asphalt above a receding shadow, touch down, and settle with a damped suspension bounce.',
  },
  standard: {
    chapterLabel: 'Fleet Addition',
    headline: 'Ready for',
    accentWord: 'The Track.',
    description:
      'Added directly from the fleet console with smooth scroll zoom and subtle parallax depth.',
  },
};

export function formatCurrency(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount) || amount <= 0) {
    return 'Not set yet';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isPastDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
  return dateStr < getTodayIsoDate();
}

export function getEffectiveEndDate(req: Pick<BookingRequestRecord, 'type' | 'date' | 'returnDate'>): string {
  if (req.type === 'rent' && req.returnDate && req.returnDate >= req.date) {
    return req.returnDate;
  }
  return req.date;
}

/**
 * Checks if two booking requests for the same car overlap in date (and time when single-day rides match).
 */
export function findOverlappingApprovedRequests(
  candidate: BookingRequestRecord,
  allRequests: BookingRequestRecord[]
): BookingRequestRecord[] {
  const candStart = candidate.date;
  const candEnd = getEffectiveEndDate(candidate);

  return allRequests.filter((other) => {
    if (other.id === candidate.id) return false;
    if (other.carId !== candidate.carId) return false;
    if (other.status !== 'Approved') return false;

    const otherStart = other.date;
    const otherEnd = getEffectiveEndDate(other);

    // Date interval overlap: [candStart, candEnd] intersects [otherStart, otherEnd]
    const datesOverlap = candStart <= otherEnd && candEnd >= otherStart;
    if (!datesOverlap) return false;

    // If both are single-day rides on the exact same date, check 2-hour window overlap
    if (candidate.type === 'ride' && other.type === 'ride' && candStart === otherStart) {
      const toMinutes = (hhmm: string) => {
        const [h, m] = hhmm.split(':').map(Number);
        return (h || 0) * 60 + (m || 0);
      };
      return Math.abs(toMinutes(candidate.time) - toMinutes(other.time)) < 120;
    }

    return true;
  });
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('/assets/') ||
    url.startsWith('/src/assets/') ||
    url.startsWith('https://') ||
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url)
  );
}
