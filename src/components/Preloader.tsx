import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AOA_IMAGES } from '../config/images';
import { AssemblyCarSvg, type AssemblyCarPartRefs } from './ui/AssemblyCarSvg';
import type { CarId } from './race/raceData';

interface PreloaderProps {
  onComplete: () => void;
}

const SESSION_KEY = 'aoa_assembly_intro_seen_v1';

function readSeenIntro(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeenIntro(): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
  }
}

function getPreloadUrls(): string[] {
  return [
    AOA_IMAGES.heroCar.src,
    AOA_IMAGES.collection.supercar.src,
    AOA_IMAGES.collection.grandTourer.src,
    AOA_IMAGES.collection.electricIcon.src,
    AOA_IMAGES.cinematic.src,
    ...AOA_IMAGES.aboutGallery.map((g) => g.src),
  ];
}

/**
 * PART 1: OPENING ASSEMBLY INTRO
 * Replaces the previous preloader with a 5-stage 6.5s vehicle assembly timeline
 * (Blueprint -> Arrival -> Exploded Open -> Staggered Join -> Merge & Curtain Split),
 * real asset load tracking, Skip Intro button, sessionStorage repeat-visit 1s mode,
 * scroll locking during playback, mobile 1-car optimization, and reduced-motion fade.
 */
export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const blueprintWrapRef = useRef<HTMLDivElement | null>(null);
  const blueprintPathRef = useRef<SVGPathElement | null>(null);
  const measureGroupRef = useRef<SVGGElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const stageCaptionRef = useRef<HTMLSpanElement | null>(null);
  const carsStageRef = useRef<HTMLDivElement | null>(null);
  const trailsRef = useRef<SVGSVGElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const finishedRef = useRef(false);

  const [done, setDone] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [repeatVisit] = useState<boolean>(() =>
    typeof window !== 'undefined' ? readSeenIntro() : false
  );

  const carPartRefs = useRef<Record<CarId, AssemblyCarPartRefs>>({
    aero: {},
    power: {},
    ai: {},
  });

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  // Lock body scroll while preloader overlay is visible
  useEffect(() => {
    if (done) {
      document.body.style.overflow = '';
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [done]);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    markSeenIntro();
    document.body.style.overflow = '';
    setDone(true);
    onCompleteRef.current();
  }, []);

  const handleSkip = useCallback(() => {
    if (finishedRef.current) return;
    tlRef.current?.kill();
    if (containerRef.current) {
      gsap.to(containerRef.current, {
        clipPath: 'inset(0% 50% 0% 50%)',
        opacity: 0,
        duration: 0.36,
        ease: 'power3.inOut',
        onComplete: finishIntro,
      });
    } else {
      finishIntro();
    }
  }, [finishIntro]);

  // Real asset loading progress tracker (images + fonts)
  const realProgressRef = useRef(0);
  useEffect(() => {
    const urls = getPreloadUrls();
    const total = urls.length + 1; // +1 for document.fonts
    let loaded = 0;

    const bump = () => {
      loaded += 1;
      realProgressRef.current = Math.min(100, Math.round((loaded / total) * 100));
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(bump).catch(bump);
    } else {
      bump();
    }

    urls.forEach((src) => {
      const img = new Image();
      img.onload = bump;
      img.onerror = bump;
      img.src = src;
    });
  }, []);

  // Main GSAP assembly intro timeline
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      if (containerRef.current) {
        gsap.to(containerRef.current, {
          opacity: 0,
          duration: 0.35,
          ease: 'power2.out',
          onComplete: finishIntro,
        });
      } else {
        finishIntro();
      }
      return;
    }

    // Repeat visit: streamlined 1-second assembly & split reveal
    if (repeatVisit) {
      const safety = window.setTimeout(finishIntro, 1500);
      const ctx = gsap.context(() => {
        const activeCars: CarId[] = isMobile ? ['aero'] : ['power', 'aero', 'ai'];
        const tl = gsap.timeline({ onComplete: finishIntro });
        tlRef.current = tl;

        tl.set(carsStageRef.current, { opacity: 1 })
          .fromTo(
            activeCars.map((id) => carPartRefs.current[id].root).filter(Boolean),
            { x: -120, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.42, stagger: 0.06, ease: 'power3.out' }
          )
          .to(
            activeCars.map((id) => carPartRefs.current[id].shockwave).filter(Boolean),
            { scale: 2.3, opacity: 0, duration: 0.36, ease: 'power2.out', transformOrigin: '50% 50%' },
            '-=0.12'
          )
          .to(containerRef.current, {
            clipPath: 'inset(0% 50% 0% 50%)',
            duration: 0.48,
            ease: 'power4.inOut',
          });
      }, containerRef);

      return () => {
        window.clearTimeout(safety);
        ctx.revert();
      };
    }

    // Full 6.5-second 5-stage Opening Assembly Intro
    const safetyTimer = window.setTimeout(finishIntro, 8200);
    const activeCars: CarId[] = isMobile ? ['aero'] : ['power', 'aero', 'ai'];
    const animCounter = { val: 0 };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finishIntro });
      tlRef.current = tl;

      const setStageLabel = (txt: string) => {
        if (stageCaptionRef.current) stageCaptionRef.current.textContent = txt;
      };

      // Stage 1 (0 - 1.0s): Blueprint outline draws with stroke-dashoffset + measurement ticks + real LOADING %
      if (blueprintPathRef.current) {
        const len = blueprintPathRef.current.getTotalLength();
        gsap.set(blueprintPathRef.current, { strokeDasharray: len, strokeDashoffset: len });
        tl.to(
          blueprintPathRef.current,
          { strokeDashoffset: 0, duration: 0.92, ease: 'power2.inOut' },
          0
        );
      }

      if (measureGroupRef.current) {
        tl.fromTo(
          measureGroupRef.current,
          { opacity: 0, scaleX: 0.85, transformOrigin: 'center center' },
          { opacity: 1, scaleX: 1, duration: 0.65, ease: 'power2.out' },
          0.2
        );
      }

      tl.to(
        animCounter,
        {
          val: 100,
          duration: 0.95,
          ease: 'power2.out',
          onUpdate: () => {
            const pct = Math.max(Math.round(animCounter.val), realProgressRef.current);
            if (progressTextRef.current) {
              progressTextRef.current.textContent = `LOADING ${Math.min(100, pct)}%`;
            }
          },
        },
        0
      );

      // Hide blueprint & reveal 3-car arrival stage at 1.0s
      tl.to(
        blueprintWrapRef.current,
        { opacity: 0, scale: 0.94, duration: 0.28, ease: 'power2.in' },
        0.95
      )
        .set(carsStageRef.current, { opacity: 1 }, 1.02)
        .call(() => setStageLabel('ARRIVAL SEQUENCE'), undefined, 1.02);

      // Stage 2 (1.0 - 2.5s): Cars drive in from 3 directions with orange light trails + suspension bounce
      const arrivalOrigins: Record<CarId, { x: number; y: number }> = {
        power: { x: -460, y: 0 },
        aero: { x: 0, y: 260 },
        ai: { x: 460, y: 0 },
      };

      if (trailsRef.current) {
        tl.fromTo(
          trailsRef.current,
          { opacity: 0, scaleX: 0.7 },
          { opacity: 0.9, scaleX: 1.08, duration: 0.5, ease: 'power2.out' },
          1.05
        ).to(trailsRef.current, { opacity: 0, duration: 0.45 }, 1.85);
      }

      activeCars.forEach((id, idx) => {
        const parts = carPartRefs.current[id];
        if (!parts.root) return;
        const orig = isMobile ? { x: -320, y: 0 } : arrivalOrigins[id];
        gsap.set(parts.root, { x: orig.x, y: orig.y, opacity: 0 });
        if (parts.blueprintOutline) gsap.set(parts.blueprintOutline, { opacity: 0 });

        tl.to(
          parts.root,
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'power3.out',
          },
          1.05 + idx * 0.1
        )
          // Suspension bounce settle
          .to(
            parts.root,
            {
              y: -7,
              scaleY: 0.96,
              transformOrigin: '50% 100%',
              duration: 0.14,
              yoyo: true,
              repeat: 1,
              ease: 'power2.inOut',
            },
            1.88 + idx * 0.06
          );
      });

      // Stage 3 (2.5 - 3.5s): Exploded View — doors swing open, hood lifts, parts float apart in 3D layers
      tl.call(() => setStageLabel('PRECISION ARCHITECTURE'), undefined, 2.5);

      activeCars.forEach((id) => {
        const p = carPartRefs.current[id];
        if (p.doors) {
          tl.to(p.doors, { rotation: -24, x: -10, y: -16, duration: 0.65, ease: 'power3.out' }, 2.52);
        }
        if (p.hood) {
          tl.to(p.hood, { rotation: 22, y: -22, x: -6, duration: 0.65, ease: 'power3.out' }, 2.52);
        }
        if (p.roof) {
          tl.to(p.roof, { y: -32, rotation: -3, duration: 0.68, ease: 'power3.out' }, 2.54);
        }
        if (p.engine) {
          tl.to(p.engine, { y: -24, x: 8, scale: 1.08, duration: 0.65, ease: 'power3.out' }, 2.54);
        }
        if (p.bodyPanels) {
          tl.to(p.bodyPanels, { y: -10, duration: 0.62, ease: 'power2.out' }, 2.54);
        }
        if (p.spoiler) {
          tl.to(p.spoiler, { x: 18, y: -20, rotation: 8, duration: 0.65, ease: 'power3.out' }, 2.54);
        }
        if (p.wheels) {
          tl.to(p.wheels, { y: 15, duration: 0.6, ease: 'power2.out' }, 2.54);
        }
        if (p.chassis) {
          tl.to(p.chassis, { y: 20, duration: 0.6, ease: 'power2.out' }, 2.54);
        }
        if (p.headlights || p.taillights || p.mirrors) {
          tl.to(
            [p.headlights, p.taillights, p.mirrors].filter(Boolean),
            { y: -14, duration: 0.58, ease: 'power2.out' },
            2.56
          );
        }
        if (p.labelsGroup) {
          tl.to(p.labelsGroup, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 2.75);
        }
      });

      // Stage 4 (3.5 - 5.0s): Staggered Join — parts snap back in sequence with overshoot, spark flash, scale pulse & scan sweep
      tl.call(() => setStageLabel('FINAL ASSEMBLY LOCK'), undefined, 3.5);

      activeCars.forEach((id, carIdx) => {
        const p = carPartRefs.current[id];
        const baseT = 3.52 + carIdx * 0.08;

        if (p.labelsGroup) {
          tl.to(p.labelsGroup, { opacity: 0, duration: 0.25 }, baseT);
        }

        const joinOrder = [
          p.chassis,
          p.engine,
          p.wheels,
          p.bodyPanels,
          p.roof,
          p.doors,
          p.hood,
          p.spoiler,
          p.headlights,
          p.taillights,
          p.mirrors,
        ].filter(Boolean);

        tl.to(
          joinOrder,
          {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            duration: 0.36,
            stagger: 0.065,
            ease: 'back.out(2.1)',
          },
          baseT + 0.05
        );

        // Spark flash + subtle click scale pulse on chassis lock
        if (p.spark) {
          tl.fromTo(
            p.spark,
            { scale: 0.3, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 2.2, opacity: 0.9, duration: 0.16, ease: 'power2.out' },
            baseT + 0.72
          ).to(p.spark, { opacity: 0, scale: 0.4, duration: 0.22 }, baseT + 0.88);
        }

        if (p.root) {
          tl.to(
            p.root,
            { scale: 1.045, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.inOut', transformOrigin: '50% 50%' },
            baseT + 0.78
          );
        }

        // Thin orange scan line sweeping across each car
        if (p.scanLine) {
          tl.fromTo(
            p.scanLine,
            { x: 0, opacity: 0.95 },
            { x: 295, opacity: 0, duration: 0.48, ease: 'power2.inOut' },
            baseT + 0.85
          );
        }
      });

      // Stage 5 (5.0 - 6.5s): Headlights flash, shockwave ripples, AERO stays centered while POWER/AI exit, curtain splits
      tl.call(() => setStageLabel('IGNITION READY'), undefined, 5.05);

      activeCars.forEach((id) => {
        const p = carPartRefs.current[id];
        if (p.headlights) {
          tl.to(p.headlights, { scale: 1.35, duration: 0.1, yoyo: true, repeat: 3, transformOrigin: '50% 50%' }, 5.05);
        }
        if (p.shockwave) {
          tl.fromTo(
            p.shockwave,
            { scale: 0.45, opacity: 0.9, transformOrigin: '50% 50%' },
            { scale: 2.6, opacity: 0, duration: 0.65, ease: 'power2.out' },
            5.12
          );
        }
      });

      if (!isMobile) {
        if (carPartRefs.current.power.root) {
          tl.to(
            carPartRefs.current.power.root,
            { x: -520, opacity: 0, duration: 0.55, ease: 'power3.in' },
            5.35
          );
        }
        if (carPartRefs.current.ai.root) {
          tl.to(
            carPartRefs.current.ai.root,
            { x: 520, opacity: 0, duration: 0.55, ease: 'power3.in' },
            5.35
          );
        }
      }

      if (carPartRefs.current.aero.root) {
        tl.to(
          carPartRefs.current.aero.root,
          { scale: 1.12, opacity: 0, duration: 0.5, ease: 'power3.in', transformOrigin: '50% 50%' },
          5.6
        );
      }

      // Ivory curtain splits outward horizontally to reveal Hero
      tl.to(
        containerRef.current,
        {
          clipPath: 'inset(0% 50% 0% 50%)',
          duration: 0.72,
          ease: 'power4.inOut',
        },
        5.75
      );
    }, containerRef);

    return () => {
      window.clearTimeout(safetyTimer);
      ctx.revert();
    };
  }, [finishIntro, isMobile, repeatVisit]);

  if (done) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="AOA Studio Assembly Intro"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F5F1EA] text-[#111111] px-4 sm:px-8 select-none overflow-hidden"
    >
      {/* Subtle architectural drafting grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(17,17,17,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.06) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Top Centered Brand & Stage Status */}
      <div className="relative z-10 mb-6 flex flex-col items-center gap-1.5 text-center">
        <div className="flex items-center gap-2.5">
          <svg width="32" height="20" viewBox="0 0 42 28" fill="none" aria-hidden="true">
            <path d="M2 26L11 2H17L24 26H18.5L14 10L8.5 26H2Z" fill="#111111" />
            <path d="M20 26L28 2H34L41 26H35.5L31 10L25.5 26H20Z" fill="#F45116" />
          </svg>
          <span className="font-display text-lg font-extrabold tracking-[-0.04em]">
            AOA
          </span>
        </div>
        <span
          ref={stageCaptionRef}
          className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.22em] text-[#F45116]"
        >
          {repeatVisit ? 'IGNITION SEQUENCE' : 'BLUEPRINT TELEMETRY'}
        </span>
      </div>

      {/* Stage 1: Blueprint Outline & Real Asset Counter */}
      {!repeatVisit && (
        <div
          ref={blueprintWrapRef}
          className="relative z-10 w-full max-w-md flex flex-col items-center"
        >
          <svg viewBox="0 0 380 185" fill="none" className="w-full">
            {/* Blueprint silhouette */}
            <path
              ref={blueprintPathRef}
              d="M44 114 L60 85 L122 76 L162 52 L242 52 L286 78 L334 89 L338 114 L300 120 L70 120 Z"
              stroke="#F45116"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Measurement callout ticks */}
            <g ref={measureGroupRef} opacity="0">
              <line x1="44" y1="138" x2="338" y2="138" stroke="#111111" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="4 3" />
              <line x1="44" y1="132" x2="44" y2="144" stroke="#F45116" strokeWidth="1.5" />
              <line x1="338" y1="132" x2="338" y2="144" stroke="#F45116" strokeWidth="1.5" />
              <text x="191" y="152" textAnchor="middle" fontSize="9" fontWeight="700" fill="#5C5852" className="font-mono-tabular">
                WHEELBASE 2,720 MM · CD 0.24
              </text>
            </g>
          </svg>
          <span
            ref={progressTextRef}
            className="mt-1 font-mono-tabular text-xs font-bold tracking-[0.2em] text-[#111111]"
          >
            LOADING 0%
          </span>
        </div>
      )}

      {/* Stage 2-5: 3 Layered SVG Cars (Desktop) or Single AERO Car (Mobile) */}
      <div
        ref={carsStageRef}
        style={{ opacity: 0 }}
        className="relative z-10 w-full max-w-5xl flex items-center justify-center"
      >
        {/* Orange arrival light-trail streaks */}
        <svg
          ref={trailsRef}
          viewBox="0 0 1000 160"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-0"
        >
          <line x1="20" y1="78" x2="420" y2="78" stroke="#F45116" strokeWidth="3" strokeDasharray="24 14" />
          <line x1="580" y1="92" x2="980" y2="92" stroke="#F45116" strokeWidth="3" strokeDasharray="24 14" />
        </svg>

        <div
          className={`w-full grid items-center justify-items-center gap-4 ${
            isMobile ? 'grid-cols-1 max-w-xs' : 'grid-cols-3'
          }`}
        >
          {!isMobile && (
            <div className="w-full max-w-[290px] flex flex-col items-center">
              <AssemblyCarSvg
                carId="power"
                showLabels
                onAssignRef={(part, el) => {
                  carPartRefs.current.power[part] = el as never;
                }}
              />
              <span className="mt-1 font-mono-tabular text-[11px] font-bold tracking-[0.16em] text-[#111111]">
                02 · POWER · REX
              </span>
            </div>
          )}

          <div className="w-full max-w-[320px] flex flex-col items-center">
            <AssemblyCarSvg
              carId="aero"
              showLabels
              onAssignRef={(part, el) => {
                carPartRefs.current.aero[part] = el as never;
              }}
            />
            <span className="mt-1 font-mono-tabular text-[11px] font-bold tracking-[0.16em] text-[#F45116]">
              01 · AERO · KAI
            </span>
          </div>

          {!isMobile && (
            <div className="w-full max-w-[290px] flex flex-col items-center">
              <AssemblyCarSvg
                carId="ai"
                showLabels
                onAssignRef={(part, el) => {
                  carPartRefs.current.ai[part] = el as never;
                }}
              />
              <span className="mt-1 font-mono-tabular text-[11px] font-bold tracking-[0.16em] text-[#111111]">
                03 · AI · NOVA
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Right Skip Intro Button */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed bottom-6 right-6 z-20 px-4 py-2.5 rounded-full bg-[#111111] hover:bg-[#F45116] text-[#F5F1EA] text-xs font-semibold tracking-wide shadow-lg transition-colors cursor-pointer"
      >
        Skip intro →
      </button>
    </div>
  );
};
