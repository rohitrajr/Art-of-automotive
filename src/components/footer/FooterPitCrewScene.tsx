import React, { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface FooterPitCrewSceneProps {
  visibleRef: React.MutableRefObject<boolean>;
  liteMode: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
}

const SMOKE_PUFFS = [0, 1, 2, 3];

/**
 * Desktop Garage Floor Scene:
 * - Left: Pit-Stop Crew swaps a wheel on a parked AOA car (wheel gun spin -> wheel pop -> new wheel snap -> thumbs-up). Plays once on view, tap to replay.
 * - Right: Parked idle coupe with gentle engine vibration and low-count drifting exhaust smoke puffs.
 */
export const FooterPitCrewScene: React.FC<FooterPitCrewSceneProps> = ({
  visibleRef,
  liteMode,
  isMobile,
  reducedMotion,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wheelGunRef = useRef<SVGGElement | null>(null);
  const oldWheelRef = useRef<SVGGElement | null>(null);
  const newWheelRef = useRef<SVGGElement | null>(null);
  const armRightRef = useRef<SVGLineElement | null>(null);
  const thumbRef = useRef<SVGGElement | null>(null);
  const idleCarRef = useRef<SVGGElement | null>(null);
  const smokeRefs = useRef<(SVGCircleElement | null)[]>([]);
  const pitTlRef = useRef<gsap.core.Timeline | null>(null);

  const runPitStop = useCallback(() => {
    if (reducedMotion || isMobile) return;
    pitTlRef.current?.kill();

    const tl = gsap.timeline();
    gsap.set(oldWheelRef.current, { x: 0, y: 0, opacity: 1, scale: 1 });
    gsap.set(newWheelRef.current, { x: -34, y: -12, opacity: 0, scale: 0.7 });
    gsap.set(thumbRef.current, { opacity: 0, scale: 0.5, y: 4 });
    gsap.set(wheelGunRef.current, { x: 0, rotation: 0 });
    gsap.set(armRightRef.current, { rotation: 0, transformOrigin: '2px 2px' });

    // 1. Lean in & spin wheel gun
    tl.to(wheelGunRef.current, { x: 10, duration: 0.25, ease: 'power2.out' })
      .to(wheelGunRef.current, { rotation: 360, duration: 0.35, repeat: 1, ease: 'none' })
      // 2. Old wheel pops off
      .to(oldWheelRef.current, {
        x: -28,
        y: -14,
        opacity: 0,
        scale: 0.8,
        duration: 0.35,
        ease: 'power2.in',
      })
      // 3. New orange-caliper wheel pops onto hub with overshoot
      .to(newWheelRef.current, {
        x: 0,
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.38,
        ease: 'back.out(2.2)',
      })
      .to(wheelGunRef.current, { x: 0, duration: 0.25, ease: 'power2.inOut' })
      // 4. Mechanic gives crisp thumbs-up
      .to(armRightRef.current, { rotation: -45, duration: 0.28, ease: 'back.out(2)' })
      .to(thumbRef.current, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'back.out(2.4)' }, '<');

    pitTlRef.current = tl;
  }, [reducedMotion, isMobile]);

  useEffect(() => {
    if (isMobile || reducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      // Trigger Pit-Stop Crew once on scroll into view
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top 94%',
        once: true,
        onEnter: () => {
          runPitStop();
        },
      });
    }, containerRef);

    // Lightweight RAF for Exhaust Smoke + Idle Car vibration (only runs while footer visible)
    let rafId = 0;
    const smokePhase = SMOKE_PUFFS.map((i) => i / SMOKE_PUFFS.length);

    const tick = (now: number) => {
      if (visibleRef.current && !liteMode) {
        if (idleCarRef.current) {
          const vibe = Math.sin(now * 0.045) * 0.65;
          idleCarRef.current.style.transform = `translate3d(0, ${vibe.toFixed(2)}px, 0)`;
        }
        smokeRefs.current.forEach((el, idx) => {
          if (!el) return;
          smokePhase[idx] = (smokePhase[idx] + 0.0085) % 1;
          const t = smokePhase[idx];
          const cx = 18 + t * 24 + Math.sin(t * 6 + idx) * 3;
          const cy = 44 - t * 34;
          const r = 3.5 + t * 7.5;
          const op = t < 0.2 ? t / 0.2 : (1 - t) * 0.45;
          el.setAttribute('cx', cx.toFixed(1));
          el.setAttribute('cy', cy.toFixed(1));
          el.setAttribute('r', r.toFixed(1));
          el.setAttribute('opacity', Math.max(0, op).toFixed(2));
        });
      } else {
        smokeRefs.current.forEach((el) => el?.setAttribute('opacity', '0'));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      pitTlRef.current?.kill();
      ctx.revert();
    };
  }, [isMobile, reducedMotion, liteMode, visibleRef, runPitStop]);

  if (isMobile || reducedMotion) return null;

  return (
    <div
      ref={containerRef}
      className="hidden md:flex items-end justify-between gap-6 pt-4 pb-2 border-t border-white/10"
    >
      {/* Left: Pit-Stop Crew Scene (clickable to replay wheel change) */}
      <button
        type="button"
        onClick={runPitStop}
        data-cursor="interactive"
        aria-label="Replay pit crew wheel swap animation"
        className="group flex items-end gap-3 text-left rounded-2xl px-3 py-1.5 hover:bg-white/5 transition-colors cursor-pointer"
      >
        <svg width="210" height="58" viewBox="0 0 210 58" fill="none" aria-hidden="true">
          {/* Garage floor line */}
          <line x1="6" y1="52" x2="204" y2="52" stroke="#F5F1EA" strokeOpacity="0.16" strokeWidth="1.5" />

          {/* Mechanic 1 (Wheel Gun Operator) */}
          <g transform="translate(22, 14)">
            <circle cx="10" cy="6" r="5" fill="#F45116" />
            <rect x="6" y="4" width="8" height="2.5" rx="1" fill="#111111" />
            <rect x="5" y="12" width="10" height="16" rx="3" fill="#2A2825" stroke="#F45116" strokeWidth="1.2" />
            <line x1="8" y1="28" x2="6" y2="38" stroke="#F5F1EA" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="12" y1="28" x2="15" y2="38" stroke="#F5F1EA" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
            {/* Wheel Gun */}
            <g ref={wheelGunRef} transform="translate(16, 16)">
              <rect x="0" y="0" width="12" height="5" rx="1.5" fill="#F5F1EA" />
              <rect x="2" y="5" width="3.5" height="6" rx="1" fill="#F45116" />
            </g>
          </g>

          {/* Parked Pit Car */}
          <g transform="translate(56, 12)">
            <path
              d="M6 30 L18 18 L48 10 H86 L112 20 L124 26 L122 33 H8 Z"
              fill="#1E1D1B"
              stroke="#F5F1EA"
              strokeOpacity="0.35"
              strokeWidth="1.4"
            />
            <path d="M48 13 H78 L92 20 H34 Z" fill="#111111" stroke="#F45116" strokeOpacity="0.65" strokeWidth="1" />
            {/* Rear Fixed Wheel */}
            <g transform="translate(96, 33)">
              <circle cx="0" cy="0" r="8.5" fill="#111111" stroke="#F5F1EA" strokeOpacity="0.6" strokeWidth="2" />
              <circle cx="0" cy="0" r="3" fill="#F45116" />
            </g>
            {/* Front Swapped Wheel */}
            <g transform="translate(28, 33)">
              <g ref={oldWheelRef}>
                <circle cx="0" cy="0" r="8.5" fill="#111111" stroke="#F5F1EA" strokeOpacity="0.45" strokeWidth="2" />
                <circle cx="0" cy="0" r="3" fill="#F5F1EA" fillOpacity="0.4" />
              </g>
              <g ref={newWheelRef} opacity="0">
                <circle cx="0" cy="0" r="8.5" fill="#111111" stroke="#F45116" strokeWidth="2.4" />
                <circle cx="0" cy="0" r="3.2" fill="#F45116" />
              </g>
            </g>
          </g>

          {/* Mechanic 2 (Spotter giving Thumbs-Up) */}
          <g transform="translate(184, 14)">
            <circle cx="8" cy="6" r="5" fill="#F5F1EA" />
            <rect x="4" y="4" width="8" height="2.5" rx="1" fill="#F45116" />
            <rect x="3" y="12" width="10" height="16" rx="3" fill="#2A2825" stroke="#F5F1EA" strokeOpacity="0.5" strokeWidth="1.2" />
            <line
              ref={armRightRef}
              x1="12"
              y1="14"
              x2="20"
              y2="12"
              stroke="#F45116"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <g ref={thumbRef} transform="translate(18, 2)" opacity="0">
              <circle cx="4" cy="4" r="4" fill="#F45116" />
              <path d="M3 5 V2 M3 3.5 H5.5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
            </g>
            <line x1="6" y1="28" x2="5" y2="38" stroke="#F5F1EA" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="10" y1="28" x2="12" y2="38" stroke="#F5F1EA" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </svg>

        <div className="pb-1">
          <span className="block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] text-[#F45116]">
            Pit Crew
          </span>
          <span className="text-[11px] text-[#F5F1EA]/65 group-hover:text-[#F5F1EA] transition-colors whitespace-nowrap">
            Replay Swap
          </span>
        </div>
      </button>

      {/* Right: Idle Parked Car + Soft Exhaust Smoke Puffs */}
      {!liteMode && (
        <div className="flex items-end gap-2 pr-1" aria-hidden="true">
          <svg width="136" height="58" viewBox="0 0 136 58" fill="none">
            {/* Floor line */}
            <line x1="4" y1="52" x2="132" y2="52" stroke="#F5F1EA" strokeOpacity="0.16" strokeWidth="1.5" />
            {/* Exhaust Smoke Puffs (low count) */}
            {SMOKE_PUFFS.map((pIdx) => (
              <circle
                key={pIdx}
                ref={(el) => {
                  smokeRefs.current[pIdx] = el;
                }}
                cx="18"
                cy="44"
                r="4"
                fill="#F5F1EA"
                opacity="0"
              />
            ))}

            {/* Idle Vibrating Parked Coupe */}
            <g ref={idleCarRef}>
              <path
                d="M28 45 L34 33 L56 24 H88 L112 34 L124 40 L122 47 H30 Z"
                fill="#1C1B19"
                stroke="#F5F1EA"
                strokeOpacity="0.35"
                strokeWidth="1.4"
              />
              {/* Orange Tailpipe Tip */}
              <rect x="24" y="42" width="6" height="3" rx="1" fill="#F45116" />
              {/* Warm Taillight */}
              <rect x="29" y="36" width="4" height="3" rx="1" fill="#F45116" />
              <circle cx="48" cy="47" r="6" fill="#111111" stroke="#F45116" strokeWidth="1.8" />
              <circle cx="102" cy="47" r="6" fill="#111111" stroke="#F45116" strokeWidth="1.8" />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
};
