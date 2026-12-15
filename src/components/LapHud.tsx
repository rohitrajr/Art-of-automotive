import React from 'react';
import { Download, Flag, RotateCcw, X } from 'lucide-react';

interface LapHudProps {
  lapStarted: boolean;
  lapFinished: boolean;
  lapTimeMs: number;
  gForce: number;
  peakG: number;
  topSpeedKmh: number;
  scrollProgress: number;
  isDarkTheme: boolean;
  blueprintMode: boolean;
  turboActive: boolean;
  showFinishBanner: boolean;
  onDismissFinish: () => void;
  onResetLap: () => void;
}

export function formatLapTime(ms: number): string {
  const safe = Math.max(0, ms);
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const hundredths = Math.floor((safe % 1000) / 10);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${hundredths
    .toString()
    .padStart(2, '0')}`;
}

/**
 * Generates and downloads a styled 1200x630 PNG telemetry lap card via offscreen Canvas 2D.
 */
function exportLapCardPng(lapTimeMs: number, peakG: number, topSpeedKmh: number, blueprintMode: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background fill
  ctx.fillStyle = blueprintMode ? '#071A38' : '#111111';
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle architectural / telemetry grid
  ctx.strokeStyle = blueprintMode ? 'rgba(147,197,253,0.14)' : 'rgba(245,241,234,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1200; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 630);
    ctx.stroke();
  }
  for (let y = 0; y <= 630; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  // Soft orange glow
  const glow = ctx.createRadialGradient(920, 220, 20, 920, 220, 380);
  glow.addColorStop(0, 'rgba(244, 81, 22, 0.38)');
  glow.addColorStop(1, 'rgba(244, 81, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 630);

  // Checkered strip at top edge
  const sq = 18;
  for (let i = 0; i < Math.ceil(1200 / sq); i++) {
    ctx.fillStyle = i % 2 === 0 ? '#F5F1EA' : '#F45116';
    ctx.fillRect(i * sq, 0, sq, 10);
  }

  // Outer editorial frame
  ctx.strokeStyle = 'rgba(245,241,234,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 1128, 558);

  // Brand Eyebrow
  ctx.fillStyle = '#F45116';
  ctx.fillRect(72, 86, 40, 3);
  ctx.fillStyle = '#F5F1EA';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('THE ART OF AUTOMOTIVE · TELEMETRY PASS', 126, 93);

  // Giant Lap Time Hero Readout
  ctx.fillStyle = 'rgba(245,241,234,0.6)';
  ctx.font = '600 18px "Inter", sans-serif';
  ctx.fillText('OFFICIAL CIRCUIT SCROLL TIME', 72, 168);

  ctx.fillStyle = '#F5F1EA';
  ctx.font = '800 116px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(formatLapTime(lapTimeMs), 70, 294);

  // Metric Pillars
  const drawStat = (label: string, value: string, x: number) => {
    ctx.fillStyle = 'rgba(245,241,234,0.58)';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(label, x, 396);
    ctx.fillStyle = '#F45116';
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.fillText(value, x, 452);
  };

  drawStat('PEAK G-FORCE', `${peakG.toFixed(2)} G`, 72);
  drawStat('TOP SPEED', `${Math.round(topSpeedKmh)} KM/H`, 400);
  drawStat('CONFIGURATION', blueprintMode ? 'BLUEPRINT X-RAY' : 'AOA-01 STUDIO', 728);

  // Decorative sleek car wireframe contour on bottom right
  ctx.strokeStyle = '#F45116';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(760, 520);
  ctx.quadraticCurveTo(855, 458, 975, 466);
  ctx.quadraticCurveTo(1065, 476, 1118, 514);
  ctx.stroke();

  // Footer Signature
  ctx.fillStyle = 'rgba(245,241,234,0.48)';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(
    `AOA CIRCUIT RECORD · ${new Date().toLocaleDateString()}`,
    72,
    556
  );

  const link = document.createElement('a');
  link.download = 'aoa-lap-card.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

const MINIMAP_NODES = [0, 0.14, 0.28, 0.44, 0.58, 0.72, 0.86, 1];

/**
 * Minimal Fixed Telemetry Lap HUD (Timer + G-Force Reticle + Page Mini-Map)
 * and Checkered-Flag Footer Finish Card with PNG export.
 */
export const LapHud: React.FC<LapHudProps> = ({
  lapStarted,
  lapFinished,
  lapTimeMs,
  gForce,
  peakG,
  topSpeedKmh,
  scrollProgress,
  isDarkTheme,
  blueprintMode,
  turboActive,
  showFinishBanner,
  onDismissFinish,
  onResetLap,
}) => {
  const dark = isDarkTheme || blueprintMode;
  const gAngleOffset = Math.max(-1, Math.min(1, gForce / 2.2));

  return (
    <>
      {/* Minimal Fixed Telemetry HUD (Top-Right below navbar) */}
      <aside
        aria-label="Lap Telemetry HUD"
        className={`fixed top-20 md:top-24 right-4 sm:right-6 z-40 rounded-2xl border backdrop-blur-md px-3.5 py-2.5 flex items-center gap-3.5 transition-colors duration-300 select-none ${
          turboActive
            ? 'bg-[#F45116]/92 border-[#FFF3E0] text-white'
            : blueprintMode
            ? 'bg-[#071A38]/88 border-white/25 text-[#E8F1FF]'
            : dark
            ? 'bg-[#1a1a1a]/85 border-[#F5F1EA]/15 text-[#F5F1EA]'
            : 'bg-white/82 border-[#111111]/12 text-[#111111]'
        }`}
      >
        {/* (a) Lap Timer */}
        <div className="leading-tight">
          <span className="block text-[9px] font-mono-tabular uppercase tracking-[0.16em] opacity-60">
            {lapFinished ? 'Finish' : lapStarted ? 'Lap Live' : 'Ready'}
          </span>
          <span className="font-mono-tabular text-xs sm:text-sm font-bold tracking-tight">
            {formatLapTime(lapTimeMs)}
          </span>
        </div>

        {/* Divider */}
        <div className="w-[1px] h-7 bg-current opacity-15 hidden sm:block" aria-hidden="true" />

        {/* (b) G-Force Meter */}
        <div className="hidden sm:flex items-center gap-2">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
            <circle cx="13" cy="13" r="11" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" fill="none" />
            <line x1="13" y1="2" x2="13" y2="24" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
            <line x1="2" y1="13" x2="24" y2="13" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
            <circle
              cx="13"
              cy={13 - gAngleOffset * 8.5}
              r="3.2"
              fill={turboActive ? '#FFFFFF' : '#F45116'}
            />
          </svg>
          <div className="leading-tight">
            <span className="block text-[9px] font-mono-tabular uppercase tracking-[0.14em] opacity-60">
              G-Force
            </span>
            <span className="font-mono-tabular text-xs font-bold">
              {Math.abs(gForce).toFixed(2)}G
            </span>
          </div>
        </div>

        {/* Divider */}
        <div className="w-[1px] h-7 bg-current opacity-15 hidden md:block" aria-hidden="true" />

        {/* (c) Compact Circuit Mini-Map */}
        <div className="hidden md:flex flex-col items-start gap-1" aria-hidden="true">
          <span className="text-[9px] font-mono-tabular uppercase tracking-[0.14em] opacity-60">
            Track
          </span>
          <div className="relative w-20 h-2 flex items-center">
            <div className="w-full h-[2px] rounded-full bg-current opacity-20" />
            {MINIMAP_NODES.map((node, i) => (
              <span
                key={i}
                style={{ left: `${node * 100}%` }}
                className="absolute -translate-x-1/2 w-1 h-1 rounded-full bg-current opacity-35"
              />
            ))}
            <span
              style={{ left: `${Math.max(0, Math.min(1, scrollProgress)) * 100}%` }}
              className={`absolute -translate-x-1/2 w-2.5 h-2.5 rounded-full shadow-xs ${
                turboActive ? 'bg-white' : 'bg-[#F45116]'
              }`}
            />
          </div>
        </div>
      </aside>

      {/* Checkered-Flag Footer Finish Card Overlay */}
      {showFinishBanner && (
        <div
          role="dialog"
          aria-label="Circuit Lap Complete"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[75] w-[calc(100%-2rem)] max-w-md rounded-[28px] bg-[#111111] text-[#F5F1EA] border border-[#F45116]/50 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          {/* Checkered Flag Header Ribbon */}
          <div
            aria-hidden="true"
            className="h-3 w-full"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #F5F1EA 25%, transparent 25%), linear-gradient(-45deg, #F5F1EA 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #F5F1EA 75%), linear-gradient(-45deg, transparent 75%, #F5F1EA 75%)',
              backgroundSize: '12px 12px',
              backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
              backgroundColor: '#111111',
            }}
          />

          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#F45116]/20 text-[#F45116] flex items-center justify-center">
                  <Flag className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#F45116] block">
                    Checkered Flag
                  </span>
                  <h3 className="font-display text-lg font-extrabold tracking-tight text-white">
                    Circuit Lap Complete
                  </h3>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close lap summary"
                onClick={onDismissFinish}
                className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl bg-white/5 border border-white/10 p-3.5 text-center">
              <div>
                <span className="block text-[10px] font-mono-tabular text-white/60">LAP TIME</span>
                <span className="font-mono-tabular text-sm sm:text-base font-bold text-[#F45116]">
                  {formatLapTime(lapTimeMs)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-mono-tabular text-white/60">PEAK G</span>
                <span className="font-mono-tabular text-sm sm:text-base font-bold text-white">
                  {peakG.toFixed(2)} G
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-mono-tabular text-white/60">TOP SPEED</span>
                <span className="font-mono-tabular text-sm sm:text-base font-bold text-white">
                  {Math.round(topSpeedKmh)} km/h
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => exportLapCardPng(lapTimeMs, peakG, topSpeedKmh, blueprintMode)}
                data-cursor="interactive"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download my lap card</span>
              </button>

              <button
                type="button"
                onClick={onResetLap}
                title="Reset Lap"
                aria-label="Reset lap timer"
                data-cursor="interactive"
                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:border-[#F45116] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
