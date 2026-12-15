import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface PresentedByBadgeProps {
  variant?: 'hero' | 'footer';
  ready?: boolean;
  className?: string;
}

const FIRST_NAME = ['R', 'O', 'H', 'I', 'T'];
const LAST_NAME = ['R', 'A', 'J'];

/**
 * Centered, bold, animated "PRESENTED BY ROHIT RAJ" signature centerpiece
 * with symmetrical clip-path reveal, racing-orange side bars, staggered letters,
 * and a continuous racing light-trail sweep.
 */
export const PresentedByBadge: React.FC<PresentedByBadgeProps> = ({
  variant = 'hero',
  ready = true,
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const leftBarRef = useRef<HTMLSpanElement | null>(null);
  const rightBarRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (variant === 'hero' && !ready) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      const letters = rootRef.current?.querySelectorAll('.rohit-char');
      const tl = gsap.timeline(
        variant === 'footer'
          ? {
              scrollTrigger: {
                trigger: rootRef.current,
                start: 'top 92%',
                once: true,
              },
            }
          : { delay: 0.06 }
      );

      tl.fromTo(
        frameRef.current,
        {
          clipPath: 'inset(0% 50% 0% 50% round 999px)',
          scale: 0.9,
          opacity: 0,
        },
        {
          clipPath: 'inset(0% 0% 0% 0% round 999px)',
          scale: 1,
          opacity: 1,
          duration: 0.75,
          ease: 'power4.out',
        }
      )
        .fromTo(
          leftBarRef.current,
          { scaleX: 0, transformOrigin: 'right center' },
          { scaleX: 1, duration: 0.45, ease: 'power3.out' },
          '-=0.45'
        )
        .fromTo(
          rightBarRef.current,
          { scaleX: 0, transformOrigin: 'left center' },
          { scaleX: 1, duration: 0.45, ease: 'power3.out' },
          '<'
        )
        .fromTo(
          labelRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' },
          '-=0.35'
        );

      if (letters && letters.length > 0) {
        tl.fromTo(
          letters,
          { yPercent: 120, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.04,
            ease: 'back.out(1.7)',
          },
          '-=0.3'
        );
      }
    }, rootRef);

    return () => ctx.revert();
  }, [variant, ready]);

  return (
    <div
      ref={rootRef}
      className={`flex items-center justify-center w-full select-none ${className}`}
    >
      <div
        ref={frameRef}
        className="relative overflow-hidden inline-flex items-center justify-center gap-3 sm:gap-4 px-5 sm:px-7 py-2.5 sm:py-3 rounded-full bg-[#111111] text-[#F5F1EA] border-2 border-[#F45116]/75 shadow-[0_18px_40px_-14px_rgba(244,81,22,0.5)]"
      >
        {/* Continuous Racing-Orange Light Trail Sweep */}
        <span
          aria-hidden="true"
          className="aoa-badge-sweep pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-[#F45116]/45 to-transparent"
        />

        <span
          ref={leftBarRef}
          aria-hidden="true"
          className="hidden sm:inline-block w-7 h-[2.5px] bg-[#F45116] rounded-full shrink-0"
        />

        <div className="relative z-10 flex items-center justify-center gap-2.5 sm:gap-3 flex-wrap">
          <span
            ref={labelRef}
            className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.24em] text-[#F5F1EA]/75"
          >
            Presented by
          </span>

          <span className="inline-flex items-baseline font-display text-base sm:text-xl font-extrabold tracking-[0.05em]">
            <span className="inline-flex overflow-hidden text-white">
              {FIRST_NAME.map((ch, i) => (
                <span key={i} className="rohit-char inline-block">
                  {ch}
                </span>
              ))}
            </span>
            <span className="inline-block w-2" aria-hidden="true" />
            <span className="inline-flex overflow-hidden text-[#F45116]">
              {LAST_NAME.map((ch, i) => (
                <span key={i} className="rohit-char inline-block">
                  {ch}
                </span>
              ))}
            </span>
          </span>
        </div>

        <span
          ref={rightBarRef}
          aria-hidden="true"
          className="hidden sm:inline-block w-7 h-[2.5px] bg-[#F45116] rounded-full shrink-0"
        />
      </div>
    </div>
  );
};
