import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';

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
    description: 'We audit aerodynamic targets, brand DNA, and driver ergonomics before drawing a single line.',
  },
  {
    num: '02',
    title: 'Engineer',
    description: 'We pair carbon structural simulation with bespoke propulsion and tactile digital interfaces.',
  },
  {
    num: '03',
    title: 'Experience',
    description: 'We calibrate every surface, exhaust note, and telemetry frame on road and track.',
  },
];

/**
 * Our Process section: Glossy dark-chrome & racing-orange torus visual on the left,
 * connected 01-03 steps on the right with an orange scroll-drawn timeline.
 */
export const ProcessSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const torusRef = useRef<SVGSVGElement | null>(null);
  const lineFillRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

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
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="process"
      ref={sectionRef}
      data-section-index="09"
      className="relative py-24 lg:py-36 overflow-hidden section-wipe-surface"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Glossy Black-and-Orange Abstract Torus Ring + Swirl Trails */}
          <div className="lg:col-span-5 flex items-center justify-center relative">
            <div className="relative w-72 h-72 sm:w-96 sm:h-96 flex items-center justify-center">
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
          </div>

          {/* Right: Heading + Connected Vertical 01-03 Steps */}
          <div className="lg:col-span-7 lg:pl-6">
            <div className="rounded-[28px] bg-[#F5F1EA]/82 backdrop-blur-md p-6 sm:p-8 border border-[#111111]/8">
            <SectionEyebrow label="OUR PROCESS" className="mb-4" />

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
                    <span
                      className="absolute -left-14 sm:-left-16 top-0 w-10 h-10 rounded-full bg-[#F5F1EA] border border-[#111111]/25 flex items-center justify-center font-mono-tabular text-xs font-bold text-[#111111] shadow-xs"
                    >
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
