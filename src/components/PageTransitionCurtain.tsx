import React, { useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';

export interface PageTransitionHandle {
  playTransition: (onCovered: () => void) => void;
}

interface PageTransitionCurtainProps {
  liteMode?: boolean;
}

const SMOKE_PUFFS = [
  { top: '26%', left: '16%', size: 120 },
  { top: '38%', left: '34%', size: 165 },
  { top: '52%', left: '54%', size: 145 },
  { top: '64%', left: '72%', size: 155 },
  { top: '44%', left: '84%', size: 130 },
];

/**
 * TIRE-SMOKE PAGE TRANSITIONS:
 * When clicking nav links, twin dark tire skid marks draw across the curtain
 * with layered smoke puffs sweeping across before jumping cleanly to the section.
 */
export const PageTransitionCurtain = React.forwardRef<
  PageTransitionHandle,
  PageTransitionCurtainProps
>(({ liteMode = false }, ref) => {
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const skid1Ref = useRef<SVGPathElement | null>(null);
  const skid2Ref = useRef<SVGPathElement | null>(null);
  const smokeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);

  useImperativeHandle(ref, () => ({
    playTransition: (onCovered: () => void) => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || liteMode || !curtainRef.current) {
        onCovered();
        return;
      }

      activeTlRef.current?.kill();

      const ctx = gsap.context(() => {
        const tl = gsap.timeline();
        activeTlRef.current = tl;

        const skid1Len = skid1Ref.current?.getTotalLength() || 1200;
        const skid2Len = skid2Ref.current?.getTotalLength() || 1200;

        tl.set(curtainRef.current, {
          display: 'flex',
          clipPath: 'inset(0% 100% 0% 0%)',
        });

        if (skid1Ref.current && skid2Ref.current) {
          tl.set([skid1Ref.current, skid2Ref.current], {
            strokeDasharray: skid1Len,
            strokeDashoffset: skid1Len,
          });
          tl.set(skid2Ref.current, {
            strokeDasharray: skid2Len,
            strokeDashoffset: skid2Len,
          });
        }

        tl.to(curtainRef.current, {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.32,
          ease: 'power3.inOut',
        })
          .to(
            [skid1Ref.current, skid2Ref.current].filter(Boolean),
            {
              strokeDashoffset: 0,
              duration: 0.34,
              stagger: 0.04,
              ease: 'power2.out',
            },
            0.06
          )
          .fromTo(
            smokeRefs.current.filter(Boolean),
            { scale: 0.4, opacity: 0, x: -40 },
            {
              scale: 1.35,
              opacity: 0.42,
              x: 45,
              duration: 0.36,
              stagger: 0.03,
              ease: 'power2.out',
            },
            0.05
          )
          .fromTo(
            labelRef.current,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.16, ease: 'power2.out' },
            '-=0.14'
          )
          .add(() => {
            onCovered();
          })
          .to(labelRef.current, {
            opacity: 0,
            y: -10,
            duration: 0.14,
            ease: 'power2.in',
          })
          .to(
            smokeRefs.current.filter(Boolean),
            { opacity: 0, scale: 1.75, duration: 0.28, ease: 'power2.in' },
            '<'
          )
          .to(curtainRef.current, {
            clipPath: 'inset(0% 0% 0% 100%)',
            duration: 0.38,
            ease: 'power3.inOut',
          })
          .set(curtainRef.current, { display: 'none' });
      }, curtainRef);

      activeTlRef.current?.eventCallback('onComplete', () => ctx.revert());
    },
  }));

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      style={{ display: 'none', clipPath: 'inset(0% 100% 0% 0%)' }}
      className="fixed inset-0 z-[95] bg-[#111111] text-[#F5F1EA] items-center justify-center pointer-events-none select-none overflow-hidden"
    >
      {/* Twin Dark Rubber Skid-Mark SVG Trails */}
      <svg
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-65"
      >
        <path
          ref={skid1Ref}
          d="M-40 245 C 280 230, 580 185, 1240 165"
          stroke="#F45116"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <path
          ref={skid2Ref}
          d="M-40 278 C 280 262, 580 218, 1240 198"
          stroke="#2A2826"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Soft Tire-Smoke Puffs (opacity + transform only) */}
      {SMOKE_PUFFS.map((puff, idx) => (
        <div
          key={idx}
          ref={(el) => {
            smokeRefs.current[idx] = el;
          }}
          style={{
            top: puff.top,
            left: puff.left,
            width: `${puff.size}px`,
            height: `${puff.size}px`,
            background:
              'radial-gradient(circle, rgba(245,241,234,0.45) 0%, rgba(245,241,234,0.12) 48%, transparent 74%)',
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        />
      ))}

      <div ref={labelRef} className="relative z-10 flex items-center gap-3">
        <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.04em] text-[#F45116]">
          AOA
        </span>
        <span className="w-8 h-[2px] bg-[#F5F1EA]/65" />
        <span className="text-xs uppercase tracking-[0.26em] font-semibold text-[#F5F1EA]/90">
          The Art of Automotive
        </span>
      </div>
    </div>
  );
});

PageTransitionCurtain.displayName = 'PageTransitionCurtain';
