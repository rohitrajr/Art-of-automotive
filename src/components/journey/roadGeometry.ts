export type RouteChoice = 'scenic' | 'speed';

export interface RoadMilestone {
  id: string;
  step: string;
  title: string;
  detail: string;
  progress: number;
  x: number;
  y: number;
}

export interface RoadPropItem {
  type: 'tree' | 'rock' | 'sign-speed' | 'sign-curve';
  x: number;
  y: number;
  scale: number;
}

export interface RoadGeometryData {
  width: number;
  height: number;
  isMobile: boolean;
  scenicFullD: string;
  speedFullD: string;
  scenicBranchD: string;
  speedBranchD: string;
  forkPoint: { x: number; y: number };
  rejoinPoint: { x: number; y: number };
  parkPoint: { x: number; y: number };
  lakeCenter: { x: number; y: number };
  chevrons: { x: number; y: number; angle: number }[];
  milestones: RoadMilestone[];
  props: RoadPropItem[];
}

/**
 * Generates responsive winding SVG road geometry matching full document height.
 * Includes S-curves, a circular roundabout, a desktop loop-the-loop curl,
 * and a mid-page Scenic vs Speed fork that rejoins cleanly before Arrival.
 */
export function buildRoadGeometry(
  rawWidth: number,
  rawHeight: number,
  isMobile: boolean,
  customParkY?: number
): RoadGeometryData {
  const W = Math.max(320, rawWidth);
  const H = Math.max(3600, rawHeight);

  const px = (frac: number) => Math.round(W * frac);
  const py = (frac: number) => Math.round(H * frac);

  const startX = isMobile ? px(0.76) : px(0.83);
  const startY = isMobile ? 420 : 470;

  // Segment 1: Hero -> Roundabout -> Loop-the-Loop -> Fork
  let preFork = `M ${startX} ${startY} `;

  if (isMobile) {
    // Gentler mobile S-curve (no loop-the-loop)
    preFork += `C ${px(0.84)} ${py(0.11)}, ${px(0.22)} ${py(0.14)}, ${px(0.24)} ${py(0.21)} `;
    // Compact roundabout sweep
    const rCx = px(0.5);
    const rCy = py(0.29);
    const rR = Math.min(72, px(0.18));
    preFork += `C ${px(0.26)} ${py(0.26)}, ${rCx - rR} ${rCy - 20}, ${rCx} ${rCy - rR} `;
    preFork += `A ${rR} ${rR} 0 1 1 ${rCx - 2} ${rCy + rR} `;
    preFork += `C ${px(0.32)} ${py(0.35)}, ${px(0.72)} ${py(0.39)}, ${px(0.5)} ${py(0.46)}`;
  } else {
    // Wide editorial S-curves down left & right
    preFork += `C ${px(0.88)} ${py(0.11)}, ${px(0.15)} ${py(0.13)}, ${px(0.16)} ${py(0.2)} `;

    // Circular Roundabout around ~26% height
    const rCx = px(0.52);
    const rCy = py(0.27);
    const rR = 115;
    preFork += `C ${px(0.18)} ${py(0.25)}, ${rCx - rR - 40} ${rCy - 35}, ${rCx} ${rCy - rR} `;
    preFork += `A ${rR} ${rR} 0 1 1 ${rCx + 1} ${rCy + rR} `;

    // Full 360-degree Loop-the-Loop curl around ~37% height
    const lCx = px(0.26);
    const lCy = py(0.37);
    preFork += `C ${px(0.34)} ${py(0.32)}, ${lCx + 150} ${lCy + 80}, ${lCx + 115} ${lCy} `;
    preFork += `C ${lCx + 90} ${lCy - 120}, ${lCx - 105} ${lCy - 120}, ${lCx - 115} ${lCy} `;
    preFork += `C ${lCx - 125} ${lCy + 115}, ${lCx + 125} ${lCy + 115}, ${px(0.5)} ${py(0.46)}`;
  }

  const forkPoint = { x: px(0.5), y: py(0.46) };
  const rejoinPoint = { x: px(0.5), y: py(0.64) };

  // Branch A: Scenic Route (longer, curvier, passes trees & lake on left)
  const scenicBranchSegments = isMobile
    ? `C ${px(0.26)} ${py(0.49)}, ${px(0.16)} ${py(0.54)}, ${px(0.28)} ${py(0.58)} ` +
      `C ${px(0.38)} ${py(0.61)}, ${px(0.32)} ${py(0.63)}, ${rejoinPoint.x} ${rejoinPoint.y}`
    : `C ${px(0.28)} ${py(0.48)}, ${px(0.1)} ${py(0.51)}, ${px(0.16)} ${py(0.56)} ` +
      `C ${px(0.22)} ${py(0.6)}, ${px(0.12)} ${py(0.62)}, ${px(0.28)} ${py(0.635)} ` +
      `C ${px(0.4)} ${py(0.645)}, ${px(0.44)} ${py(0.64)}, ${rejoinPoint.x} ${rejoinPoint.y}`;

  // Branch B: Speed Route (shorter, crisp right-side racing chicane)
  const speedBranchSegments = isMobile
    ? `C ${px(0.74)} ${py(0.5)}, ${px(0.76)} ${py(0.58)}, ${rejoinPoint.x} ${rejoinPoint.y}`
    : `C ${px(0.78)} ${py(0.49)}, ${px(0.84)} ${py(0.57)}, ${rejoinPoint.x} ${rejoinPoint.y}`;

  const scenicBranchD = `M ${forkPoint.x} ${forkPoint.y} ${scenicBranchSegments}`;
  const speedBranchD = `M ${forkPoint.x} ${forkPoint.y} ${speedBranchSegments}`;

  // Segment 3: Rejoin -> Final Sweeps -> Open Arrival Parking Stage above Footer Garage
  const fallbackParkY = H - (isMobile ? 595 : 620);
  const parkPoint = {
    x: isMobile ? px(0.58) : px(0.76),
    y:
      typeof customParkY === 'number' && customParkY > 1200
        ? Math.min(H - 420, Math.max(H * 0.72, customParkY))
        : fallbackParkY,
  };

  const postRejoin = isMobile
    ? ` C ${px(0.78)} ${py(0.7)}, ${px(0.24)} ${py(0.77)}, ${px(0.34)} ${py(0.84)} ` +
      `C ${px(0.44)} ${parkPoint.y - 130}, ${px(0.64)} ${parkPoint.y - 90}, ${parkPoint.x} ${parkPoint.y}`
    : ` C ${px(0.86)} ${py(0.69)}, ${px(0.14)} ${py(0.75)}, ${px(0.22)} ${py(0.82)} ` +
      `C ${px(0.3)} ${parkPoint.y - 160}, ${px(0.84)} ${parkPoint.y - 110}, ${parkPoint.x} ${parkPoint.y}`;

  const scenicFullD = `${preFork} ${scenicBranchSegments}${postRejoin}`;
  const speedFullD = `${preFork} ${speedBranchSegments}${postRejoin}`;

  const lakeCenter = isMobile
    ? { x: px(0.15), y: py(0.55) }
    : { x: px(0.25), y: py(0.555) };

  const chevrons = [
    { x: isMobile ? px(0.72) : px(0.76), y: py(0.515), angle: 78 },
    { x: isMobile ? px(0.75) : px(0.8), y: py(0.55), angle: 95 },
    { x: isMobile ? px(0.66) : px(0.69), y: py(0.595), angle: 122 },
  ];

  const milestones: RoadMilestone[] = [
    {
      id: 'design',
      step: '01',
      title: 'Design',
      detail: 'Wind-sculpted clay proportions & optical surface flow.',
      progress: 0.14,
      x: isMobile ? px(0.28) : px(0.19),
      y: py(0.16),
    },
    {
      id: 'prototype',
      step: '02',
      title: 'Prototype',
      detail: 'Autoclaved carbon tub, loop telemetry & active dampers.',
      progress: 0.34,
      x: isMobile ? px(0.68) : px(0.76),
      y: py(0.34),
    },
    {
      id: 'test',
      step: '03',
      title: 'Test',
      detail: 'Fork calibration: scenic endurance vs peak-velocity aero.',
      progress: 0.62,
      x: isMobile ? px(0.5) : px(0.52),
      y: py(0.635),
    },
    {
      id: 'launch',
      step: '04',
      title: 'Launch',
      detail: 'Final commissioning shakedown & arrival celebration.',
      progress: 0.84,
      x: isMobile ? px(0.34) : px(0.24),
      y: py(0.835),
    },
  ];

  const props: RoadPropItem[] = isMobile
    ? [
        { type: 'tree', x: px(0.12), y: py(0.2), scale: 0.85 },
        { type: 'tree', x: px(0.1), y: py(0.51), scale: 0.9 },
        { type: 'rock', x: px(0.86), y: py(0.72), scale: 0.8 },
        { type: 'sign-speed', x: px(0.84), y: py(0.54), scale: 0.85 },
      ]
    : [
        { type: 'tree', x: px(0.1), y: py(0.14), scale: 1 },
        { type: 'tree', x: px(0.08), y: py(0.23), scale: 0.85 },
        { type: 'rock', x: px(0.88), y: py(0.19), scale: 1 },
        { type: 'sign-curve', x: px(0.38), y: py(0.25), scale: 0.95 },
        { type: 'tree', x: px(0.08), y: py(0.49), scale: 1.05 },
        { type: 'tree', x: px(0.07), y: py(0.58), scale: 1.15 },
        { type: 'tree', x: px(0.27), y: py(0.51), scale: 0.9 },
        { type: 'rock', x: px(0.14), y: py(0.62), scale: 0.95 },
        { type: 'sign-speed', x: px(0.87), y: py(0.52), scale: 1 },
        { type: 'sign-speed', x: px(0.84), y: py(0.59), scale: 0.9 },
        { type: 'tree', x: px(0.89), y: py(0.74), scale: 1 },
        { type: 'rock', x: px(0.14), y: py(0.81), scale: 1.05 },
        { type: 'tree', x: px(0.86), y: py(0.88), scale: 0.95 },
      ];

  return {
    width: W,
    height: H,
    isMobile,
    scenicFullD,
    speedFullD,
    scenicBranchD,
    speedBranchD,
    forkPoint,
    rejoinPoint,
    parkPoint,
    lakeCenter,
    chevrons,
    milestones,
    props,
  };
}
