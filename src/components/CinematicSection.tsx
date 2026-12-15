import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AOA_IMAGES } from '../config/images';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { SmartImage } from './ui/SmartImage';

gsap.registerPlugin(ScrollTrigger);

interface CinematicSectionProps {
  scrollVelocityRef: React.MutableRefObject<number>;
  onThemeChange: (dark: boolean) => void;
}

/**
 * Full-viewport Cinematic Experience section:
 * Triggers global theme shift to #111111, tunnel-vision vignette & speed zoom,
 * sweeping orange light flare, and dual opposite-direction outlined marquees.
 */
export const CinematicSection: React.FC<CinematicSectionProps> = ({
  scrollVelocityRef,
  onThemeChange,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const flashlightMediaRef = useRef<HTMLDivElement | null>(null);
  const flashlightLayerRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const row1Ref = useRef<HTMLDivElement | null>(null);
  const row2Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Smooth theme inversion when entering / leaving Cinematic Experience
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 52%',
        end: 'bottom 48%',
        onEnter: () => onThemeChange(true),
        onEnterBack: () => onThemeChange(true),
        onLeave: () => onThemeChange(false),
        onLeaveBack: () => onThemeChange(false),
      });

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      const words = sectionRef.current?.querySelectorAll('.cinematic-word-anim');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { yPercent: 115, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.055,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 65%',
              once: true,
            },
          }
        );
      }

      // Tunnel-vision zoom + tightening vignette + orange light sweep on scroll
      gsap.fromTo(
        [mediaRef.current, flashlightMediaRef.current],
        { scale: 1.04 },
        {
          scale: 1.32,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        vignetteRef.current,
        { opacity: 0.45, scale: 1.15 },
        {
          opacity: 0.96,
          scale: 0.88,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top center',
            end: 'bottom center',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        sweepRef.current,
        { xPercent: -120, opacity: 0 },
        {
          xPercent: 140,
          opacity: 0.9,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 75%',
            end: 'bottom 25%',
            scrub: 0.7,
          },
        }
      );

      // Opposite-direction scroll-linked marquees
      gsap.fromTo(
        row1Ref.current,
        { xPercent: 0 },
        {
          xPercent: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        row2Ref.current,
        { xPercent: -22 },
        {
          xPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, sectionRef);

    let rafId = 0;
    const applyVelocitySkew = () => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const skew = Math.max(-5, Math.min(5, scrollVelocityRef.current * -0.09));
        if (row1Ref.current) row1Ref.current.style.transform = `skewY(${skew.toFixed(2)}deg)`;
        if (row2Ref.current) row2Ref.current.style.transform = `skewY(${(-skew).toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(applyVelocitySkew);
    };
    rafId = requestAnimationFrame(applyVelocitySkew);

    return () => {
      cancelAnimationFrame(rafId);
      onThemeChange(false);
      ctx.revert();
    };
  }, [onThemeChange, scrollVelocityRef]);

  const handleFlashlightMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      !flashlightLayerRef.current ||
      window.innerWidth < 1024 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    flashlightLayerRef.current.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
    flashlightLayerRef.current.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
    flashlightLayerRef.current.style.opacity = '1';
  };

  const handleFlashlightLeave = () => {
    if (flashlightLayerRef.current) {
      flashlightLayerRef.current.style.opacity = '0';
    }
  };

  const marqueeText = 'SPEED • DESIGN • POWER • FUTURE • SPEED • DESIGN • POWER • FUTURE • ';

  return (
    <section
      id="experience"
      ref={sectionRef}
      data-section-index="08"
      onMouseMove={handleFlashlightMove}
      onMouseLeave={handleFlashlightLeave}
      className="relative min-h-[100svh] py-28 lg:py-36 flex flex-col justify-between overflow-hidden bg-[#111111] text-[#F5F1EA]"
    >
      {/* Ken Burns + Scroll-Accelerated Tunnel Vision Visual */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div ref={mediaRef} className="w-full h-full will-change-transform">
          <SmartImage
            src={AOA_IMAGES.cinematic.src}
            alt={AOA_IMAGES.cinematic.alt}
            loading="lazy"
            fallbackTitle="Nocturnal Velocity"
            className="w-full h-full object-cover opacity-55 contrast-[1.15]"
          />
        </div>

        {/* Desktop Flashlight Cursor Reveal Layer */}
        <div
          ref={flashlightLayerRef}
          aria-hidden="true"
          className="hidden lg:block motion-reduce:hidden absolute inset-0 opacity-0 transition-opacity duration-300"
          style={{
            WebkitMaskImage:
              'radial-gradient(circle 250px at var(--spot-x, 50%) var(--spot-y, 50%), #000 0%, rgba(0,0,0,0.45) 45%, transparent 74%)',
            maskImage:
              'radial-gradient(circle 250px at var(--spot-x, 50%) var(--spot-y, 50%), #000 0%, rgba(0,0,0,0.45) 45%, transparent 74%)',
          }}
        >
          <div ref={flashlightMediaRef} className="w-full h-full will-change-transform">
            <SmartImage
              src={AOA_IMAGES.cinematic.src}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover brightness-[1.65] contrast-[1.2] saturate-[1.35]"
            />
          </div>
        </div>

        {/* Tightening Radial Vignette */}
        <div
          ref={vignetteRef}
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(17,17,17,0.12) 15%, rgba(17,17,17,0.72) 58%, rgba(17,17,17,0.98) 88%)',
          }}
        />

        {/* Sweeping Racing-Orange Light Streak */}
        <div
          ref={sweepRef}
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-[42vw] pointer-events-none mix-blend-screen"
          style={{
            background:
              'linear-gradient(105deg, transparent 0%, rgba(244,81,22,0.06) 35%, rgba(244,81,22,0.45) 50%, rgba(255,148,77,0.22) 56%, transparent 78%)',
            filter: 'blur(24px)',
          }}
        />
      </div>

      {/* Main Typographic Stage */}
      <div className="relative z-10 max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12 my-auto">
        <SectionEyebrow label="CINEMATIC EXPERIENCE" dark className="mb-6" />

        <SplitHeading
          as="h2"
          outlineToFill
          dark
          wordClassName="split-word-inner cinematic-word-anim"
          className="font-display font-extrabold text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.95] tracking-[-0.04em] text-[#F5F1EA] max-w-5xl"
          lines={[
            { tokens: [{ text: 'FEEL THE' }, { text: 'VELOCITY.', accent: true }] },
            { tokens: [{ text: 'OWN THE' }, { text: 'HORIZON.', accent: true }] },
          ]}
        />

        <p className="mt-7 text-base sm:text-lg text-[#F5F1EA]/75 max-w-xl leading-relaxed">
          When acoustic resonance, active aero, and human focus converge at midnight, physics turns into pure choreography.
        </p>
      </div>

      {/* Dual Opposite-Direction Giant Outlined Marquees */}
      <div className="relative z-10 mt-16 space-y-2 select-none pointer-events-none overflow-hidden">
        <div ref={row1Ref} className="whitespace-nowrap will-change-transform">
          <span className="font-display font-extrabold text-[clamp(3.2rem,7vw,6.4rem)] leading-none tracking-[-0.04em] text-outline-light">
            {marqueeText}
          </span>
        </div>
        <div ref={row2Ref} className="whitespace-nowrap will-change-transform">
          <span className="font-display font-extrabold text-[clamp(3.2rem,7vw,6.4rem)] leading-none tracking-[-0.04em] text-outline-orange">
            {marqueeText}
          </span>
        </div>
      </div>
    </section>
  );
};
