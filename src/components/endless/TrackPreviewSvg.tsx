import React from 'react';
import type { CarId } from '../race/raceData';
import {
  ENDLESS_CARS,
  resolveCarColors,
  type CarLiveryId,
  type EndlessTrackId,
} from './endlessTypes';

/**
 * Crisp top-down flat vector illustration for each car in SELECT & GARAGE screens.
 */
export const EndlessCarCardSvg: React.FC<{ carId: CarId; liveryId?: CarLiveryId }> = ({
  carId,
  liveryId = 'factory',
}) => {
  const carSpec = ENDLESS_CARS.find((c) => c.id === carId) || ENDLESS_CARS[0];
  const palette = resolveCarColors(carSpec, liveryId);

  if (carId === 'aero') {
    return (
      <svg viewBox="0 0 120 64" className="w-24 sm:w-28 h-12 sm:h-14 shrink-0" fill="none" aria-hidden="true">
        <rect x="14" y="14" width="92" height="36" rx="14" fill={palette.body} stroke={palette.trim} strokeWidth="2" />
        <rect x="24" y="8" width="22" height="7" rx="3" fill="#111111" />
        <rect x="74" y="8" width="22" height="7" rx="3" fill="#111111" />
        <rect x="24" y="49" width="22" height="7" rx="3" fill="#111111" />
        <rect x="74" y="49" width="22" height="7" rx="3" fill="#111111" />
        <line x1="18" y1="32" x2="102" y2="32" stroke={palette.stripe} strokeWidth="4" />
        <path d="M44 20 H76 L84 32 L76 44 H44 Z" fill="#181716" stroke="#F5F1EA" strokeOpacity="0.45" />
        <rect x="98" y="20" width="5" height="7" rx="2" fill="#FFF4D2" />
        <rect x="98" y="37" width="5" height="7" rx="2" fill="#FFF4D2" />
      </svg>
    );
  }

  if (carId === 'power') {
    return (
      <svg viewBox="0 0 120 64" className="w-24 sm:w-28 h-12 sm:h-14 shrink-0" fill="none" aria-hidden="true">
        <rect x="12" y="13" width="96" height="38" rx="11" fill={palette.body} stroke={palette.trim} strokeWidth="2" />
        <rect x="22" y="7" width="24" height="7" rx="2.5" fill="#272422" />
        <rect x="72" y="7" width="24" height="7" rx="2.5" fill="#272422" />
        <rect x="22" y="50" width="24" height="7" rx="2.5" fill="#272422" />
        <rect x="72" y="50" width="24" height="7" rx="2.5" fill="#272422" />
        <rect x="66" y="23" width="24" height="18" rx="4" fill="#2C2926" stroke={palette.stripe} strokeWidth="1.4" />
        <rect x="34" y="20" width="30" height="24" rx="5" fill="#1F1E1C" stroke="#F5F1EA" strokeOpacity="0.35" />
        <line x1="14" y1="32" x2="105" y2="32" stroke={palette.stripe} strokeWidth="3.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 64" className="w-24 sm:w-28 h-12 sm:h-14 shrink-0" fill="none" aria-hidden="true">
      <rect x="14" y="14" width="92" height="36" rx="13" fill={palette.body} stroke={palette.trim} strokeWidth="2" />
      <rect x="24" y="8" width="22" height="7" rx="3" fill="#111111" />
      <rect x="74" y="8" width="22" height="7" rx="3" fill="#111111" />
      <rect x="24" y="49" width="22" height="7" rx="3" fill="#111111" />
      <rect x="74" y="49" width="22" height="7" rx="3" fill="#111111" />
      <line x1="20" y1="25" x2="98" y2="25" stroke={palette.stripe} strokeWidth="2.5" />
      <line x1="20" y1="39" x2="98" y2="39" stroke={palette.stripe} strokeWidth="2.5" />
      <path d="M40 21 H75 L82 32 L75 43 H40 Z" fill="#111111" />
      <circle cx="60" cy="32" r="4" fill="#F45116" />
    </svg>
  );
};

/**
 * Small thematic preview illustration for each of the 5 tracks in SELECT.
 */
export const EndlessTrackPreviewSvg: React.FC<{ trackId: EndlessTrackId }> = ({ trackId }) => {
  if (trackId === 'speedway') {
    return (
      <svg viewBox="0 0 88 52" className="w-full h-12 rounded-xl" aria-hidden="true">
        <defs>
          <linearGradient id="pv-sp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2B160D" />
            <stop offset="100%" stopColor="#F45116" />
          </linearGradient>
        </defs>
        <rect width="88" height="52" rx="10" fill="url(#pv-sp)" />
        <polygon points="32,20 56,20 74,52 14,52" fill="#1E1D1B" />
        <line x1="44" y1="22" x2="44" y2="52" stroke="#F5F1EA" strokeDasharray="4 4" strokeWidth="1.5" />
      </svg>
    );
  }
  if (trackId === 'canyon') {
    return (
      <svg viewBox="0 0 88 52" className="w-full h-12 rounded-xl" aria-hidden="true">
        <rect width="88" height="52" rx="10" fill="#6D4C3D" />
        <path d="M44 52 C26 38, 62 24, 42 4" stroke="#24211E" strokeWidth="24" fill="none" />
        <path d="M44 52 C26 38, 62 24, 42 4" stroke="#E5A973" strokeDasharray="4 4" strokeWidth="1.5" fill="none" />
      </svg>
    );
  }
  if (trackId === 'city') {
    return (
      <svg viewBox="0 0 88 52" className="w-full h-12 rounded-xl" aria-hidden="true">
        <rect width="88" height="52" rx="10" fill="#0B0F1A" />
        <rect x="8" y="8" width="12" height="22" fill="#1B2236" />
        <rect x="68" y="6" width="12" height="24" fill="#1B2236" />
        <line x1="14" y1="12" x2="14" y2="24" stroke="#F45116" strokeWidth="2" />
        <line x1="74" y1="10" x2="74" y2="22" stroke="#38BDF8" strokeWidth="2" />
        <polygon points="30,18 58,18 72,52 16,52" fill="#141720" />
        <line x1="44" y1="18" x2="44" y2="52" stroke="#F45116" strokeWidth="1.6" strokeDasharray="4 4" />
      </svg>
    );
  }
  if (trackId === 'desert') {
    return (
      <svg viewBox="0 0 88 52" className="w-full h-12 rounded-xl" aria-hidden="true">
        <rect width="88" height="52" rx="10" fill="#E3B271" />
        <polygon points="30,16 58,16 70,52 18,52" fill="#2C2721" />
        <ellipse cx="48" cy="36" rx="12" ry="5" fill="#D6B68B" />
        <rect x="11" y="20" width="4" height="16" rx="2" fill="#2F5E41" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 88 52" className="w-full h-12 rounded-xl" aria-hidden="true">
      <rect width="88" height="52" rx="10" fill="#1E293B" />
      <polygon points="30,18 58,18 72,52 16,52" fill="#111827" />
      <path d="M52 4 L45 14 L51 14 L43 24" stroke="#F5F1EA" strokeWidth="2" fill="none" />
      <line x1="20" y1="12" x2="16" y2="22" stroke="#93C5FD" strokeWidth="1.4" />
      <line x1="68" y1="16" x2="64" y2="26" stroke="#93C5FD" strokeWidth="1.4" />
    </svg>
  );
};

/**
 * Generates and downloads a styled AOA Endless PNG score card on Share Score click.
 */
export function downloadScoreCardImage(opts: {
  carName: string;
  driverName: string;
  trackName: string;
  modeLabel?: string;
  score: number;
  distanceM: number;
  maxCombo: number;
  isNewBest: boolean;
}) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F5F1EA';
    ctx.fillRect(0, 0, 960, 540);

    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.roundRect(36, 36, 888, 468, 36);
    ctx.fill();

    ctx.fillStyle = '#F45116';
    ctx.fillRect(36, 36, 16, 468);

    ctx.fillStyle = '#F45116';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(
      `AOA ENDLESS${opts.modeLabel ? ` · ${opts.modeLabel.toUpperCase()}` : ''} · SCORECARD`,
      88,
      98
    );

    ctx.fillStyle = '#F5F1EA';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(`${opts.score.toLocaleString()} PTS`, 88, 185);

    if (opts.isNewBest) {
      ctx.fillStyle = '#F45116';
      ctx.beginPath();
      ctx.roundRect(88, 206, 175, 34, 17);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('NEW TRACK RECORD', 106, 229);
    }

    ctx.fillStyle = 'rgba(245,241,234,0.72)';
    ctx.font = '24px sans-serif';
    ctx.fillText(`${opts.carName} (${opts.driverName})  ·  ${opts.trackName}`, 88, 300);

    const stats = [
      { label: 'DISTANCE', val: `${Math.round(opts.distanceM)} m` },
      { label: 'MAX COMBO', val: `x${opts.maxCombo}` },
      { label: 'VERIFIED BY', val: 'THE ART OF AUTOMOTIVE' },
    ];
    stats.forEach((st, i) => {
      const bx = 88 + i * 265;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(bx, 350, 240, 108, 20);
      ctx.fill();
      ctx.fillStyle = '#F45116';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(st.label, bx + 22, 386);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(st.val, bx + 22, 428);
    });

    const link = document.createElement('a');
    link.download = `aoa-endless-${opts.trackName.toLowerCase().replace(/\s+/g, '-')}-${opts.score}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch {
    // Graceful fallback if canvas export blocked
  }
}

