import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface GlobalOverlaysProps {
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  activeSectionNumber: string;
  isDarkTheme: boolean;
  turboActive: boolean;
  blueprintMode: boolean;
  liteMode?: boolean;
}

function getGearForSection(sectionNumStr: string): number {
  const num = parseInt(sectionNumStr, 10) || 1;
  if (num <= 2) return 1;
  if (num <= 4) return 2;
  if (num <= 6) return 3;
  if (num === 7) return 4;
  if (num === 8) return 5;
  return 6;
}

const SPEED_LINE_ANGLES = Array.from({ length: 24 }, (_, idx) => idx * 15);
const TIRE_TRAIL_POOL = Array.from({ length: 8 }, (_, idx) => idx);

/**
 * Global scroll HUD & desktop micro-interactions:
 * 1. Top orange/turbo progress bar
 * 2. Fixed right-edge speedometer (0 - 300 km/h) + Gear indicator (1-6)
 * 3. Fixed bottom-left rolling section counter (01 / 11)
 * 4. Wheel Cursor (when hovering over cards) spinning with mouse speed + fading tire-track trail
 * 5. Respects Lite Mode and prefers-reduced-motion cleanly
 */
export const GlobalOverlays: React.FC<GlobalOverlaysProps> = ({
  scrollProgressRef,
  scrollVelocityRef,
  activeSectionNumber,
  isDarkTheme,
  turboActive,
  blueprintMode,
  liteMode = false,
}) => {
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<SVGLineElement | null>(null);
  const speedTextRef = useRef<HTMLSpanElement | null>(null);
  const gearTextRef = useRef<HTMLSpanElement | null>(null);
  const counterNumRef = useRef<HTMLSpanElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const wheelIconRef = useRef<SVGSVGElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const tireTrailRefs = useRef<(HTMLDivElement | null)[]>([]);
  const turboRef = useRef(turboActive);
  const [cursorMode, setCursorMode] = useState<'default' | 'interactive' | 'wheel'>('default');
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [pointerVisible, setPointerVisible] = useState(false);

  useEffect(() => {
    turboRef.current = turboActive;
  }, [turboActive]);

  const activeGear = turboActive ? 6 : getGearForSection(activeSectionNumber);
  const darkSurface = isDarkTheme || blueprintMode;

  // Number-roll animation when section changes
  useEffect(() => {
    if (!counterNumRef.current || liteMode) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        counterNumRef.current,
        { yPercent: 85, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }
      );
    });
    return () => ctx.revert();
  }, [activeSectionNumber, liteMode]);

  // Crisp gear shift roll animation
  useEffect(() => {
    if (!gearTextRef.current || liteMode) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        gearTextRef.current,
        { yPercent: -80, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }
      );
    });
    return () => ctx.revert();
  }, [activeGear, liteMode]);

  // Smooth RAF loop for progress bar & speedometer needle + km/h readout
  useEffect(() => {
    let rafId = 0;
    let smoothedSpeed = 0;

    const tick = () => {
      const progress = Math.max(0, Math.min(1, scrollProgressRef.current));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const baseKmh = progress * 255;
      const velocitySpike = Math.min(45, Math.abs(scrollVelocityRef.current) * 1.65);
      const targetSpeed = turboRef.current ? 300 : Math.min(300, baseKmh + velocitySpike);
      smoothedSpeed += (targetSpeed - smoothedSpeed) * (turboRef.current ? 0.22 : 0.12);

      if (speedTextRef.current) {
        speedTextRef.current.textContent = `${Math.round(smoothedSpeed).toString().padStart(3, '0')}`;
      }
      if (needleRef.current) {
        const angle = -120 + (smoothedSpeed / 300) * 240;
        needleRef.current.setAttribute('transform', `rotate(${angle.toFixed(1)} 28 28)`);
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [scrollProgressRef, scrollVelocityRef]);

  // Desktop Wheel Cursor + Fading Tire-Track Trail + Soft Orange Spotlight
  useEffect(() => {
    const fineMq = window.matchMedia('(pointer: fine)');
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fineMq.matches || reducedMq.matches || liteMode || window.innerWidth < 768) {
      setIsFinePointer(false);
      return;
    }

    setIsFinePointer(true);

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let prevX = targetX;
    let prevY = targetY;
    let spotX = targetX;
    let spotY = targetY;
    let wheelRot = 0;
    let mouseSpeed = 0;
    let trailIdx = 0;
    let lastTrailDrop = 0;
    let currentOverCard = false;
    let spotRaf = 0;

    const trailLife = new Float32Array(TIRE_TRAIL_POOL.length);

    const handleMove = (e: MouseEvent) => {
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      const dist = Math.hypot(dx, dy);
      mouseSpeed = Math.min(48, mouseSpeed * 0.45 + dist * 0.55);
      prevX = e.clientX;
      prevY = e.clientY;

      targetX = e.clientX;
      targetY = e.clientY;
      setPointerVisible(true);

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      const target = e.target as HTMLElement | null;
      const overCard = Boolean(target?.closest('[data-card="tilt"], article'));
      const overInteractive = Boolean(target?.closest('a, button, [data-cursor="interactive"]'));
      currentOverCard = overCard;

      if (overCard) {
        setCursorMode('wheel');
      } else if (overInteractive) {
        setCursorMode('interactive');
      } else {
        setCursorMode('default');
      }

      // Drop faint tire-track mark when spinning wheel moves quickly across cards
      const now = performance.now();
      if (overCard && dist > 10 && now - lastTrailDrop > 42) {
        lastTrailDrop = now;
        const mark = tireTrailRefs.current[trailIdx];
        if (mark) {
          const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
          mark.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%) rotate(${angleDeg.toFixed(1)}deg)`;
          mark.style.opacity = '0.32';
          trailLife[trailIdx] = 1;
        }
        trailIdx = (trailIdx + 1) % TIRE_TRAIL_POOL.length;
      }
    };

    const handleLeave = () => {
      setPointerVisible(false);
    };

    const animateSpotlightAndWheel = () => {
      spotX += (targetX - spotX) * 0.16;
      spotY += (targetY - spotY) * 0.16;
      if (spotlightRef.current) {
        spotlightRef.current.style.transform = `translate3d(${spotX.toFixed(1)}px, ${spotY.toFixed(
          1
        )}px, 0) translate(-50%, -50%)`;
      }

      // Spin the wheel cursor proportional to live mouse speed
      mouseSpeed *= 0.9;
      if (currentOverCard && wheelIconRef.current) {
        wheelRot = (wheelRot + 2.5 + mouseSpeed * 0.85) % 360;
        wheelIconRef.current.style.transform = `rotate(${wheelRot.toFixed(1)}deg)`;
      }

      // Fade out tire-track trail dashes smoothly
      for (let i = 0; i < TIRE_TRAIL_POOL.length; i++) {
        if (trailLife[i] > 0) {
          trailLife[i] = Math.max(0, trailLife[i] - 0.045);
          const el = tireTrailRefs.current[i];
          if (el) el.style.opacity = (trailLife[i] * 0.34).toFixed(3);
        }
      }

      spotRaf = requestAnimationFrame(animateSpotlightAndWheel);
    };
    spotRaf = requestAnimationFrame(animateSpotlightAndWheel);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      cancelAnimationFrame(spotRaf);
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [liteMode]);

  return (
    <>
      {/* Animated Film-Grain Noise Overlay (Desktop only, disabled under Lite Mode / reduced-motion) */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className="hidden lg:block motion-reduce:hidden fixed -inset-[4%] z-[65] pointer-events-none opacity-[0.045] aoa-grain-layer"
        />
      )}

      {/* Turbo Mode Radial Speed Lines + Chromatic Edge Frame (Desktop only) */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className={`hidden lg:block motion-reduce:hidden fixed inset-0 z-[58] pointer-events-none transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            turboActive ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="absolute inset-0"
            style={{
              boxShadow:
                'inset 14px 0 38px rgba(255, 62, 18, 0.32), inset -14px 0 38px rgba(45, 212, 255, 0.28), inset 0 0 90px rgba(244, 81, 22, 0.22)',
            }}
          />
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="w-full h-full opacity-75">
            {SPEED_LINE_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const innerR = idx % 2 === 0 ? 310 : 355;
              const outerR = 680;
              return (
                <line
                  key={deg}
                  x1={500 + Math.cos(rad) * innerR}
                  y1={500 + Math.sin(rad) * innerR}
                  x2={500 + Math.cos(rad) * outerR}
                  y2={500 + Math.sin(rad) * outerR}
                  stroke={idx % 3 === 0 ? '#FFFFFF' : '#FF8A3D'}
                  strokeWidth={idx % 2 === 0 ? '2.4' : '1.4'}
                  strokeOpacity={idx % 3 === 0 ? '0.8' : '0.65'}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        </div>
      )}

      {/* Desktop Soft Orange Radial Spotlight Glow */}
      {isFinePointer && (
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className={`motion-reduce:hidden fixed top-0 left-0 z-[35] pointer-events-none w-[420px] h-[420px] rounded-full will-change-transform transition-opacity duration-300 ${
            !pointerVisible
              ? 'opacity-0'
              : darkSurface
              ? 'opacity-55 mix-blend-screen'
              : 'opacity-28'
          }`}
          style={{
            background: blueprintMode
              ? 'radial-gradient(circle, rgba(96,165,250,0.28) 0%, rgba(96,165,250,0.08) 42%, rgba(96,165,250,0) 72%)'
              : 'radial-gradient(circle, rgba(244,81,22,0.26) 0%, rgba(244,81,22,0.08) 42%, rgba(244,81,22,0) 72%)',
          }}
        />
      )}

      {/* Faint Tire-Track Trail Pool (Desktop Wheel Cursor over cards) */}
      {isFinePointer &&
        TIRE_TRAIL_POOL.map((idx) => (
          <div
            key={idx}
            ref={(el) => {
              tireTrailRefs.current[idx] = el;
            }}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="motion-reduce:hidden fixed top-0 left-0 z-[88] pointer-events-none w-5 h-2 flex flex-col justify-between"
          >
            <span className="w-full h-[1.5px] bg-[#111111] rounded-full" />
            <span className="w-full h-[1.5px] bg-[#F45116] rounded-full" />
          </div>
        ))}

      {/* Top Thin Orange Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] z-[70] pointer-events-none bg-transparent"
      >
        <div
          ref={progressBarRef}
          className={`w-full h-full origin-left transition-colors duration-200 ${
            turboActive ? 'bg-white shadow-[0_0_12px_#F45116]' : 'bg-[#F45116]'
          }`}
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Subtle Bottom-Center Turbo Hint (Desktop only) */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className={`hidden lg:flex motion-reduce:hidden fixed bottom-7 left-1/2 -translate-x-1/2 z-40 items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md text-[11px] font-mono-tabular transition-all duration-300 pointer-events-none select-none ${
            turboActive
              ? 'bg-[#F45116] border-[#FFF3E0] text-white shadow-[0_0_24px_rgba(244,81,22,0.75)] scale-105'
              : darkSurface
              ? 'bg-[#1a1a1a]/75 border-white/15 text-[#F5F1EA]/75'
              : 'bg-white/75 border-[#111111]/12 text-[#5C5852]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              turboActive ? 'bg-white animate-ping' : 'bg-[#F45116]'
            }`}
          />
          <span>{turboActive ? 'Nitro Boost Active' : 'Hold Space for Turbo'}</span>
        </div>
      )}

      {/* Fixed Right-Edge Speedometer Gauge + Gear Indicator */}
      <aside
        aria-hidden="true"
        className={`hidden md:flex fixed right-4 xl:right-6 bottom-8 z-40 flex-col items-center gap-1.5 px-3 py-3 rounded-2xl border backdrop-blur-md transition-all duration-300 select-none pointer-events-none ${
          turboActive
            ? 'bg-[#F45116]/95 border-[#FFF3E0] text-white shadow-[0_0_30px_rgba(244,81,22,0.65)] scale-105'
            : blueprintMode
            ? 'bg-[#071A38]/88 border-white/25 text-[#E8F1FF]'
            : isDarkTheme
            ? 'bg-[#1a1a1a]/85 border-[#F5F1EA]/15 text-[#F5F1EA]'
            : 'bg-white/80 border-[#111111]/12 text-[#111111]'
        }`}
      >
        <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
          <circle
            cx="28"
            cy="28"
            r="22"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="2.5"
            strokeDasharray="92 46"
            strokeDashoffset="-23"
            transform="rotate(150 28 28)"
          />
          <circle
            cx="28"
            cy="28"
            r="22"
            stroke={turboActive ? '#FFFFFF' : '#F45116'}
            strokeWidth="2.5"
            strokeDasharray="38 110"
            transform="rotate(42 28 28)"
          />
          <line
            ref={needleRef}
            x1="28"
            y1="28"
            x2="28"
            y2="10"
            stroke={turboActive ? '#FFFFFF' : '#F45116'}
            strokeWidth="2.2"
            strokeLinecap="round"
            transform="rotate(-120 28 28)"
          />
          <circle cx="28" cy="28" r="3" fill="currentColor" />
        </svg>

        <div className="text-center leading-none">
          <span ref={speedTextRef} className="font-mono-tabular text-xs font-bold block">
            000
          </span>
          <span className="text-[9px] uppercase tracking-[0.16em] opacity-60">km/h</span>
        </div>

        {/* Gear Indicator (1-6) */}
        <div
          className={`mt-1 w-full pt-1.5 border-t flex items-center justify-center gap-1.5 ${
            turboActive
              ? 'border-white/25'
              : darkSurface
              ? 'border-[#F5F1EA]/12'
              : 'border-[#111111]/10'
          }`}
        >
          <span className="text-[9px] uppercase tracking-[0.14em] opacity-60">Gear</span>
          <span className="overflow-hidden inline-flex h-4 items-center">
            <span
              ref={gearTextRef}
              className={`font-mono-tabular text-xs font-bold inline-block ${
                turboActive ? 'text-white' : 'text-[#F45116]'
              }`}
            >
              {activeGear}
            </span>
          </span>
        </div>
      </aside>

      {/* Fixed Bottom-Left Section Counter (01 / 11) */}
      <div
        aria-hidden="true"
        className={`hidden lg:flex fixed left-8 bottom-8 z-40 items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-md text-xs font-mono-tabular transition-colors duration-300 select-none pointer-events-none ${
          blueprintMode
            ? 'bg-[#071A38]/88 border-white/25 text-[#E8F1FF]'
            : isDarkTheme
            ? 'bg-[#1a1a1a]/85 border-[#F5F1EA]/15 text-[#F5F1EA]'
            : 'bg-white/80 border-[#111111]/12 text-[#111111]'
        }`}
      >
        <span className="overflow-hidden inline-block h-4 leading-4">
          <span ref={counterNumRef} className="inline-block font-bold text-[#F45116]">
            {activeSectionNumber}
          </span>
        </span>
        <span className="opacity-40">/</span>
        <span className="opacity-70">11</span>
      </div>

      {/* Desktop Custom Cursor: Spinning Wheel over cards, ring over links */}
      {isFinePointer && (
        <div
          ref={cursorRef}
          aria-hidden="true"
          className={`motion-reduce:hidden fixed top-0 left-0 z-[90] pointer-events-none -translate-x-1/2 -translate-y-1/2 will-change-transform transition-opacity duration-150 ${
            pointerVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {cursorMode === 'wheel' ? (
            <svg
              ref={wheelIconRef}
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
              className="drop-shadow-sm"
            >
              <circle cx="18" cy="18" r="15" fill="#111111" fillOpacity="0.86" stroke="#F45116" strokeWidth="2.5" />
              <circle cx="18" cy="18" r="8" stroke="#F5F1EA" strokeWidth="1.4" />
              <line x1="18" y1="5" x2="18" y2="31" stroke="#F5F1EA" strokeWidth="1.4" />
              <line x1="5" y1="18" x2="31" y2="18" stroke="#F5F1EA" strokeWidth="1.4" />
              <circle cx="18" cy="18" r="3" fill="#F45116" />
            </svg>
          ) : (
            <div
              className={`rounded-full transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                cursorMode === 'interactive'
                  ? 'w-10 h-10 bg-[#F45116]/18 border-2 border-[#F45116] scale-110'
                  : 'w-5 h-5 border-2 border-[#F45116]/85 bg-[#F45116]/10'
              }`}
            />
          )}
        </div>
      )}
    </>
  );
};
