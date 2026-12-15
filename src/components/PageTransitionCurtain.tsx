import React, { useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';

export interface PageTransitionHandle {
  playTransition: (onCovered: () => void) => void;
}

/**
 * Full-screen racing-orange curtain that wipes across the viewport when navigating
 * via header/footer links, jumps to the section mid-wipe, then clears cleanly.
 */
export const PageTransitionCurtain = React.forwardRef<PageTransitionHandle>((_, ref) => {
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);

  useImperativeHandle(ref, () => ({
    playTransition: (onCovered: () => void) => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || !curtainRef.current) {
        onCovered();
        return;
      }

      activeTlRef.current?.kill();

      const ctx = gsap.context(() => {
        const tl = gsap.timeline();
        activeTlRef.current = tl;

        tl.set(curtainRef.current, {
          display: 'flex',
          clipPath: 'inset(0% 100% 0% 0%)',
        })
          .to(curtainRef.current, {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.34,
            ease: 'power3.inOut',
          })
          .fromTo(
            labelRef.current,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.16, ease: 'power2.out' },
            '-=0.12'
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
          .to(curtainRef.current, {
            clipPath: 'inset(0% 0% 0% 100%)',
            duration: 0.38,
            ease: 'power3.inOut',
          })
          .set(curtainRef.current, { display: 'none' });
      }, curtainRef);

      // Keep timeline self-cleaning once complete
      activeTlRef.current?.eventCallback('onComplete', () => ctx.revert());
    },
  }));

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      style={{ display: 'none', clipPath: 'inset(0% 100% 0% 0%)' }}
      className="fixed inset-0 z-[95] bg-[#F45116] text-white items-center justify-center pointer-events-none select-none"
    >
      <div ref={labelRef} className="flex items-center gap-3">
        <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.04em]">
          AOA
        </span>
        <span className="w-8 h-[2px] bg-white/75" />
        <span className="text-xs uppercase tracking-[0.26em] font-semibold text-white/90">
          The Art of Automotive
        </span>
      </div>
    </div>
  );
});

PageTransitionCurtain.displayName = 'PageTransitionCurtain';
