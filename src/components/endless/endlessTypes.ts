import type { CarId } from '../race/raceData';

export type EndlessTrackId = 'speedway' | 'canyon' | 'city' | 'desert' | 'storm';
export type PowerUpType = 'shield' | 'magnet' | 'slowmo' | 'repair';
export type UpgradeKey = 'engine' | 'tires' | 'nitroTank' | 'armor';
export type EndlessGameMode = 'endless' | 'blitz90' | 'hardcore';
export type CarLiveryId = 'factory' | 'ivory_carbon' | 'solar_gold' | 'stealth_matte';
export type NitroFlameId = 'orange' | 'ice' | 'violet';

export interface EndlessCarSpec {
  id: CarId;
  name: string;
  driverName: string;
  tagline: string;
  color: string;
  accentColor: string;
  baseStats: {
    topSpeed: number; // 1..100
    acceleration: number; // 1..100
    handling: number; // 1..100
    nitro: number; // 1..100
  };
}

export interface CarLiverySpec {
  id: CarLiveryId;
  name: string;
  body: string;
  stripe: string;
  trim: string;
}

export interface NitroFlameSpec {
  id: NitroFlameId;
  name: string;
  outer: string;
  core: string;
}

export interface EndlessGameModeSpec {
  id: EndlessGameMode;
  name: string;
  shortTag: string;
  description: string;
}

export interface EndlessTrackSpec {
  id: EndlessTrackId;
  name: string;
  difficulty: number; // 1..5
  description: string;
  skyTop: string;
  skyBottom: string;
  roadColor: string;
  shoulderColor: string;
  edgeColor: string;
  speedBonus: number;
  curveAmp: number;
  curveFreq: number;
  laneScale: number; // <1 narrower
  trafficDensity: number;
  sandFrequency: number;
  gripFactor: number; // 1 normal, <1 slippery
  fogAlpha: number;
}

export interface CarUpgrades {
  engine: number; // 0..4 (Acceleration)
  tires: number; // 0..4 (Handling)
  nitroTank: number; // 0..4 (Nitro)
  armor: number; // 0..4 (Health)
}

export interface MissionDef {
  id: string;
  label: string;
  metric: 'nearmiss' | 'distance' | 'nitroSec' | 'coins' | 'powerups';
  target: number;
  reward: number;
}

export interface DailyMissionState extends MissionDef {
  progress: number;
  claimed: boolean;
}

export interface AchievementDef {
  id:
    | 'first_crash'
    | 'km1_club'
    | 'combo_10'
    | 'storm_survivor'
    | 'track_master'
    | 'rival_hunter';
  title: string;
  description: string;
}

export type GhostSample = [number, number]; // [distanceMeters, normalizedLaneOffset]

export interface EndlessSaveData {
  coins: number;
  bestScores: Record<string, number>; // `${carId}_${trackId}` -> score
  bestDistancesByTrack: Record<EndlessTrackId, number>;
  upgrades: Record<CarId, CarUpgrades>;
  carLiveries: Record<CarId, CarLiveryId>;
  nitroFlame: NitroFlameId;
  selectedMode: EndlessGameMode;
  rivalsPassedTotal: number;
  ghosts: Record<string, GhostSample[]>;
  achievements: string[];
  missionDate: string;
  missions: DailyMissionState[];
}

export interface ReplaySnapshot {
  dist: number;
  playerX: number; // -1..1 road normalized
  playerAngle: number;
  roadShift: number;
  nitroActive: boolean;
  shieldActive: boolean;
  hitFlash: number;
  hazards: {
    x: number; // -1..1
    relY: number; // -1..1 canvas height fraction
    kind: string;
    color: string;
    w: number;
    h: number;
  }[];
}

export interface EndlessRunSummary {
  carId: CarId;
  trackId: EndlessTrackId;
  mode: EndlessGameMode;
  finishReason: 'wrecked' | 'timeup';
  distanceM: number;
  score: number;
  coinsEarned: number;
  nearMisses: number;
  maxCombo: number;
  nitroSeconds: number;
  powerUpsCollected: number;
  rivalsPassed: number;
  boostPadsHit: number;
  slipstreamCount: number;
  isNewBest: boolean;
  previousBest: number;
  newlyUnlockedAchievements: AchievementDef[];
  newlyCompletedMissions: DailyMissionState[];
  replayFrames: ReplaySnapshot[];
}

export const ENDLESS_MODES: EndlessGameModeSpec[] = [
  {
    id: 'endless',
    name: 'Endless',
    shortTag: 'Survival',
    description: 'Classic highway run until armor reaches zero.',
  },
  {
    id: 'blitz90',
    name: '90s Blitz',
    shortTag: 'Time Attack',
    description: '90-second sprint with fast nitro & crash recovery.',
  },
  {
    id: 'hardcore',
    name: 'Hardcore 2x',
    shortTag: '1-Hit · 2x Coins',
    description: 'Single impact ends the run, but rewards 2x coins.',
  },
];

export const CAR_LIVERIES: CarLiverySpec[] = [
  { id: 'factory', name: 'Factory Spec', body: '#F45116', stripe: '#111111', trim: '#111111' },
  { id: 'ivory_carbon', name: 'Ivory Carbon', body: '#F5F1EA', stripe: '#F45116', trim: '#111111' },
  { id: 'solar_gold', name: 'Solar Amber', body: '#D97706', stripe: '#111111', trim: '#FFF3E0' },
  { id: 'stealth_matte', name: 'Stealth Matte', body: '#18181B', stripe: '#F45116', trim: '#F45116' },
];

export const NITRO_FLAMES: NitroFlameSpec[] = [
  { id: 'orange', name: 'Racing Orange', outer: '#F45116', core: '#FFF3E0' },
  { id: 'ice', name: 'Cryo Blue', outer: '#38BDF8', core: '#E0F2FE' },
  { id: 'violet', name: 'Plasma Violet', outer: '#A855F7', core: '#F3E8FF' },
];

export const ENDLESS_CARS: EndlessCarSpec[] = [
  {
    id: 'aero',
    name: 'AERO',
    driverName: 'Kai',
    tagline: 'Ultra-low drag hyper-coupe built for 360+ km/h highway pulls.',
    color: '#F45116',
    accentColor: '#111111',
    baseStats: { topSpeed: 92, acceleration: 68, handling: 74, nitro: 80 },
  },
  {
    id: 'power',
    name: 'POWER',
    driverName: 'Rex',
    tagline: 'Twin-turbo V12 muscle prototype with brutal launch recovery.',
    color: '#111111',
    accentColor: '#F45116',
    baseStats: { topSpeed: 76, acceleration: 94, handling: 72, nitro: 86 },
  },
  {
    id: 'ai',
    name: 'AI',
    driverName: 'Nova',
    tagline: 'Adaptive telemetry racer with razor-sharp wet & canyon grip.',
    color: '#F5F1EA',
    accentColor: '#F45116',
    baseStats: { topSpeed: 80, acceleration: 78, handling: 95, nitro: 78 },
  },
];

export const ENDLESS_TRACKS: EndlessTrackSpec[] = [
  {
    id: 'speedway',
    name: 'Speedway',
    difficulty: 2,
    description: 'Long straights, high speed, orange sunrise sky.',
    skyTop: '#2B160D',
    skyBottom: '#F45116',
    roadColor: '#1E1D1B',
    shoulderColor: '#3A342E',
    edgeColor: '#F45116',
    speedBonus: 1.15,
    curveAmp: 0.22,
    curveFreq: 0.0022,
    laneScale: 1.08,
    trafficDensity: 0.78,
    sandFrequency: 0,
    gripFactor: 1,
    fogAlpha: 0,
  },
  {
    id: 'canyon',
    name: 'Twisty Canyon',
    difficulty: 3,
    description: 'Sharp winding curves, rock walls on both sides.',
    skyTop: '#2D1A12',
    skyBottom: '#C86D3B',
    roadColor: '#24211E',
    shoulderColor: '#6D4C3D',
    edgeColor: '#E5A973',
    speedBonus: 0.96,
    curveAmp: 0.72,
    curveFreq: 0.0046,
    laneScale: 0.86,
    trafficDensity: 0.7,
    sandFrequency: 0,
    gripFactor: 0.95,
    fogAlpha: 0,
  },
  {
    id: 'city',
    name: 'Neon City Night',
    difficulty: 4,
    description: 'Dense traffic, neon signs, wet reflective road.',
    skyTop: '#070910',
    skyBottom: '#1B1F33',
    roadColor: '#141720',
    shoulderColor: '#252B3B',
    edgeColor: '#F45116',
    speedBonus: 1.02,
    curveAmp: 0.32,
    curveFreq: 0.0028,
    laneScale: 1,
    trafficDensity: 1.38,
    sandFrequency: 0,
    gripFactor: 0.92,
    fogAlpha: 0.06,
  },
  {
    id: 'desert',
    name: 'Desert Dunes',
    difficulty: 3,
    description: 'Sand patches that slow the car, desert cacti, and heat shimmer.',
    skyTop: '#5B2D14',
    skyBottom: '#E9B36E',
    roadColor: '#2C2721',
    shoulderColor: '#D6B68B',
    edgeColor: '#F5F1EA',
    speedBonus: 1,
    curveAmp: 0.44,
    curveFreq: 0.0033,
    laneScale: 0.98,
    trafficDensity: 0.82,
    sandFrequency: 1,
    gripFactor: 0.9,
    fogAlpha: 0.05,
  },
  {
    id: 'storm',
    name: 'Mountain Storm',
    difficulty: 5,
    description: 'Rain, fog, slippery grip, lightning flashes.',
    skyTop: '#0B1117',
    skyBottom: '#293542',
    roadColor: '#151B22',
    shoulderColor: '#2C3743',
    edgeColor: '#93C5FD',
    speedBonus: 0.98,
    curveAmp: 0.56,
    curveFreq: 0.004,
    laneScale: 0.92,
    trafficDensity: 0.95,
    sandFrequency: 0,
    gripFactor: 0.66,
    fogAlpha: 0.28,
  },
];

export const UPGRADE_CATALOG: {
  key: UpgradeKey;
  label: string;
  statHint: string;
  prices: number[];
}[] = [
  { key: 'engine', label: 'Engine', statHint: '+Acceleration', prices: [60, 140, 260, 420] },
  { key: 'tires', label: 'Tires', statHint: '+Handling & Grip', prices: [60, 140, 260, 420] },
  { key: 'nitroTank', label: 'Nitro Tank', statHint: '+Nitro Capacity', prices: [50, 120, 230, 380] },
  { key: 'armor', label: 'Armor', statHint: '+Max Health', prices: [55, 130, 240, 390] },
];

export const MISSION_POOL: MissionDef[] = [
  { id: 'm_nearmiss', label: 'Near-miss 15 cars', metric: 'nearmiss', target: 15, reward: 120 },
  { id: 'm_dist3k', label: 'Reach 3 km on any track', metric: 'distance', target: 3000, reward: 180 },
  { id: 'm_nitro10', label: 'Use nitro for 10s total', metric: 'nitroSec', target: 10, reward: 140 },
  { id: 'm_coins50', label: 'Collect 50 coins', metric: 'coins', target: 50, reward: 110 },
  { id: 'm_power3', label: 'Collect 3 power-ups', metric: 'powerups', target: 3, reward: 130 },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_crash', title: 'First Run', description: 'Complete your first high-speed highway run.' },
  { id: 'km1_club', title: '1 KM Club', description: 'Cross 1,000 meters in one endless run.' },
  { id: 'combo_10', title: 'Combo x10', description: 'Reach a x10 near-miss combo multiplier.' },
  { id: 'storm_survivor', title: 'Storm Survivor', description: 'Survive 1,500m on Mountain Storm.' },
  { id: 'rival_hunter', title: 'Rival Hunter', description: 'Overtake 3 AOA Rival interceptors across runs.' },
  { id: 'track_master', title: 'Track Master', description: 'Reach 2 km on every single track.' },
];

const STORAGE_KEY = 'aoa_endless_save_v1';

function getTodayString(): string {
  try {
    return new Date().toISOString().slice(0, 10);
  } catch {
    return '2026-12-15';
  }
}

export function buildDailyMissions(dateStr: string): DailyMissionState[] {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) | 0;
  }
  const picked: DailyMissionState[] = [];
  const used = new Set<number>();
  let idx = Math.abs(hash) % MISSION_POOL.length;
  while (picked.length < 3) {
    if (!used.has(idx)) {
      used.add(idx);
      picked.push({ ...MISSION_POOL[idx], progress: 0, claimed: false });
    }
    idx = (idx + 2) % MISSION_POOL.length;
  }
  return picked;
}

export function createDefaultSaveData(): EndlessSaveData {
  const today = getTodayString();
  return {
    coins: 80,
    bestScores: {},
    bestDistancesByTrack: {
      speedway: 0,
      canyon: 0,
      city: 0,
      desert: 0,
      storm: 0,
    },
    upgrades: {
      aero: { engine: 0, tires: 0, nitroTank: 0, armor: 0 },
      power: { engine: 0, tires: 0, nitroTank: 0, armor: 0 },
      ai: { engine: 0, tires: 0, nitroTank: 0, armor: 0 },
    },
    carLiveries: {
      aero: 'factory',
      power: 'stealth_matte',
      ai: 'ivory_carbon',
    },
    nitroFlame: 'orange',
    selectedMode: 'endless',
    rivalsPassedTotal: 0,
    ghosts: {},
    achievements: [],
    missionDate: today,
    missions: buildDailyMissions(today),
  };
}

export function loadEndlessSave(): EndlessSaveData {
  const fallback = createDefaultSaveData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<EndlessSaveData>;
    const today = getTodayString();
    const keepMissions =
      parsed.missionDate === today && Array.isArray(parsed.missions) && parsed.missions.length === 3;

    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : fallback.coins,
      bestScores: parsed.bestScores || {},
      bestDistancesByTrack: {
        ...fallback.bestDistancesByTrack,
        ...(parsed.bestDistancesByTrack || {}),
      },
      upgrades: {
        aero: { ...fallback.upgrades.aero, ...(parsed.upgrades?.aero || {}) },
        power: { ...fallback.upgrades.power, ...(parsed.upgrades?.power || {}) },
        ai: { ...fallback.upgrades.ai, ...(parsed.upgrades?.ai || {}) },
      },
      carLiveries: {
        ...fallback.carLiveries,
        ...(parsed.carLiveries || {}),
      },
      nitroFlame: parsed.nitroFlame || fallback.nitroFlame,
      selectedMode: parsed.selectedMode || fallback.selectedMode,
      rivalsPassedTotal:
        typeof parsed.rivalsPassedTotal === 'number' ? parsed.rivalsPassedTotal : 0,
      ghosts: parsed.ghosts || {},
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      missionDate: today,
      missions: keepMissions
        ? (parsed.missions as DailyMissionState[])
        : buildDailyMissions(today),
    };
  } catch {
    return fallback;
  }
}

export function writeEndlessSave(data: EndlessSaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Graceful no-op when storage quota or private mode blocks localStorage
  }
}

export function getUpgradedStats(car: EndlessCarSpec, upg: CarUpgrades) {
  return {
    topSpeed: Math.min(100, car.baseStats.topSpeed + upg.engine * 2),
    acceleration: Math.min(100, car.baseStats.acceleration + upg.engine * 5),
    handling: Math.min(100, car.baseStats.handling + upg.tires * 5),
    nitro: Math.min(100, car.baseStats.nitro + upg.nitroTank * 6),
    maxHealth: 100 + upg.armor * 20,
  };
}

export function resolveCarColors(car: EndlessCarSpec, liveryId: CarLiveryId): {
  body: string;
  stripe: string;
  trim: string;
} {
  if (liveryId === 'factory') {
    return {
      body: car.color,
      stripe: car.accentColor,
      trim: car.id === 'power' ? '#F45116' : '#111111',
    };
  }
  const found = CAR_LIVERIES.find((l) => l.id === liveryId);
  return found
    ? { body: found.body, stripe: found.stripe, trim: found.trim }
    : { body: car.color, stripe: car.accentColor, trim: '#111111' };
}
