import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { FloatingPartsBg } from './ui/FloatingPartsBg';

gsap.registerPlugin(ScrollTrigger);

interface ProcessStep {
  num: string;
  title: string;
  description: string;
}

const PROCESS_STEPS: ProcessStep[] = [
  {
    num: '01',
    title: 'Discover',
    description:
      'We audit aerodynamic targets, brand DNA, and driver ergonomics before drawing a single line.',
  },
  {
    num: '02',
    title: 'Engineer',
    description:
      'We pair carbon structural simulation with bespoke propulsion and tactile digital interfaces.',
  },
  {
    num: '03',
    title: 'Experience',
    description:
      'We calibrate every surface, exhaust note, and telemetry frame on both road and track.',
  },
];

interface ProcessSectionProps {
  liteMode?: boolean;
  scrollVelocityRef?: React.MutableRefObject<number>;
}

/**
 * Our Process section: Glossy dark-chrome & racing-orange torus visual on the left,
 * desktop scroll-scrubbed Robot Arm Assembly Line + velocity-reactive conveyor belt,
 * floating mechanical background parts, and connected 01-03 steps on the right.
 */
export const ProcessSection: React.FC<ProcessSectionProps> = ({
  liteMode = false,
  scrollVelocityRef,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const torusRef = useRef<SVGSVGElement | null>(null);
  const lineFillRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Feature #4: Robot Arm Assembly Line refs
  const beltDashRef = useRef<SVGLineElement | null>(null);
  const beltPartRef = useRef<SVGGElement | null>(null);
  const armShoulderRef = useRef<SVGGElement | null>(null);
  const armForeRef = useRef<SVGGElement | null>(null);
  const armGripPartRef = useRef<SVGGElement | null>(null);
  const placedPartRef = useRef<SVGGElement | null>(null);
  const weldSparkRef = useRef<SVGCircleElement | null>(null);

  const [isDesktop, setIsDesktop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsDesktop(window.innerWidth >= 1024);
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, []);

  // Velocity-reactive conveyor belt dash loop (desktop only, !liteMode, !reducedMotion)
  useEffect(() => {
    if (!isDesktop || liteMode || reducedMotion) return;
    let offset = 0;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const boost = Math.min(55, Math.abs(scrollVelocityRef?.current || 0) * 1.4);
      offset = (offset - (18 + boost) * dt) % 20;
      if (beltDashRef.current) {
        beltDashRef.current.style.strokeDashoffset = offset.toFixed(2);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktop, liteMode, reducedMotion, scrollVelocityRef]);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      const words = sectionRef.current?.querySelectorAll('.process-word-anim');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.045,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 76%',
              once: true,
            },
          }
        );
      }

      // Glossy torus gentle ambient & scroll rotation
      gsap.to(torusRef.current, {
        rotation: 95,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Vertical orange connector draws as user scrolls
      gsap.fromTo(
        lineFillRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 62%',
            end: 'bottom 58%',
            scrub: 0.6,
          },
        }
      );

      // Step cards fade in sequentially as the line reaches each one
      stepRefs.current.forEach((stepEl, idx) => {
        if (!stepEl) return;
        gsap.fromTo(
          stepEl,
          { opacity: 0.28, x: 24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.65,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: stepEl,
              start: `top ${78 - idx * 4}%`,
              once: true,
            },
          }
        );
      });

      // Feature #4: Scroll-scrubbed Robot Arm Assembly Line (Desktop only, !liteMode)
      if (isDesktop && !liteMode && armShoulderRef.current && armForeRef.current) {
        const armTl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 65%',
            end: 'bottom 55%',
            scrub: 0.65,
          },
        });

        armTl
          .set(beltPartRef.current, { opacity: 1, x: -30 })
          .set(armGripPartRef.current, { opacity: 0 })
          .set(placedPartRef.current, { opacity: 0, y: -12 })
          .set(weldSparkRef.current, { opacity: 0, scale: 0.4, transformOrigin: 'center center' })
          // Slide part into pickup zone while arm reaches left
          .to(beltPartRef.current, { x: 0, duration: 0.28, ease: 'none' }, 0)
          .to(
            armShoulderRef.current,
            { rotation: 38, transformOrigin: '168px 20px', duration: 0.28, ease: 'power1.inOut' },
            0
          )
          .to(
            armForeRef.current,
            { rotation: -22, transformOrigin: '168px 54px', duration: 0.28, ease: 'power1.inOut' },
            0
          )
          // Grip pickup swap
          .to(beltPartRef.current, { opacity: 0, duration: 0.04 }, 0.3)
          .to(armGripPartRef.current, { opacity: 1, duration: 0.04 }, 0.3)
          // Swing part over to waiting car chassis on the right
          .to(
            armShoulderRef.current,
            { rotation: -42, duration: 0.42, ease: 'power1.inOut' },
            0.34
          )
          .to(
            armForeRef.current,
            { rotation: 24, duration: 0.42, ease: 'power1.inOut' },
            0.34
          )
          // Snap onto car chassis + spark pulse
          .to(armGripPartRef.current, { opacity: 0, duration: 0.04 }, 0.78)
          .to(placedPartRef.current, { opacity: 1, y: 0, duration: 0.14, ease: 'back.out(2)' }, 0.78)
          .to(weldSparkRef.current, { opacity: 0.95, scale: 1.5, duration: 0.08 }, 0.84)
          .to(weldSparkRef.current, { opacity: 0, scale: 0.5, duration: 0.12 }, 0.92);
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [isDesktop, liteMode, reducedMotion]);

  return (
    <section
      id="process"
      ref={sectionRef}
      data-section-index="09"
      className="relative py-24 lg:py-36 overflow-hidden section-wipe-surface"
    >
      {/* Feature #7: Subtle floating mechanical parts */}
      <FloatingPartsBg variant="process" liteMode={liteMode} />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Glossy Black-and-Orange Torus + Desktop Robot Arm Assembly Station */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-6 relative">
            <div className="relative w-72 h-72 sm:w-88 sm:h-88 flex items-center justify-center">
              {/* Soft radial orange aura */}
              <div
                aria-hidden="true"
                className="absolute inset-8 rounded-full opacity-55 blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(244,81,22,0.45) 0%, rgba(244,81,22,0.08) 60%, transparent 80%)',
                }}
              />

              <svg
                ref={torusRef}
                viewBox="0 0 360 360"
                fill="none"
                aria-label="Sculptural black and orange automotive process ring"
                className="w-full h-full drop-shadow-[0_28px_45px_rgba(17,17,17,0.28)]"
              >
                <defs>
                  <linearGradient id="torus-chrome" x1="15%" y1="10%" x2="88%" y2="85%">
                    <stop offset="0%" stopColor="#1B1A19" />
                    <stop offset="28%" stopColor="#3B3834" />
                    <stop offset="52%" stopColor="#0E0E0E" />
                    <stop offset="76%" stopColor="#F45116" />
                    <stop offset="100%" stopColor="#171615" />
                  </linearGradient>
                  <linearGradient id="torus-highlight" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F45116" stopOpacity="0" />
                    <stop offset="48%" stopColor="#FF7E3D" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#F5F1EA" stopOpacity="0.65" />
                  </linearGradient>
                </defs>

                {/* Outer thin orbit arcs */}
                <ellipse
                  cx="180"
                  cy="180"
                  rx="162"
                  ry="84"
                  transform="rotate(-24 180 180)"
                  stroke="#111111"
                  strokeOpacity="0.16"
                  strokeWidth="1.2"
                />
                <ellipse
                  cx="180"
                  cy="180"
                  rx="154"
                  ry="74"
                  transform="rotate(14 180 180)"
                  stroke="#F45116"
                  strokeOpacity="0.45"
                  strokeWidth="1.8"
                  strokeDasharray="110 85"
                />

                {/* Main 3D-style glossy torus ring */}
                <g transform="rotate(-18 180 180)">
                  <ellipse
                    cx="180"
                    cy="180"
                    rx="116"
                    ry="78"
                    stroke="url(#torus-chrome)"
                    strokeWidth="44"
                  />
                  {/* Specular rim streak */}
                  <ellipse
                    cx="180"
                    cy="177"
                    rx="116"
                    ry="78"
                    stroke="url(#torus-highlight)"
                    strokeWidth="6"
                    strokeDasharray="185 400"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </div>

            {/* Feature #4: Desktop-Only Robot Arm Assembly Line */}
            {isDesktop && !liteMode && !reducedMotion && (
              <div className="aoa-extra-anim hidden lg:block w-full max-w-[380px] rounded-[24px] bg-[#F5F1EA]/88 backdrop-blur-md border border-[#111111]/12 p-4 shadow-[0_18px_45px_-22px_rgba(17,17,17,0.22)]">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#F45116]">
                    Robotic Assembly Bay
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[#5C5852]">
                    Scroll to Assemble
                  </span>
                </div>

                <svg
                  viewBox="0 0 340 124"
                  fill="none"
                  aria-label="Animated robotic arm placing an aero wing onto the car chassis"
                  className="w-full h-auto"
                >
                  {/* Overhead Gantry Rail */}
                  <line x1="20" y1="12" x2="320" y2="12" stroke="#111111" strokeOpacity="0.2" strokeWidth="3" />
                  <rect x="150" y="6" width="36" height="12" rx="4" fill="#111111" />

                  {/* Conveyor Belt (Left) */}
                  <rect x="18" y="96" width="136" height="14" rx="7" fill="#111111" />
                  <line
                    ref={beltDashRef}
                    x1="28"
                    y1="97"
                    x2="144"
                    y2="97"
                    stroke="#F45116"
                    strokeWidth="2.5"
                    strokeDasharray="10 10"
                  />
                  <circle cx="30" cy="103" r="3" fill="#F5F1EA" opacity="0.6" />
                  <circle cx="86" cy="103" r="3" fill="#F5F1EA" opacity="0.6" />
                  <circle cx="142" cy="103" r="3" fill="#F5F1EA" opacity="0.6" />

                  {/* Aero Part riding the Conveyor Belt */}
                  <g ref={beltPartRef}>
                    <path d="M98 84 L126 78 L128 84 L100 88 Z" fill="#F45116" />
                    <rect x="108" y="87" width="8" height="7" fill="#111111" />
                  </g>

                  {/* Waiting Miniature Chassis on Assembly Jig (Right) */}
                  <g>
                    <rect x="206" y="106" width="114" height="6" rx="3" fill="#111111" opacity="0.18" />
                    <path
                      d="M214 96 L224 84 L248 76 L278 76 L298 84 L310 92 L308 98 H214 Z"
                      fill="#111111"
                    />
                    <circle cx="234" cy="99" r="8" fill="#111111" stroke="#F45116" strokeWidth="2" />
                    <circle cx="290" cy="99" r="8" fill="#111111" stroke="#F45116" strokeWidth="2" />

                    {/* Snapped Aero Wing placed onto Chassis */}
                    <g ref={placedPartRef}>
                      <path d="M210 68 L234 62 L236 68 L212 72 Z" fill="#F45116" />
                      <rect x="219" y="71" width="6" height="9" fill="#F45116" />
                    </g>
                    <circle ref={weldSparkRef} cx="222" cy="72" r="7" fill="#F45116" opacity="0" />
                  </g>

                  {/* Articulated 2-Joint Robotic Arm */}
                  <g ref={armShoulderRef}>
                    <line x1="168" y1="20" x2="168" y2="54" stroke="#111111" strokeWidth="6" strokeLinecap="round" />
                    <circle cx="168" cy="20" r="5" fill="#F45116" />
                    <g ref={armForeRef}>
                      <line x1="168" y1="54" x2="168" y2="86" stroke="#F45116" strokeWidth="5" strokeLinecap="round" />
                      <circle cx="168" cy="54" r="4.5" fill="#111111" />
                      {/* Gripper Claw */}
                      <path d="M161 86 L168 94 L175 86" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                      {/* Part held in claw */}
                      <g ref={armGripPartRef} opacity="0">
                        <path d="M154 90 L182 84 L184 90 L156 94 Z" fill="#F45116" />
                      </g>
                    </g>
                  </g>
                </svg>
              </div>
            )}
          </div>

          {/* Right: Heading + Connected Vertical 01-03 Steps */}
          <div className="lg:col-span-7 lg:pl-6">
            <div className="rounded-[28px] bg-[#F5F1EA]/82 backdrop-blur-md p-6 sm:p-8 border border-[#111111]/8">
              <SectionEyebrow label="OUR PROCESS" partIcon="piston" className="mb-4" />

              <SplitHeading
                as="h2"
                outlineToFill
                wordClassName="split-word-inner process-word-anim"
                className="font-display font-extrabold text-[clamp(2rem,3.6vw,3.3rem)] leading-[1.04] tracking-[-0.035em] text-[#111111]"
                lines={[
                  { tokens: [{ text: 'A Simple Process.' }] },
                  { tokens: [{ text: 'A' }, { text: 'Big Impact.', accent: true }] },
                ]}
              />

              <div className="mt-10 relative pl-14 sm:pl-16">
                {/* Background Track Line */}
                <div
                  aria-hidden="true"
                  className="absolute left-5 top-5 bottom-5 w-[2px] bg-[#111111]/12 rounded-full overflow-hidden"
                >
                  <div
                    ref={lineFillRef}
                    className="w-full h-full bg-[#F45116] origin-top"
                    style={{ transform: 'scaleY(0)' }}
                  />
                </div>

                <div className="space-y-9">
                  {PROCESS_STEPS.map((step, idx) => (
                    <div
                      key={step.num}
                      ref={(el) => {
                        stepRefs.current[idx] = el;
                      }}
                      className="relative flex flex-col gap-1.5"
                    >
                      {/* Number Circle aligned onto vertical timeline */}
                      <span className="absolute -left-14 sm:-left-16 top-0 w-10 h-10 rounded-full bg-[#F5F1EA] border border-[#111111]/25 flex items-center justify-center font-mono-tabular text-xs font-bold text-[#111111] shadow-xs">
                        {step.num}
                      </span>

                      <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111111]">
                        {step.title}
                      </h3>
                      <p className="text-sm sm:text-base text-[#5C5852] leading-relaxed max-w-lg">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
