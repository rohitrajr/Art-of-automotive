export type CarId = 'aero' | 'power' | 'ai';
export type TrackId = 'speedway' | 'twisty' | 'figure8' | 'aoa';
export type SegmentType = 'straight' | 'tight-corner' | 'wide-corner' | 'chicane';

export interface CarStats {
  speed: number;
  acceleration: number;
  handling: number;
  consistency: number;
}

export interface RaceCarProfile {
  id: CarId;
  num: string;
  name: string;
  discipline: string;
  driverName: string;
  styleTag: string;
  color: string;
  secondaryColor: string;
  trailColor: string;
  strength: string;
  weakness: string;
  baseStats: CarStats;
}

export interface TrackSegment {
  type: SegmentType;
  label: string;
  startT: number;
  endT: number;
  weight: number;
}

export interface TrackLayout {
  id: TrackId;
  name: string;
  subtitle: string;
  favoredCar: CarId;
  favoredReason: string;
  pathD: string;
  simplePathD: string;
  startX: number;
  startY: number;
  segments: TrackSegment[];
}

export interface TuningAllocation {
  aero: number;
  power: number;
  ai: number;
}

export interface LapResult {
  lap: number;
  durationSec: number;
  mistakes: number;
}

export interface CarRaceOutcome {
  carId: CarId;
  totalTimeSec: number;
  laps: LapResult[];
  effectiveStats: CarStats;
  mistakes: number;
  timeline: { elapsedSec: number; progress: number }[];
}

export interface OvertakeEvent {
  elapsedSec: number;
  passerId: CarId;
  passedId: CarId;
  lap: number;
}

export interface RaceSimulationResult {
  track: TrackLayout;
  outcomes: CarRaceOutcome[];
  podium: CarRaceOutcome[];
  overtakes: OvertakeEvent[];
  whyWon: string;
  decidingStats: string[];
  totalDurationSec: number;
}

export const RACE_CARS: RaceCarProfile[] = [
  {
    id: 'aero',
    num: '01',
    name: 'AERO',
    discipline: 'Aerodynamics',
    driverName: 'Kai',
    styleTag: 'Slipstream Ace',
    color: '#F45116',
    secondaryColor: '#111111',
    trailColor: '#F45116',
    strength: 'Blistering top speed on long straights with ultra-low drag.',
    weakness: 'Slower spool-up out of tight hairpin corners.',
    baseStats: { speed: 94, acceleration: 68, handling: 74, consistency: 82 },
  },
  {
    id: 'power',
    num: '02',
    name: 'POWER',
    discipline: 'Powertrain',
    driverName: 'Rex',
    styleTag: 'Torque Brawler',
    color: '#111111',
    secondaryColor: '#F45116',
    trailColor: '#2E2B28',
    strength: 'Explosive acceleration and recovery blasting out of corners.',
    weakness: 'Lower top-end speed and slight tire wear on lap 3.',
    baseStats: { speed: 75, acceleration: 96, handling: 76, consistency: 77 },
  },
  {
    id: 'ai',
    num: '03',
    name: 'AI',
    discipline: 'Intelligent Technology',
    driverName: 'Nova',
    styleTag: 'Apex Neural Pilot',
    color: '#F5F1EA',
    secondaryColor: '#F45116',
    trailColor: '#FF8A3D',
    strength: 'Surgical cornering lines, adaptive telemetry, almost zero mistakes.',
    weakness: 'Medium straight-line speed and cautious opening lap.',
    baseStats: { speed: 79, acceleration: 78, handling: 96, consistency: 97 },
  },
];

export const TRACK_LAYOUTS: TrackLayout[] = [
  {
    id: 'speedway',
    name: 'Speedway Oval',
    subtitle: 'Long high-speed straights',
    favoredCar: 'aero',
    favoredReason: 'long full-throttle straights let AERO stretch its low-drag top speed advantage',
    pathD:
      'M 190 92 L 570 92 C 685 92, 685 308, 570 308 L 190 308 C 75 308, 75 92, 190 92 Z',
    simplePathD:
      'M 190 100 L 570 100 C 675 100, 675 300, 570 300 L 190 300 C 85 300, 85 100, 190 100 Z',
    startX: 330,
    startY: 92,
    segments: [
      { type: 'straight', label: 'North Backstretch', startT: 0, endT: 0.34, weight: 1.3 },
      { type: 'wide-corner', label: 'East Sweeper', startT: 0.34, endT: 0.5, weight: 0.7 },
      { type: 'straight', label: 'Main Grandstand Straight', startT: 0.5, endT: 0.84, weight: 1.3 },
      { type: 'wide-corner', label: 'West Banking', startT: 0.84, endT: 1, weight: 0.7 },
    ],
  },
  {
    id: 'twisty',
    name: 'Twisty Circuit',
    subtitle: 'Technical hairpins & S-bends',
    favoredCar: 'ai',
    favoredReason: 'dense technical hairpins and chicanes reward AI precision handling and zero-mistake rhythm',
    pathD:
      'M 150 96 L 340 96 C 420 96, 410 175, 480 175 C 545 175, 550 90, 620 112 C 695 135, 675 265, 595 292 C 520 318, 490 232, 418 242 C 348 252, 345 322, 248 312 C 165 304, 185 225, 112 204 C 60 188, 72 96, 150 96 Z',
    simplePathD:
      'M 150 104 L 340 104 C 420 104, 410 178, 480 178 C 550 178, 560 104, 625 124 C 680 144, 665 260, 590 288 C 510 314, 480 238, 410 248 C 330 258, 330 315, 235 306 C 145 296, 80 220, 95 156 C 108 106, 125 104, 150 104 Z',
    startX: 220,
    startY: 96,
    segments: [
      { type: 'straight', label: 'Pit Exit Dash', startT: 0, endT: 0.14, weight: 0.65 },
      { type: 'tight-corner', label: 'Hairpin One', startT: 0.14, endT: 0.36, weight: 1.15 },
      { type: 'chicane', label: 'Esses Complex', startT: 0.36, endT: 0.62, weight: 1.2 },
      { type: 'tight-corner', label: 'Switchback', startT: 0.62, endT: 0.85, weight: 1.15 },
      { type: 'wide-corner', label: 'Final Bend', startT: 0.85, endT: 1, weight: 0.85 },
    ],
  },
  {
    id: 'figure8',
    name: 'Figure-8 Sprint',
    subtitle: 'Crossings & punchy exits',
    favoredCar: 'power',
    favoredReason: 'repeated slow crossings into short burst zones amplify POWER’s explosive torque exits',
    pathD:
      'M 195 108 C 295 108, 340 162, 380 200 C 420 238, 465 292, 565 292 C 668 292, 668 108, 565 108 C 465 108, 420 162, 380 200 C 340 238, 295 292, 195 292 C 92 292, 92 108, 195 108 Z',
    simplePathD:
      'M 195 112 C 295 112, 340 165, 380 200 C 420 235, 465 288, 565 288 C 660 288, 660 112, 565 112 C 465 112, 420 165, 380 200 C 340 235, 295 288, 195 288 C 100 288, 100 112, 195 112 Z',
    startX: 210,
    startY: 108,
    segments: [
      { type: 'chicane', label: 'West Crossing', startT: 0, endT: 0.25, weight: 1.05 },
      { type: 'wide-corner', label: 'East Loop', startT: 0.25, endT: 0.5, weight: 1.0 },
      { type: 'chicane', label: 'Center Crossover', startT: 0.5, endT: 0.75, weight: 1.05 },
      { type: 'straight', label: 'West Exit Burst', startT: 0.75, endT: 1, weight: 0.9 },
    ],
  },
  {
    id: 'aoa',
    name: 'AOA Track',
    subtitle: 'Signature A-O-A mixed circuit',
    favoredCar: 'ai',
    favoredReason: 'balancing A-apex climbs, the O-carousel, and the final A-chicane tests all-around telemetry',
    // Closed circuit spelling stylized A - O - A silhouette loop
    pathD:
      'M 110 285 L 185 95 L 255 245 L 305 160 C 330 96, 445 96, 465 180 C 482 260, 395 296, 330 250 L 495 268 L 575 95 L 655 285 C 600 325, 470 336, 380 332 C 275 328, 165 325, 110 285 Z',
    simplePathD:
      'M 115 280 L 185 102 L 255 240 L 312 162 C 345 104, 445 104, 462 182 C 478 252, 395 285, 335 245 L 495 262 L 575 102 L 650 280 C 595 318, 465 326, 380 324 C 280 322, 165 318, 115 280 Z',
    startX: 185,
    startY: 95,
    segments: [
      { type: 'straight', label: 'First "A" Ascent', startT: 0, endT: 0.22, weight: 1.0 },
      { type: 'wide-corner', label: '"O" Carousel', startT: 0.22, endT: 0.5, weight: 1.05 },
      { type: 'tight-corner', label: 'Second "A" Hairpin', startT: 0.5, endT: 0.72, weight: 1.1 },
      { type: 'chicane', label: 'Return Apron', startT: 0.72, endT: 1, weight: 0.95 },
    ],
  },
];

export function computeEffectiveStats(car: RaceCarProfile, tuning: TuningAllocation): CarStats {
  const pts = tuning[car.id] || 0;
  // Distribute tuning bonus realistically according to car architecture
  const speedBonus = car.id === 'aero' ? pts * 2.1 : pts * 1.4;
  const accelBonus = car.id === 'power' ? pts * 2.1 : pts * 1.5;
  const handlingBonus = car.id === 'ai' ? pts * 1.8 : pts * 1.6;
  const consistencyBonus = pts * 0.7;

  return {
    speed: Math.min(100, Math.round(car.baseStats.speed + speedBonus)),
    acceleration: Math.min(100, Math.round(car.baseStats.acceleration + accelBonus)),
    handling: Math.min(100, Math.round(car.baseStats.handling + handlingBonus)),
    consistency: Math.min(100, Math.round(car.baseStats.consistency + consistencyBonus)),
  };
}

/**
 * Deterministic-first segment-based 3-lap simulation with 3-5% race variance & consistency mistake checks.
 */
export function simulateThreeLapRace(
  track: TrackLayout,
  tuning: TuningAllocation,
  lapCount = 3
): RaceSimulationResult {
  const outcomes: CarRaceOutcome[] = RACE_CARS.map((car) => {
    const stats = computeEffectiveStats(car, tuning);
    const laps: LapResult[] = [];
    const timeline: { elapsedSec: number; progress: number }[] = [{ elapsedSec: 0, progress: 0 }];

    let elapsedSec = 0;
    let totalMistakes = 0;

    for (let lap = 1; lap <= lapCount; lap++) {
      let lapSec = 0;
      let lapMistakes = 0;

      for (const seg of track.segments) {
        let segScore = 0;
        if (seg.type === 'straight') {
          segScore = stats.speed * 0.72 + stats.acceleration * 0.28;
        } else if (seg.type === 'wide-corner') {
          segScore = stats.handling * 0.45 + stats.speed * 0.35 + stats.acceleration * 0.2;
        } else if (seg.type === 'tight-corner') {
          segScore = stats.handling * 0.56 + stats.acceleration * 0.28 + stats.consistency * 0.16;
        } else {
          // chicane / crossover favors acceleration exit + handling
          segScore = stats.acceleration * 0.48 + stats.handling * 0.4 + stats.consistency * 0.12;
        }

        // Character strengths / weaknesses
        if (car.id === 'aero' && seg.type === 'tight-corner') segScore -= 4.5;
        if (car.id === 'power' && lap === lapCount && lapCount >= 3) segScore -= 3.2; // tire wear on lap 3
        if (car.id === 'ai' && lap === 1) segScore -= 3.5; // cautious first lap

        // 3-5% random race variance
        const variance = 1 + (Math.random() * 0.045 - 0.022);

        // Mistake chance inversely proportional to Consistency
        const mistakeProb = Math.max(0.015, (100 - stats.consistency) * 0.0042);
        let mistakePenalty = 0;
        if (Math.random() < mistakeProb) {
          mistakePenalty = 0.34;
          lapMistakes += 1;
          totalMistakes += 1;
        }

        // Convert segment score into realistic ~1.8s-2.4s animated segment duration
        const baseSegSec = (3.45 - (segScore / 100) * 1.45) * seg.weight * variance + mistakePenalty;
        lapSec += baseSegSec;
        elapsedSec += baseSegSec;

        const lapFraction = (lap - 1 + seg.endT) / lapCount;
        timeline.push({
          elapsedSec: Number(elapsedSec.toFixed(3)),
          progress: Math.min(1, lapFraction),
        });
      }

      laps.push({
        lap,
        durationSec: Number(lapSec.toFixed(2)),
        mistakes: lapMistakes,
      });
    }

    return {
      carId: car.id,
      totalTimeSec: Number(elapsedSec.toFixed(2)),
      laps,
      effectiveStats: stats,
      mistakes: totalMistakes,
      timeline,
    };
  });

  const podium = [...outcomes].sort((a, b) => a.totalTimeSec - b.totalTimeSec);
  const winner = podium[0];
  const winnerProfile = RACE_CARS.find((c) => c.id === winner.carId)!;
  const runnerUp = podium[1];
  const margin = (runnerUp.totalTimeSec - winner.totalTimeSec).toFixed(2);
  const totalDurationSec = Math.max(...outcomes.map((o) => o.totalTimeSec));

  // Detect overtakes by sampling leader / rankings across elapsed timestamps
  const overtakes: OvertakeEvent[] = [];
  let prevOrder: CarId[] = [];
  const sampleCount = 24;
  for (let i = 1; i < sampleCount; i++) {
    const t = (totalDurationSec * i) / sampleCount;
    const ranks = outcomes
      .map((o) => ({ carId: o.carId, p: interpolateTimelineProgress(o.timeline, t) }))
      .sort((a, b) => b.p - a.p);
    const order = ranks.map((r) => r.carId);

    if (prevOrder.length === 3 && order[0] !== prevOrder[0]) {
      const avgProg = ranks[0].p;
      overtakes.push({
        elapsedSec: Number(t.toFixed(2)),
        passerId: order[0],
        passedId: prevOrder[0],
        lap: Math.min(lapCount, Math.floor(avgProg * lapCount) + 1),
      });
    }
    prevOrder = order;
  }

  let whyWon = `${winnerProfile.name} (${winnerProfile.driverName}) claimed P1 by ${margin}s`;
  if (track.id === 'speedway' && winner.carId === 'aero') {
    whyWon += ` because Speedway Oval's long straights maximized Kai's ${winner.effectiveStats.speed} top speed & low drag.`;
  } else if (track.id === 'twisty' && winner.carId === 'ai') {
    whyWon += ` because Twisty Circuit's tight corners rewarded Nova's ${winner.effectiveStats.handling} handling & ${winner.mistakes === 0 ? 'zero-mistake' : 'steady'} lines.`;
  } else if (track.id === 'figure8' && winner.carId === 'power') {
    whyWon += ` because Figure-8 crossings favored Rex's ${winner.effectiveStats.acceleration} explosive exit acceleration.`;
  } else {
    whyWon += ` thanks to ${
      tuning[winner.carId] > 0 ? `+${tuning[winner.carId]} tuning allocation and ` : ''
    }strong segment balance on ${track.name}.`;
  }

  const decidingStats = [
    `Top Speed: ${winner.effectiveStats.speed}`,
    `Acceleration: ${winner.effectiveStats.acceleration}`,
    `Handling: ${winner.effectiveStats.handling}`,
    `Mistakes: ${winner.mistakes}`,
  ];

  return {
    track,
    outcomes,
    podium,
    overtakes,
    whyWon,
    decidingStats,
    totalDurationSec,
  };
}

export function interpolateTimelineProgress(
  timeline: { elapsedSec: number; progress: number }[],
  elapsedSec: number
): number {
  if (elapsedSec <= 0) return 0;
  const last = timeline[timeline.length - 1];
  if (elapsedSec >= last.elapsedSec) return 1;

  for (let i = 1; i < timeline.length; i++) {
    const prev = timeline[i - 1];
    const curr = timeline[i];
    if (elapsedSec <= curr.elapsedSec) {
      const span = Math.max(0.0001, curr.elapsedSec - prev.elapsedSec);
      const ratio = (elapsedSec - prev.elapsedSec) / span;
      return prev.progress + (curr.progress - prev.progress) * ratio;
    }
  }
  return 1;
}
