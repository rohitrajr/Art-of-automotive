import React, { useEffect, useRef } from 'react';

interface CarSilhouetteMarqueeProps {
  direction?: 'left' | 'right';
  scrollVelocityRef: React.MutableRefObject<number>;
  liteMode?: boolean;
  dark?: boolean;
}

const FLEET_PATTERN: ('aero' | 'power' | 'ai')[] = [
  'aero',
  'power',
  'ai',
  'aero',
  'power',
  'ai',
  'aero',
  'power',
];

/**
 * Thin horizontal divider strip where tiny AOA flat-vector car silhouettes
 * drive across in alternating directions, accelerating subtly with scroll velocity.
 */
export const CarSilhouetteMarquee: React.FC<CarSilhouetteMarqueeProps> = ({
  direction = 'left',
  scrollVelocityRef,
  liteMode = false,
  dark = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || liteMode) return;

    let offset = direction === 'left' ? 0 : -50;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const velBoost = Math.min(3.4, Math.abs(scrollVelocityRef.current) * 0.085);
      const step = (2.4 + velBoost * 3.8) * dt;

      if (direction === 'left') {
        offset -= step;
        if (offset <= -50) offset += 50;
      } else {
        offset += step;
        if (offset >= 0) offset -= 50;
      }

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${offset.toFixed(3)}%, 0, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [direction, scrollVelocityRef, liteMode]);

  if (liteMode) return null;

  const renderTinyCar = (id: 'aero' | 'power' | 'ai', idx: number) => {
    const body = id === 'aero' ? '#F45116' : id === 'power' ? '#111111' : '#F5F1EA';
    const stroke = id === 'ai' ? '#F45116' : dark ? '#F5F1EA' : '#111111';
    const label = id.toUpperCase();

    return (
      <div
        key={`${id}-${idx}`}
        className="inline-flex items-center gap-4 px-6 shrink-0"
      >
        <svg
          width="48"
          height="18"
          viewBox="0 0 64 24"
          fill="none"
          className={direction === 'right' ? '' : '-scale-x-100'}
        >
          <path
            d="M4 16 L10 10 L24 5 L42 5 L55 10 L61 13 L59 17 H6 Z"
            fill={body}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <circle cx="16" cy="17" r="3.2" fill="#111111" stroke="#F45116" strokeWidth="1.2" />
          <circle cx="48" cy="17" r="3.2" fill="#111111" stroke="#F45116" strokeWidth="1.2" />
        </svg>
        <span
          className={`font-mono-tabular text-[10px] font-bold tracking-[0.2em] ${
            dark ? 'text-[#F5F1EA]/45' : 'text-[#5C5852]/70'
          }`}
        >
          {label}
        </span>
      </div>
    );
  };

  return (
    <div
      aria-hidden="true"
      className={`aoa-extra-anim w-full overflow-hidden py-2.5 border-y select-none pointer-events-none ${
        dark
          ? 'border-white/10 bg-[#111111]/90'
          : 'border-[#111111]/8 bg-[#ECE6DC]/45'
      }`}
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        {[...FLEET_PATTERN, ...FLEET_PATTERN].map((car, idx) => renderTinyCar(car, idx))}
      </div>
    </div>
  );
};
