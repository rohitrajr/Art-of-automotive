import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SparkleAccent } from './ui/AsteriskMark';
import { MagneticButton } from './ui/MagneticButton';

gsap.registerPlugin(ScrollTrigger);

interface FinalCtaSectionProps {
  liteMode?: boolean;
  onOpenContact: () => void;
}

/**
 * Full-width dark rounded editorial CTA banner with central orange sparkle glow
 * and sweeping SVG light trails.
 */
export const FinalCtaSection: React.FC<FinalCtaSectionProps> = ({
  liteMode = false,
  onOpenContact,
}) => {
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const trailRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bannerRef.current,
        { y: 36, opacity: 0.85 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: bannerRef.current,
            start: 'top 84%',
            once: true,
          },
        }
      );

      if (trailRef.current && !liteMode) {
        gsap.fromTo(
          trailRef.current,
          { strokeDashoffset: 900 },
          {
            strokeDashoffset: -900,
            duration: 7,
            repeat: -1,
            ease: 'none',
          }
        );
      }
    }, bannerRef);

    return () => ctx.revert();
  }, [liteMode]);

  return (
    <section
      id="cta"
      data-section-index="10"
      className="py-12 lg:py-20 px-5 sm:px-8 lg:px-12"
    >
      <div className="max-w-[1440px] mx-auto">
        <div
          ref={bannerRef}
          className="relative rounded-[32px] bg-[#111111] text-[#F5F1EA] px-7 py-12 sm:px-12 sm:py-16 lg:px-16 lg:py-20 overflow-hidden shadow-[0_32px_80px_-24px_rgba(17,17,17,0.4)]"
        >
          {/* Central Orange Sparkle & Atmospheric Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[62%] top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-3xl opacity-45"
            style={{
              background: 'radial-gradient(circle, #F45116 0%, transparent 72%)',
            }}
          />
          <SparkleAccent
            size={28}
            className="pointer-events-none absolute left-[64%] top-1/2 -translate-y-1/2 opacity-90 hidden md:block"
          />

          {/* Sweeping Background Light Trails */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 280"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
          >
            <path
              ref={trailRef}
              d="M-60 225 C 240 210, 480 95, 780 145 C 960 175, 1110 90, 1280 55"
              stroke="#F45116"
              strokeWidth="2.5"
              strokeDasharray="240 660"
              strokeLinecap="round"
            />
            <path
              d="M-40 90 C 310 155, 620 220, 1260 175"
              stroke="#F5F1EA"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
          </svg>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2
                className="font-display font-extrabold text-[clamp(1.85rem,3.6vw,3.1rem)] leading-[1.06] tracking-[-0.03em] text-[#F5F1EA]"
                style={{ textWrap: 'balance' }}
              >
                LET&apos;S DRIVE THE <span className="text-[#F45116]">FUTURE</span> FORWARD.
              </h2>
              <p className="mt-3.5 text-sm sm:text-base text-[#F5F1EA]/70 max-w-lg leading-relaxed">
                Have a project in mind? Let&apos;s build something extraordinary.
              </p>
            </div>

            <div className="shrink-0">
              <MagneticButton
                type="button"
                liquid={!liteMode}
                onClick={onOpenContact}
                className="inline-flex items-center gap-3 px-7 py-4 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold shadow-[0_14px_34px_-10px_rgba(244,81,22,0.65)]"
              >
                <span>Contact Us</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
