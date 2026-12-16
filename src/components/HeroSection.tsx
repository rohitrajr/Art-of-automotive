import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Play } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AOA_IMAGES } from '../config/images';
import { SplitHeading } from './ui/SplitHeading';
import { SectionEyebrow, SparkleAccent } from './ui/AsteriskMark';
import { MagneticButton } from './ui/MagneticButton';
import { SmartImage } from './ui/SmartImage';
import { PresentedByBadge } from './ui/PresentedByBadge';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  ready: boolean;
  scrollVelocityRef: React.MutableRefObject<number>;
  turboActive?: boolean;
  liteMode?: boolean;
  onExploreClick: () => void;
  onWatchExperience: () => void;
}

/**
 * Hero: The Ultimate Reveal.
 * Features load mask reveals, pinned scroll car glide, proportional rotating wheel overlays,
 * headlight beam illumination over typography, liquid CTA button hover, and 1-second hover part callouts.
 */
export const HeroSection: React.FC<HeroSectionProps> = ({
  ready,
  scrollVelocityRef,
  turboActive = false,
  liteMode = false,
  onExploreClick,
  onWatchExperience,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingBlockRef = useRef<HTMLDivElement | null>(null);
  const beamRevealHeadingRef = useRef<HTMLDivElement | null>(null);
  const headlightConeRef = useRef<HTMLDivElement | null>(null);
  const carScrollTrackRef = useRef<HTMLDivElement | null>(null);
  const carParallaxRef = useRef<HTMLDivElement | null>(null);
  const frontWheelRef = useRef<SVGSVGElement | null>(null);
  const rearWheelRef = useRef<SVGSVGElement | null>(null);
  const trailPathsRef = useRef<(SVGPathElement | null)[]>([]);
  const speedLinesRef = useRef<SVGGElement | null>(null);
  const blurFilterRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);
  const hoverTimerRef = useRef<number>(0);

  const [showPartLabels, setShowPartLabels] = useState(false);

  // Initial load entrance animation after intro completes
  useEffect(() => {
    if (!ready) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const words = sectionRef.current?.querySelectorAll('.hero-word-anim');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.06,
            ease: 'power4.out',
            delay: 0.06,
          }
        );
      }

      gsap.fromTo(
        carScrollTrackRef.current,
        { x: 140, opacity: 0, scale: 0.96 },
        { x: 0, opacity: 1, scale: 1, duration: 1.15, ease: 'power3.out', delay: 0.14 }
      );

      trailPathsRef.current.forEach((pathEl, idx) => {
        if (!pathEl) return;
        const len = pathEl.getTotalLength();
        gsap.set(pathEl, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(pathEl, {
          strokeDashoffset: 0,
          duration: 1.25,
          delay: 0.2 + idx * 0.1,
          ease: 'power3.out',
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [ready]);

  // Desktop pinned scroll animation + velocity-reactive light trails
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const updateVelocityEffects = () => {
      const vel = Math.min(1, Math.abs(scrollVelocityRef.current) / 38);
      if (blurFilterRef.current && !liteMode) {
        blurFilterRef.current.setAttribute('stdDeviation', (6 + vel * 14).toFixed(1));
      }
      if (speedLinesRef.current) {
        speedLinesRef.current.style.opacity = (0.22 + vel * 0.72).toFixed(2);
        speedLinesRef.current.style.transform = `scaleX(${(1 + vel * 0.45).toFixed(3)})`;
      }
      rafId = requestAnimationFrame(updateVelocityEffects);
    };
    rafId = requestAnimationFrame(updateVelocityEffects);

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: '+=115%',
          scrub: 0.85,
          pin: true,
          anticipatePin: 1,
        },
      });

      tl.to(
        carScrollTrackRef.current,
        {
          x: '-38vw',
          scale: 1.07,
          ease: 'none',
        },
        0
      );

      tl.to(
        [frontWheelRef.current, rearWheelRef.current],
        {
          rotation: -720,
          transformOrigin: '50% 50%',
          ease: 'none',
        },
        0
      );

      tl.to(
        headingBlockRef.current,
        {
          scale: 0.92,
          opacity: 0.24,
          y: -30,
          ease: 'none',
        },
        0
      );

      tl.fromTo(
        headlightConeRef.current,
        { opacity: 0.08, scaleX: 0.45, scaleY: 0.6 },
        { opacity: 0.92, scaleX: 1.55, scaleY: 1.25, ease: 'none' },
        0
      );

      tl.fromTo(
        beamRevealHeadingRef.current,
        { clipPath: 'polygon(100% 25%, 100% 75%, 100% 75%, 100% 25%)', opacity: 0.1 },
        { clipPath: 'polygon(0% 0%, 100% 10%, 100% 90%, 0% 100%)', opacity: 1, ease: 'none' },
        0
      );

      tl.to(
        trailPathsRef.current,
        {
          x: -140,
          scaleX: 1.24,
          transformOrigin: 'right center',
          ease: 'none',
        },
        0
      );

      tl.to(
        scrollHintRef.current,
        { opacity: 0, y: 12, duration: 0.14, ease: 'none' },
        0
      );
    });

    const handleFirstScroll = () => {
      if (window.scrollY > 30 && scrollHintRef.current) {
        gsap.to(scrollHintRef.current, { opacity: 0, duration: 0.3 });
      }
      if (window.scrollY > 40) {
        setShowPartLabels(false);
      }
    };
    window.addEventListener('scroll', handleFirstScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(hoverTimerRef.current);
      window.removeEventListener('scroll', handleFirstScroll);
      mm.revert();
    };
  }, [scrollVelocityRef, liteMode]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      liteMode ||
      !carParallaxRef.current ||
      window.innerWidth < 1024 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(carParallaxRef.current, {
      x: nx * -26,
      y: ny * -14,
      rotateY: nx * 5,
      rotateX: ny * -3,
      duration: 0.6,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleMouseLeave = () => {
    if (!carParallaxRef.current) return;
    gsap.to(carParallaxRef.current, {
      x: 0,
      y: 0,
      rotateY: 0,
      rotateX: 0,
      duration: 0.7,
      ease: 'power3.out',
    });
  };

  const handleCarHoverEnter = () => {
    if (
      liteMode ||
      window.innerWidth < 1024 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setShowPartLabels(true);
    }, 950);
  };

  const handleCarHoverLeave = () => {
    window.clearTimeout(hoverTimerRef.current);
    setShowPartLabels(false);
  };

  const renderWheelOverlay = (
    ref: React.RefObject<SVGSVGElement | null>,
    positionClass: string
  ) => (
    <svg
      ref={ref}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`pointer-events-none absolute ${positionClass} opacity-65 mix-blend-screen`}
    >
      <circle
        cx="50"
        cy="50"
        r="42"
        stroke="rgba(244,81,22,0.45)"
        strokeWidth="1.5"
        strokeDasharray="10 14"
        fill="none"
      />
      {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
        <line
          key={deg}
          x1="50"
          y1="50"
          x2={50 + 38 * Math.cos((deg * Math.PI) / 180)}
          y2={50 + 38 * Math.sin((deg * Math.PI) / 180)}
          stroke="rgba(245,241,234,0.38)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
      <circle cx="50" cy="50" r="8" fill="rgba(244,81,22,0.75)" />
    </svg>
  );

  return (
    <section
      id="hero"
      ref={sectionRef}
      data-section-index="01"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[100svh] w-full overflow-hidden pt-24 pb-14 lg:pt-28 lg:pb-16 flex flex-col justify-center"
      style={{ perspective: '1200px' }}
    >
      {/* Subtle editorial curved SVG linework & sparkles */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 820"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
      >
        <path
          d="M-80 680C260 610 560 760 940 530C1190 380 1340 160 1510 110"
          stroke="#111111"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
        <circle
          cx="1090"
          cy="340"
          r="250"
          stroke="#111111"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
      </svg>

      <SparkleAccent
        size={14}
        className="hidden md:block absolute top-28 right-[16%] opacity-80 pointer-events-none"
      />
      <SparkleAccent
        size={10}
        className="hidden md:block absolute bottom-28 left-[45%] opacity-60 pointer-events-none"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12">
        {/* Centered Top Presentation Credit */}
        <div className="w-full flex justify-center mb-6 lg:mb-8">
          <PresentedByBadge variant="hero" ready={ready} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-6">
          {/* Left: Giant Stacked Typography + CTAs */}
          <div className="lg:col-span-6 relative z-20">
            <SectionEyebrow
              label="Luxury Automotive Studio"
              partIcon="headlight"
              className="mb-5"
            />

            <div className="relative">
              {/* Base heading layer */}
              <div ref={headingBlockRef}>
                <SplitHeading
                  as="h1"
                  wordClassName="split-word-inner hero-word-anim"
                  className="font-display font-extrabold text-[clamp(3rem,6.8vw,6.25rem)] leading-[0.89] tracking-[-0.045em] text-[#111111]"
                  lines={[
                    { tokens: [{ text: 'THE ART' }] },
                    { tokens: [{ text: 'OF AUTO-' }] },
                    { tokens: [{ text: 'MOTIVE.', accent: true }] },
                  ]}
                />
              </div>

              {/* Headlight-illuminated overlay revealed progressively on scroll */}
              <div
                ref={beamRevealHeadingRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden lg:block opacity-0"
              >
                <div className="font-display font-extrabold text-[clamp(3rem,6.8vw,6.25rem)] leading-[0.89] tracking-[-0.045em] text-[#F45116] drop-shadow-[0_0_24px_rgba(244,81,22,0.35)]">
                  <span className="block">THE ART</span>
                  <span className="block">OF AUTO-</span>
                  <span className="block">MOTIVE.</span>
                </div>
              </div>
            </div>

            <p className="mt-6 text-base sm:text-lg text-[#5C5852] max-w-md leading-relaxed">
              Where engineering meets emotion. We craft flagship vehicles and digital experiences with racing precision.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5">
              <MagneticButton
                type="button"
                liquid={!liteMode}
                onClick={onExploreClick}
                className="inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold shadow-[0_14px_30px_-10px_rgba(244,81,22,0.55)]"
              >
                <span>Explore Collection</span>
                <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowRight className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                </span>
              </MagneticButton>

              <MagneticButton
                type="button"
                onClick={onWatchExperience}
                className="inline-flex items-center gap-3 py-2 px-1 text-sm font-semibold text-[#111111] hover:text-[#F45116] transition-colors"
              >
                <span className="w-11 h-11 rounded-full border border-[#111111]/25 flex items-center justify-center hover:border-[#F45116] transition-colors">
                  <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                </span>
                <span>Watch Experience</span>
              </MagneticButton>
            </div>
          </div>

          {/* Right: Flagship Hypercar + Motion Trails + Hover Part Callout Labels */}
          <div className="lg:col-span-6 relative lg:-ml-16 xl:-ml-24">
            <div ref={carScrollTrackRef} className="relative w-full">
              <div
                ref={carParallaxRef}
                onMouseEnter={handleCarHoverEnter}
                onMouseLeave={handleCarHoverLeave}
                className="relative w-full aspect-[16/9] select-none"
              >
                {/* Headlight beam cone projecting leftward onto typography */}
                <div
                  ref={headlightConeRef}
                  aria-hidden="true"
                  className="pointer-events-none hidden lg:block absolute top-[35%] -left-[52%] w-[72%] h-[58%] origin-right opacity-10 mix-blend-screen"
                  style={{
                    background:
                      'radial-gradient(ellipse at 100% 50%, rgba(244,81,22,0.55) 0%, rgba(255,154,68,0.22) 38%, rgba(244,81,22,0) 75%)',
                    clipPath: 'polygon(100% 42%, 0% 5%, 0% 95%, 100% 58%)',
                    filter: 'blur(10px)',
                  }}
                />

                {/* Car Photo seamlessly blended into #F5F1EA ivory */}
                <div
                  className="relative w-full h-full overflow-hidden rounded-[28px]"
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 84% 78% at 50% 54%, #000 62%, transparent 98%)',
                    maskImage:
                      'radial-gradient(ellipse 84% 78% at 50% 54%, #000 62%, transparent 98%)',
                  }}
                >
                  <SmartImage
                    src={AOA_IMAGES.heroCar.src}
                    alt={AOA_IMAGES.heroCar.alt}
                    fallbackTitle="AOA Flagship Hypercar"
                    className="w-full h-full object-cover object-center grayscale contrast-[1.16] mix-blend-multiply"
                  />
                </div>

                {/* Hover Part Callout Labels (appear after 1s hover on hero car) */}
                {!liteMode && (
                  <div
                    aria-hidden="true"
                    className={`aoa-extra-anim pointer-events-none hidden lg:block absolute inset-0 transition-opacity duration-300 ${
                      showPartLabels ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <svg viewBox="0 0 900 506" className="w-full h-full">
                      {/* Engine callout */}
                      <g className={showPartLabels ? 'opacity-100' : 'opacity-0'}>
                        <circle cx="520" cy="242" r="5" fill="#F45116" />
                        <polyline points="520,242 548,140 608,140" stroke="#111111" strokeWidth="1.5" fill="none" />
                        <rect x="608" y="124" width="104" height="28" rx="14" fill="#111111" />
                        <text x="660" y="142" textAnchor="middle" fontSize="11" fontWeight="700" fill="#F5F1EA">
                          Engine · V12
                        </text>
                      </g>

                      {/* Aero callout */}
                      <g>
                        <circle cx="712" cy="186" r="5" fill="#F45116" />
                        <polyline points="712,186 735,105 776,105" stroke="#F45116" strokeWidth="1.5" fill="none" />
                        <rect x="776" y="89" width="96" height="28" rx="14" fill="#F45116" />
                        <text x="824" y="107" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">
                          Aero · 0.24 Cd
                        </text>
                      </g>

                      {/* Wheels callout */}
                      <g>
                        <circle cx="248" cy="316" r="5" fill="#F45116" />
                        <polyline points="248,316 196,398 134,398" stroke="#111111" strokeWidth="1.5" fill="none" />
                        <rect x="28" y="382" width="108" height="28" rx="14" fill="#111111" />
                        <text x="82" y="400" textAnchor="middle" fontSize="11" fontWeight="700" fill="#F5F1EA">
                          Wheels · 21&quot;
                        </text>
                      </g>
                    </svg>
                  </div>
                )}

                {/* Rotating Wheel Overlays synced to scroll distance */}
                {renderWheelOverlay(
                  frontWheelRef,
                  'left-[19.4%] top-[48.8%] w-[16.4%] aspect-square'
                )}
                {renderWheelOverlay(
                  rearWheelRef,
                  'left-[68.1%] top-[48.4%] w-[17.2%] aspect-square'
                )}

                {/* SVG Swirling Orange Motion-Blur Light Trails */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 900 506"
                  fill="none"
                  className={`pointer-events-none absolute -inset-6 w-[calc(100%+3rem)] h-[calc(100%+3rem)] transition-all duration-200 ${
                    turboActive ? 'mix-blend-screen brightness-125' : 'mix-blend-multiply sm:mix-blend-normal'
                  }`}
                >
                  <defs>
                    <linearGradient id="aoa-trail-grad-1" x1="0%" y1="50%" x2="100%" y2="20%">
                      <stop offset="0%" stopColor={turboActive ? '#FFFFFF' : '#F45116'} stopOpacity="0" />
                      <stop offset="35%" stopColor={turboActive ? '#FFF3E0' : '#F45116'} stopOpacity={turboActive ? '1' : '0.92'} />
                      <stop offset="72%" stopColor={turboActive ? '#FF9E5E' : '#FF8A3D'} stopOpacity={turboActive ? '1' : '0.95'} />
                      <stop offset="100%" stopColor="#F45116" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="aoa-trail-grad-2" x1="10%" y1="70%" x2="95%" y2="40%">
                      <stop offset="0%" stopColor="#F45116" stopOpacity="0" />
                      <stop offset="45%" stopColor={turboActive ? '#FFFFFF' : '#FF6B2B'} stopOpacity={turboActive ? '0.98' : '0.85'} />
                      <stop offset="100%" stopColor="#F45116" stopOpacity="0" />
                    </linearGradient>
                    <filter id="aoa-hero-blur" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur ref={blurFilterRef} stdDeviation="6" />
                    </filter>
                  </defs>

                  <g filter="url(#aoa-hero-blur)" opacity={turboActive ? '0.98' : '0.78'}>
                    <path
                      ref={(el) => {
                        trailPathsRef.current[0] = el;
                      }}
                      d="M95 322C210 370 430 390 645 318C770 276 850 206 892 146"
                      stroke="url(#aoa-trail-grad-1)"
                      strokeWidth={turboActive ? '16' : '12'}
                      strokeLinecap="round"
                    />
                    <path
                      ref={(el) => {
                        trailPathsRef.current[1] = el;
                      }}
                      d="M65 268C225 225 460 190 715 245C805 264 865 248 898 220"
                      stroke="url(#aoa-trail-grad-2)"
                      strokeWidth={turboActive ? '11' : '8'}
                      strokeLinecap="round"
                    />
                  </g>

                  <path
                    ref={(el) => {
                      trailPathsRef.current[2] = el;
                    }}
                    d="M115 326C250 368 470 375 680 302C780 266 845 205 888 152"
                    stroke="url(#aoa-trail-grad-1)"
                    strokeWidth={turboActive ? '3.8' : '2.6'}
                    strokeLinecap="round"
                  />
                  <path
                    ref={(el) => {
                      trailPathsRef.current[3] = el;
                    }}
                    d="M180 226C335 198 540 202 740 242C815 256 862 246 894 225"
                    stroke="url(#aoa-trail-grad-2)"
                    strokeWidth={turboActive ? '2.8' : '1.8'}
                    strokeLinecap="round"
                  />

                  <g
                    ref={speedLinesRef}
                    style={{ opacity: turboActive ? 0.95 : 0.28, transformOrigin: 'right center' }}
                  >
                    <line x1="650" y1="184" x2="880" y2="184" stroke={turboActive ? '#FFFFFF' : '#F45116'} strokeWidth={turboActive ? '2.2' : '1.4'} />
                    <line x1="590" y1="348" x2="875" y2="348" stroke={turboActive ? '#FFF3E0' : '#F45116'} strokeWidth={turboActive ? '1.8' : '1.2'} />
                    <line x1="690" y1="292" x2="890" y2="292" stroke={turboActive ? '#FF8A3D' : '#111111'} strokeOpacity={turboActive ? '0.9' : '0.28'} strokeWidth="1" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right edge vertical 01 / 03 indicator */}
      <div className="hidden lg:flex flex-col items-center gap-3 absolute right-8 top-1/2 -translate-y-1/2 z-20 select-none">
        <span className="font-mono-tabular text-xs font-bold text-[#111111]">01</span>
        <span className="font-mono-tabular text-[11px] text-[#5C5852]">03</span>
        <div className="w-[1px] h-14 bg-[#111111]/20 relative overflow-hidden">
          <div className="w-full h-1/2 bg-[#F45116]" />
        </div>
        <ArrowDown className="w-3.5 h-3.5 text-[#111111]/60" aria-hidden="true" />
      </div>

      {/* Bottom Scroll Down Mouse Indicator */}
      <div
        ref={scrollHintRef}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none select-none"
      >
        <div className="w-5 h-8 rounded-full border border-[#111111]/35 flex justify-center pt-1.5">
          <span className="w-1 h-1.5 rounded-full bg-[#F45116] animate-bounce" />
        </div>
        <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#5C5852]">
          Scroll to explore
        </span>
      </div>
    </section>
  );
};
