import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AOA_IMAGES } from '../config/images';
import { AsteriskMark, SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { SmartImage } from './ui/SmartImage';

gsap.registerPlugin(ScrollTrigger);

interface StatItem {
  target: number;
  suffix: string;
  label: string;
}

const STATS: StatItem[] = [
  { target: 120, suffix: '+', label: 'Models Engineered' },
  { target: 35, suffix: '', label: 'Years of Heritage' },
  { target: 100, suffix: '%', label: 'Passion for Performance' },
];

/**
 * About section with circular clip-path reveal expanding from the orange sun,
 * 3 scroll-crossfading photography layers, split-text headline, and animated counters.
 */
export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const layersRef = useRef<(HTMLDivElement | null)[]>([]);
  const counterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const asteriskRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // Split-text heading reveal (once)
      const words = sectionRef.current?.querySelectorAll('.about-word-anim');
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
              start: 'top 74%',
              once: true,
            },
          }
        );
      }

      // Animated stat counters
      STATS.forEach((stat, idx) => {
        const el = counterRefs.current[idx];
        if (!el) return;
        const counter = { val: 0 };
        gsap.to(counter, {
          val: stat.target,
          duration: 1.5,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${Math.round(counter.val)}${stat.suffix}`;
          },
        });
      });

      // Asterisk gentle rotation on scroll
      if (asteriskRef.current) {
        gsap.to(asteriskRef.current, {
          rotation: 180,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // Desktop-only circular clip-path expansion & 3-image scroll crossfade
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        // Circular clip-path expanding from the orange sun core
        gsap.fromTo(
          cardRef.current,
          { clipPath: 'circle(16% at 39% 44%)', y: 40 },
          {
            clipPath: 'circle(86% at 50% 50%)',
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 82%',
              end: 'top 25%',
              scrub: 0.8,
            },
          }
        );

        // 3 stacked images crossfade smoothly as user scrolls through About
        const layer1 = layersRef.current[1];
        const layer2 = layersRef.current[2];
        if (layer1 && layer2) {
          const crossTl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 35%',
              end: 'bottom 35%',
              scrub: 0.6,
            },
          });

          crossTl
            .fromTo(layer1, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1 })
            .fromTo(layer2, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1 });
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      data-section-index="02"
      className="relative py-24 lg:py-36 overflow-hidden section-wipe-surface"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Rounded Image Card with Circular Clip-Path Reveal & 3 Stacked Crossfade Images */}
          <div className="lg:col-span-5">
            <div
              ref={cardRef}
              className="relative aspect-[4/3] lg:aspect-[5/4] rounded-[28px] overflow-hidden shadow-[0_28px_70px_-24px_rgba(17,17,17,0.22)] bg-[#141312]"
            >
              {AOA_IMAGES.aboutGallery.map((img, idx) => (
                <div
                  key={img.src}
                  ref={(el) => {
                    layersRef.current[idx] = el;
                  }}
                  className="absolute inset-0 w-full h-full"
                  style={{ opacity: idx === 0 ? 1 : 0 }}
                >
                  <SmartImage
                    src={img.src}
                    alt={img.alt}
                    loading="lazy"
                    fallbackTitle={img.caption}
                    className="w-full h-full object-cover contrast-[1.08]"
                  />
                </div>
              ))}

              {/* Subtle bottom gradient for caption legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
              />

              {/* Small "About AOA" tag requested in design */}
              <div className="absolute top-5 left-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111111]/78 backdrop-blur-md text-[#F5F1EA] text-xs font-medium border border-white/15">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F45116]" aria-hidden="true" />
                <span>About AOA</span>
              </div>
            </div>
          </div>

          {/* Right: Editorial Narrative, Stats & Asterisk Decoration */}
          <div className="lg:col-span-6 lg:pl-6">
            <div className="rounded-[28px] bg-[#F5F1EA]/80 backdrop-blur-md p-6 sm:p-8 border border-[#111111]/8">
            <SectionEyebrow label="ABOUT AOA" className="mb-5" />

            <SplitHeading
              as="h2"
              outlineToFill
              wordClassName="split-word-inner about-word-anim"
              className="font-display font-extrabold text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.04] tracking-[-0.035em] text-[#111111]"
              lines={[
                { tokens: [{ text: 'More than machines.' }] },
                { tokens: [{ text: 'A passion for' }, { text: 'perfection.', accent: true }] },
              ]}
            />

            <p className="mt-6 text-base sm:text-[17px] text-[#5C5852] leading-relaxed max-w-xl">
              Founded at the intersection of coachbuilding heritage and contemporary digital craft, AOA designs and engineers bespoke high-performance vehicles alongside flagship interactive brand experiences. Every curve, intake, and millisecond of telemetry is sculpted to move people emotionally.
            </p>

            {/* Three Animated Stats */}
            <div className="mt-10 pt-8 border-t border-[#111111]/12 grid grid-cols-3 gap-5 sm:gap-8">
              {STATS.map((stat, idx) => (
                <div key={stat.label}>
                  <div className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] tracking-[-0.03em] text-[#111111] tabular-nums">
                    <span
                      ref={(el) => {
                        counterRefs.current[idx] = el;
                      }}
                    >
                      {stat.target}
                      {stat.suffix}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-[13px] font-medium text-[#5C5852] leading-snug">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            </div>
          </div>

          {/* Far Right: Orange Asterisk + Thin Vertical Line */}
          <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center gap-6 self-stretch">
            <div ref={asteriskRef} className="shrink-0">
              <AsteriskMark size={38} />
            </div>
            <div className="w-[1px] h-40 bg-[#111111]/20" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
};
