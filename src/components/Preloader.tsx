import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface PreloaderProps {
  onComplete: () => void;
}

/**
 * Dashboard Engine Start-Up Intro:
 * 1. RPM needle sweeps from 0 to redline (9,000 RPM)
 * 2. Twin headlamp beams flicker on
 * 3. AOA monogram illuminates
 * 4. Curtain lifts to reveal the hero heading
 */
export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<SVGGElement | null>(null);
  const rpmValueRef = useRef<HTMLSpanElement | null>(null);
  const arcFillRef = useRef<SVGPathElement | null>(null);
  const headlightsRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const [done, setDone] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let finished = false;
    const finishPreloader = () => {
      if (finished) return;
      finished = true;
      setDone(true);
      onCompleteRef.current();
    };

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      finishPreloader();
      return;
    }

    const safetyTimer = window.setTimeout(finishPreloader, 2600);

    const ctx = gsap.context(() => {
      const rpmProxy = { val: 0 };

      const tl = gsap.timeline({
        onComplete: finishPreloader,
      });

      // Step 1: RPM gauge needle sweeps from idle to 9,000 redline + dips slightly
      tl.fromTo(
        needleRef.current,
        { rotation: -120, transformOrigin: '100px 100px' },
        {
          rotation: 112,
          duration: 0.72,
          ease: 'power3.inOut',
          onUpdate: () => {
            if (rpmValueRef.current) {
              rpmValueRef.current.textContent = Math.round(rpmProxy.val)
                .toString()
                .padStart(4, '0');
            }
          },
        },
        0
      )
        .to(
          rpmProxy,
          {
            val: 8800,
            duration: 0.72,
            ease: 'power3.inOut',
            onUpdate: () => {
              if (rpmValueRef.current) {
                rpmValueRef.current.textContent = Math.round(rpmProxy.val)
                  .toString()
                  .padStart(4, '0');
              }
            },
          },
          0
        )
        .fromTo(
          arcFillRef.current,
          { strokeDashoffset: 340 },
          { strokeDashoffset: 48, duration: 0.72, ease: 'power3.inOut' },
          0
        );

      // Step 2: Headlights flicker twice before locking bright
      tl.fromTo(
        headlightsRef.current,
        { opacity: 0, scale: 0.92 },
        { opacity: 1, scale: 1, duration: 0.08, ease: 'none' },
        0.52
      )
        .to(headlightsRef.current, { opacity: 0.15, duration: 0.06, ease: 'none' })
        .to(headlightsRef.current, { opacity: 0.95, duration: 0.07, ease: 'none' })
        .to(headlightsRef.current, { opacity: 0.3, duration: 0.05, ease: 'none' })
        .to(headlightsRef.current, { opacity: 1, scale: 1.04, duration: 0.16, ease: 'power2.out' });

      // Step 3: AOA logo appears cleanly
      tl.fromTo(
        logoRef.current,
        { y: 14, opacity: 0, filter: 'blur(6px)' },
        { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.36, ease: 'power3.out' },
        '-=0.1'
      );

      // Step 4: Curtain wipes upward to reveal hero heading
      tl.to(containerRef.current, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.62,
        ease: 'power4.inOut',
        delay: 0.18,
      });
    }, containerRef);

    return () => {
      window.clearTimeout(safetyTimer);
      ctx.revert();
    };
  }, []);

  if (done) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#111111] text-[#F5F1EA] px-6 select-none overflow-hidden"
    >
      {/* Twin Headlight Ignition Flicker Backdrop */}
      <div
        ref={headlightsRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0"
      >
        <div className="relative w-full max-w-2xl flex items-center justify-between px-8 sm:px-16">
          <div className="flex flex-col items-start">
            <div className="w-24 sm:w-36 h-1.5 rounded-full bg-[#F5F1EA] shadow-[0_0_45px_12px_rgba(244,81,22,0.55)]" />
            <div
              className="w-36 sm:w-52 h-24 -mt-12 blur-2xl opacity-50"
              style={{
                background: 'radial-gradient(circle, rgba(244,81,22,0.75) 0%, transparent 72%)',
              }}
            />
          </div>
          <div className="flex flex-col items-end">
            <div className="w-24 sm:w-36 h-1.5 rounded-full bg-[#F5F1EA] shadow-[0_0_45px_12px_rgba(244,81,22,0.55)]" />
            <div
              className="w-36 sm:w-52 h-24 -mt-12 blur-2xl opacity-50"
              style={{
                background: 'radial-gradient(circle, rgba(244,81,22,0.75) 0%, transparent 72%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Center Dashboard RPM Gauge */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            {/* Background track arc */}
            <path
              d="M 38 152 A 80 80 0 1 1 162 152"
              fill="none"
              stroke="rgba(245,241,234,0.14)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Redline zone indicator */}
            <path
              d="M 164 62 A 80 80 0 0 1 162 152"
              fill="none"
              stroke="rgba(244,81,22,0.35)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Sweeping RPM active orange arc */}
            <path
              ref={arcFillRef}
              d="M 38 152 A 80 80 0 1 1 162 152"
              fill="none"
              stroke="#F45116"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="340"
              strokeDashoffset="340"
            />
            {/* Tick marks */}
            {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((deg, idx) => (
              <line
                key={deg}
                x1="100"
                y1="28"
                x2="100"
                y2="36"
                stroke={idx >= 7 ? '#F45116' : 'rgba(245,241,234,0.45)'}
                strokeWidth={idx >= 7 ? '2.5' : '1.5'}
                transform={`rotate(${deg} 100 100)`}
              />
            ))}
            {/* Sweeping Needle */}
            <g ref={needleRef}>
              <line
                x1="100"
                y1="106"
                x2="100"
                y2="34"
                stroke="#F45116"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="100" cy="100" r="7" fill="#F5F1EA" />
            </g>
          </svg>

          <div className="absolute bottom-5 flex flex-col items-center leading-none">
            <span
              ref={rpmValueRef}
              className="font-mono-tabular text-sm font-bold tracking-wider text-[#F5F1EA]"
            >
              0000
            </span>
            <span className="mt-1 text-[9px] uppercase tracking-[0.2em] text-[#F45116]">
              RPM
            </span>
          </div>
        </div>

        {/* AOA Monogram Reveal */}
        <div ref={logoRef} className="mt-3 flex flex-col items-center gap-2 opacity-0">
          <div className="flex items-center gap-3">
            <svg width="34" height="22" viewBox="0 0 42 28" fill="none">
              <path d="M2 26L11 2H17L24 26H18.5L14 10L8.5 26H2Z" fill="#F5F1EA" />
              <path d="M20 26L28 2H34L41 26H35.5L31 10L25.5 26H20Z" fill="#F45116" />
            </svg>
            <span className="font-display text-xl font-extrabold tracking-[-0.04em]">
              AOA
            </span>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#F5F1EA]/60">
            Ignition Sequence
          </span>
        </div>
      </div>
    </div>
  );
};
