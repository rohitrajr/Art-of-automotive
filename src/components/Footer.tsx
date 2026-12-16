import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MagneticButton } from './ui/MagneticButton';
import { PresentedByBadge } from './ui/PresentedByBadge';
import { FooterNewsletterCard } from './footer/FooterNewsletterCard';
import { FooterSocialBays } from './footer/FooterSocialBays';
import { FooterPitCrewScene } from './footer/FooterPitCrewScene';

gsap.registerPlugin(ScrollTrigger);

interface FooterProps {
  liteMode?: boolean;
  scrollVelocityRef: React.MutableRefObject<number>;
  onNavigate: (sectionId: string) => void;
  onScrollTopRocket: () => void;
  onReachFooter?: () => void;
}

const FOOTER_LINKS = [
  { id: 'hero', label: 'Home' },
  { id: 'collection', label: 'Collection' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'play-zone', label: 'Play Zone' },
  { id: 'experience', label: 'Experience' },
  { id: 'about', label: 'About' },
];

const ODOMETER_STATS = [
  { label: 'Models Engineered', value: '42', suffix: '' },
  { label: 'Years of Heritage', value: '38', suffix: '' },
  { label: 'Km Driven', value: '128,450', suffix: '' },
  { label: 'Happy Clients', value: '1,940', suffix: '+' },
];

const NIGHT_STARS = [
  { x: 6, y: 8, r: 1.2 },
  { x: 14, y: 15, r: 1.5 },
  { x: 21, y: 6, r: 1.1 },
  { x: 28, y: 19, r: 1.4 },
  { x: 35, y: 9, r: 1.2 },
  { x: 43, y: 14, r: 1.6 },
  { x: 51, y: 7, r: 1.1 },
  { x: 58, y: 18, r: 1.4 },
  { x: 66, y: 10, r: 1.3 },
  { x: 74, y: 5, r: 1.5 },
  { x: 81, y: 16, r: 1.2 },
  { x: 89, y: 8, r: 1.6 },
  { x: 94, y: 14, r: 1.1 },
  { x: 18, y: 27, r: 1.1 },
  { x: 38, y: 25, r: 1.3 },
  { x: 62, y: 26, r: 1.1 },
  { x: 84, y: 24, r: 1.3 },
];

const SHUTTER_SLATS = [0, 1, 2, 3, 4, 5];
const CHECKER_CELLS = Array.from({ length: 36 }, (_, idx) => idx);
const SCRAMBLE_GLYPHS = 'AOA0123456789X';

const SIGNOFF_WORDS = [
  { text: 'Thanks', accent: false },
  { text: 'for', accent: false },
  { text: 'driving', accent: true },
  { text: 'with', accent: false },
  { text: 'us.', accent: false },
];

interface FooterNavLinkProps {
  label: string;
  href: string;
  reducedMotion: boolean;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

const FooterNavLink: React.FC<FooterNavLinkProps> = ({
  label,
  href,
  reducedMotion,
  onClick,
}) => {
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const [displayText, setDisplayText] = useState(label);
  const scrambleRafRef = useRef(0);

  useEffect(() => {
    setDisplayText(label);
    return () => cancelAnimationFrame(scrambleRafRef.current);
  }, [label]);

  const startScramble = () => {
    if (reducedMotion) return;
    cancelAnimationFrame(scrambleRafRef.current);
    const start = performance.now();
    const duration = 220;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const locked = Math.floor(t * label.length);
      let next = '';
      for (let i = 0; i < label.length; i++) {
        if (label[i] === ' ' || i < locked) {
          next += label[i];
        } else {
          next += SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        }
      }
      setDisplayText(next);
      if (t < 1) {
        scrambleRafRef.current = requestAnimationFrame(step);
      } else {
        setDisplayText(label);
      }
    };
    scrambleRafRef.current = requestAnimationFrame(step);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (reducedMotion || window.innerWidth < 1024 || !linkRef.current) return;
    const rect = linkRef.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    linkRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleMouseLeave = () => {
    if (linkRef.current) {
      linkRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    setDisplayText(label);
  };

  return (
    <a
      ref={linkRef}
      href={href}
      onClick={onClick}
      onMouseEnter={startScramble}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      data-cursor="interactive"
      className="footer-lit-target group relative inline-flex items-center gap-1.5 py-1.5 text-sm font-medium text-[#F5F1EA]/80 hover:text-white focus-visible:text-white transition-all duration-200 whitespace-nowrap"
    >
      <span>{displayText}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="w-3.5 h-3.5 text-[#F45116] -translate-x-1.5 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 transition-all duration-200"
      />
      {/* Twin skid-mark underline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-4 bottom-0.5 flex flex-col gap-[2px]"
      >
        <span className="h-[1.5px] w-full origin-left scale-x-0 bg-[#F45116] group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]" />
        <span className="h-[1px] w-4/5 origin-left scale-x-0 bg-[#F5F1EA]/45 group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-300 delay-75 ease-[cubic-bezier(0.16,1,0.3,1)]" />
      </span>
    </a>
  );
};

/**
 * Editorial Garage-at-Night Footer combining existing AOA SVG assembly,
 * Presented by ROHIT RAJ badge, Easter Egg Car & Journey Arrival space with:
 * - Rolling Garage Shutter reveal
 * - Neon "AOA" flicker & wet-floor mirror reflection
 * - Desktop Headlight Flashlight Cursor
 * - Parking-Bay Social Links & Refuel Newsletter
 * - Pit-Stop Crew wheel swap & Idle Exhaust Smoke car
 * - Odometer stats, Waving Checkered Band, Starry Sky + Shooting Star
 * - Spinning Wheel Logo, Back-to-Top Rocket Launch & Scroll Sign-Off
 */
export const Footer: React.FC<FooterProps> = ({
  liteMode = false,
  scrollVelocityRef,
  onNavigate,
  onScrollTopRocket,
  onReachFooter,
}) => {
  const footerRef = useRef<HTMLElement | null>(null);
  const garageRef = useRef<HTMLDivElement | null>(null);
  const garageFrameRef = useRef<HTMLDivElement | null>(null);
  const garageDoorRef = useRef<HTMLDivElement | null>(null);
  const headlightOverlayRef = useRef<HTMLDivElement | null>(null);
  const wheelLogoRef = useRef<SVGSVGElement | null>(null);

  const giantLogoRef = useRef<HTMLDivElement | null>(null);
  const neonWrapRef = useRef<HTMLDivElement | null>(null);
  const wordmarkPiecesRef = useRef<(SVGElement | null)[]>([]);
  const wordmarkFlashRef = useRef<SVGRectElement | null>(null);
  const reflectionRef = useRef<HTMLDivElement | null>(null);

  const odometerTriggerRef = useRef<HTMLDivElement | null>(null);
  const digitStripRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const flagTrackRef = useRef<HTMLDivElement | null>(null);
  const flagTlRef = useRef<gsap.core.Timeline | null>(null);
  const starRefs = useRef<(SVGCircleElement | null)[]>([]);
  const shootingStarRef = useRef<SVGLineElement | null>(null);
  const signOffRef = useRef<HTMLParagraphElement | null>(null);
  const rocketCarRef = useRef<SVGGElement | null>(null);
  const rocketFlameRef = useRef<SVGPolygonElement | null>(null);
  const easterCarRef = useRef<HTMLDivElement | null>(null);

  const onReachFooterRef = useRef(onReachFooter);
  const visibleRef = useRef(false);
  const pausedTlsRef = useRef<gsap.core.Animation[]>([]);

  const [carTriggered, setCarTriggered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    onReachFooterRef.current = onReachFooter;
  }, [onReachFooter]);

  useEffect(() => {
    const check = () => {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      setIsMobile(window.innerWidth < 768);
      setFinePointer(window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 1024);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, []);

  // Pause/Resume looping animations whenever footer enters/leaves viewport
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const isVis = Boolean(entry?.isIntersecting);
        visibleRef.current = isVis;
        pausedTlsRef.current.forEach((anim) => {
          if (isVis) anim.resume();
          else anim.pause();
        });
      },
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Refresh ScrollTrigger once fonts/images settle so footer triggers remain accurate
  useEffect(() => {
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
    }
  }, []);

  // Main GSAP + ScrollTrigger Setup (Garage Door, Neon Sign, Odometer, Checkered Band, Stars, Sign-Off, Easter Car)
  useEffect(() => {
    if (!footerRef.current) return;
    pausedTlsRef.current = [];

    const ctx = gsap.context(() => {
      // Trigger checkered-flag lap finish banner when reaching footer
      ScrollTrigger.create({
        trigger: footerRef.current,
        start: 'top 86%',
        onEnter: () => {
          onReachFooterRef.current?.();
        },
      });

      if (reducedMotion) return;

      // 1. GARAGE DOOR REVEAL (desktop shutter lift + rattle; mobile simple slide + fade)
      if (garageDoorRef.current && garageRef.current) {
        if (isMobile) {
          gsap.fromTo(
            garageDoorRef.current,
            { yPercent: 0, opacity: 1 },
            {
              yPercent: -102,
              opacity: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: garageRef.current,
                start: 'top 92%',
                end: 'top 42%',
                scrub: 0.4,
              },
            }
          );
        } else {
          gsap.fromTo(
            garageDoorRef.current,
            { yPercent: 0 },
            {
              yPercent: -104,
              ease: 'none',
              scrollTrigger: {
                trigger: garageRef.current,
                start: 'top 92%',
                end: 'top 34%',
                scrub: 0.5,
                onLeave: () => {
                  if (garageFrameRef.current) {
                    gsap.fromTo(
                      garageFrameRef.current,
                      { y: -2 },
                      { y: 0, duration: 0.24, ease: 'elastic.out(1.2, 0.3)' }
                    );
                  }
                },
              },
            }
          );
        }
      }

      // 2. GIANT AOA ASSEMBLY + NEON SIGN FLICKER & BREATHING GLOW + REFLECTION
      const pieces = wordmarkPiecesRef.current.filter(Boolean);
      const offsets = [
        { x: -70, y: 40, rotation: -12 },
        { x: 40, y: -55, rotation: 10 },
        { x: -50, y: 0, rotation: 0 },
        { x: 0, y: -65, rotation: -8 },
        { x: 0, y: 65, rotation: 8 },
        { x: 0, y: 0, rotation: 18 },
        { x: 55, y: 45, rotation: -10 },
        { x: 80, y: -45, rotation: 12 },
        { x: 45, y: 15, rotation: 0 },
      ];

      if (pieces.length > 0 && giantLogoRef.current) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: giantLogoRef.current,
            start: 'top 92%',
            once: true,
          },
        });

        pieces.forEach((piece, idx) => {
          const off = offsets[idx] || { x: 0, y: 30, rotation: 0 };
          tl.fromTo(
            piece,
            {
              x: off.x,
              y: off.y,
              rotation: off.rotation,
              opacity: 0,
              transformOrigin: 'center center',
            },
            {
              x: 0,
              y: 0,
              rotation: 0,
              opacity: 1,
              duration: 0.68,
              ease: 'back.out(1.25)',
            },
            idx * 0.04
          );
        });

        if (wordmarkFlashRef.current) {
          tl.fromTo(
            wordmarkFlashRef.current,
            { opacity: 0 },
            { opacity: 0.35, duration: 0.14, ease: 'power1.out' },
            '-=0.1'
          ).to(wordmarkFlashRef.current, { opacity: 0, duration: 0.32, ease: 'power2.out' });
        }

        // Neon flicker ignition into soft breathing orange glow (unless liteMode)
        if (!liteMode && neonWrapRef.current) {
          tl.to(neonWrapRef.current, { opacity: 0.38, duration: 0.06 })
            .to(neonWrapRef.current, { opacity: 1, duration: 0.06 })
            .to(neonWrapRef.current, { opacity: 0.28, duration: 0.05 })
            .to(neonWrapRef.current, {
              opacity: 1,
              filter: 'drop-shadow(0 0 18px rgba(244, 81, 22, 0.65))',
              duration: 0.25,
            });

          const breath = gsap.to(neonWrapRef.current, {
            filter: 'drop-shadow(0 0 28px rgba(244, 81, 22, 0.9))',
            opacity: 0.92,
            duration: 2.2,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            paused: true,
          });
          pausedTlsRef.current.push(breath);
          tl.call(() => {
            if (visibleRef.current) breath.resume();
          });
        }

        if (!liteMode && reflectionRef.current) {
          tl.fromTo(
            reflectionRef.current,
            { opacity: 0 },
            { opacity: 0.22, duration: 0.6, ease: 'power2.out' },
            '-=0.4'
          );
        }
      }

      // 7. ODOMETER STRIP (digit strips roll cleanly into place when scrolled into view)
      if (odometerTriggerRef.current) {
        const strips = digitStripRefs.current.filter(Boolean);
        if (strips.length > 0) {
          gsap.fromTo(
            strips,
            { yPercent: 0 },
            {
              yPercent: (_i, target) => {
                const digit = Number((target as HTMLElement).dataset.digit || 0);
                return -digit * 10;
              },
              duration: 1.25,
              stagger: 0.05,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: odometerTriggerRef.current,
                start: 'top 92%',
                once: true,
              },
            }
          );
        }
      }

      // 8. CHECKERED FLAG BAND (gently waving pattern, paused outside viewport)
      if (flagTrackRef.current && !liteMode) {
        const flagTl = gsap.timeline({ repeat: -1, yoyo: true, paused: true });
        flagTl.fromTo(
          flagTrackRef.current,
          { xPercent: -2, skewX: -4 },
          { xPercent: 0, skewX: 4, duration: 2.4, ease: 'sine.inOut' }
        );
        flagTlRef.current = flagTl;
        pausedTlsRef.current.push(flagTl);
        if (visibleRef.current) flagTl.resume();
      }

      // 10. STARRY NIGHT SKY (twinkling stars + shooting star every ~9s on desktop)
      if (!liteMode) {
        const stars = starRefs.current.filter(Boolean);
        if (stars.length > 0) {
          const starsTl = gsap.to(stars, {
            opacity: 0.18,
            duration: 1.6,
            stagger: { each: 0.14, from: 'random', repeat: -1, yoyo: true },
            ease: 'sine.inOut',
            paused: true,
          });
          pausedTlsRef.current.push(starsTl);
          if (visibleRef.current) starsTl.resume();
        }

        if (!isMobile && shootingStarRef.current) {
          const shootTl = gsap.timeline({
            repeat: -1,
            repeatDelay: 8.5,
            delay: 1.5,
            paused: true,
          });
          shootTl.fromTo(
            shootingStarRef.current,
            { x: -120, y: -30, opacity: 0 },
            { x: 240, y: 110, opacity: 0.95, duration: 0.45, ease: 'power1.in' }
          ).to(shootingStarRef.current, { opacity: 0, duration: 0.25, ease: 'power1.out' });
          pausedTlsRef.current.push(shootTl);
          if (visibleRef.current) shootTl.resume();
        }
      }

      // 13. SCROLL-LINKED SIGN-OFF TEXT ("Thanks for driving with us.")
      if (signOffRef.current) {
        const chars = signOffRef.current.querySelectorAll('.signoff-char');
        if (chars.length > 0) {
          gsap.fromTo(
            chars,
            { opacity: 0.15, y: 6 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.025,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: signOffRef.current,
                start: 'top 98%',
                end: 'bottom 96%',
                scrub: 0.35,
              },
            }
          );
        }
      }

      // Preserved Easter Egg Car driving across once at the bottom
      if (!liteMode) {
        ScrollTrigger.create({
          trigger: footerRef.current,
          start: 'bottom 108%',
          once: true,
          onEnter: () => {
            setCarTriggered(true);
            if (easterCarRef.current) {
              gsap.fromTo(
                easterCarRef.current,
                { x: '-12vw', opacity: 1 },
                {
                  x: '112vw',
                  duration: 2.35,
                  ease: 'power2.inOut',
                }
              );
            }
          },
        });
      }
    }, footerRef);

    return () => ctx.revert();
  }, [liteMode, isMobile, reducedMotion]);

  // 14. WHEEL LOGO (spins with scroll velocity & ratchets to rest) + 3. HEADLIGHT CURSOR RAF (viewport-gated)
  const targetHlRef = useRef({ x: 50, y: 50, active: false });

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let wheelAngle = 0;
    let currentVel = 0;
    let curHlX = 50;
    let curHlY = 50;

    const tick = () => {
      if (visibleRef.current) {
        // Spin footer wheel with Lenis scroll velocity + ratcheting detent settle when stopping
        const rawV = scrollVelocityRef.current;
        currentVel += (rawV - currentVel) * 0.18;

        if (Math.abs(currentVel) > 0.35) {
          wheelAngle = (wheelAngle + currentVel * 0.52) % 360;
        } else {
          // Subtle 15-deg spoke ratchet settle when scrolling stops
          const nearestDetent = Math.round(wheelAngle / 15) * 15;
          wheelAngle += (nearestDetent - wheelAngle) * 0.22;
        }

        if (wheelLogoRef.current) {
          wheelLogoRef.current.style.transform = `rotate(${wheelAngle.toFixed(1)}deg)`;
        }

        // Smooth Headlight cone interpolation on desktop
        if (finePointer && !liteMode && headlightOverlayRef.current) {
          curHlX += (targetHlRef.current.x - curHlX) * 0.2;
          curHlY += (targetHlRef.current.y - curHlY) * 0.2;
          headlightOverlayRef.current.style.setProperty('--hl-x', `${curHlX.toFixed(1)}%`);
          headlightOverlayRef.current.style.setProperty('--hl-y', `${curHlY.toFixed(1)}%`);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, finePointer, liteMode, scrollVelocityRef]);

  const handleGarageMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!finePointer || liteMode || reducedMotion || !garageRef.current) return;
      const rect = garageRef.current.getBoundingClientRect();
      targetHlRef.current.x = ((e.clientX - rect.left) / rect.width) * 100;
      targetHlRef.current.y = ((e.clientY - rect.top) / rect.height) * 100;
      targetHlRef.current.active = true;
      if (headlightOverlayRef.current) {
        headlightOverlayRef.current.style.opacity = '1';
      }
    },
    [finePointer, liteMode, reducedMotion]
  );

  const handleGarageMouseLeave = useCallback(() => {
    targetHlRef.current.active = false;
    if (headlightOverlayRef.current) {
      headlightOverlayRef.current.style.opacity = '0';
    }
  }, []);

  const handleFlagSpeedHover = (speedUp: boolean) => {
    if (!flagTlRef.current || reducedMotion || liteMode) return;
    gsap.to(flagTlRef.current, {
      timeScale: speedUp ? 3.4 : 1,
      duration: 0.28,
      ease: 'power2.out',
    });
  };

  // 12. BACK-TO-TOP LAUNCH (rocket car shoots upward + flame trail + scrolls to top + shockwave)
  const handleBackToTopClick = () => {
    if (!reducedMotion && !liteMode && rocketCarRef.current) {
      gsap.killTweensOf([rocketCarRef.current, rocketFlameRef.current]);
      const tl = gsap.timeline({
        onComplete: () => {
          if (rocketCarRef.current) gsap.set(rocketCarRef.current, { y: 0, opacity: 1 });
          if (rocketFlameRef.current) gsap.set(rocketFlameRef.current, { opacity: 0.35, scaleY: 1 });
        },
      });
      tl.to(rocketFlameRef.current, { opacity: 1, scaleY: 2.4, duration: 0.12 }, 0).to(
        rocketCarRef.current,
        { y: -120, opacity: 0, duration: 0.48, ease: 'power3.in' },
        0.04
      );
    }
    onScrollTopRocket();
  };

  let stripCursor = 0;

  return (
    <footer
      id="footer"
      ref={footerRef}
      data-section-index="11"
      className="relative pt-44 sm:pt-52 overflow-x-clip bg-transparent"
    >
      {/* DARK NIGHT GARAGE CONTAINER (#111111) */}
      <div
        id="footer-garage"
        ref={garageRef}
        onMouseMove={handleGarageMouseMove}
        onMouseLeave={handleGarageMouseLeave}
        className="relative rounded-t-[32px] bg-[#111111] text-[#F5F1EA] overflow-hidden border-t border-white/15 shadow-[0_-24px_80px_-20px_rgba(17,17,17,0.45)]"
      >
        {/* 10. STARRY NIGHT SKY + SHOOTING STAR + ORANGE HORIZON GLOW */}
        {!liteMode && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMin slice" className="w-full h-[65%] opacity-85">
              {NIGHT_STARS.map((st, idx) => (
                <circle
                  key={idx}
                  ref={(el) => {
                    starRefs.current[idx] = el;
                  }}
                  cx={st.x * 10}
                  cy={st.y * 8}
                  r={st.r}
                  fill={idx % 5 === 0 ? '#F45116' : '#F5F1EA'}
                  opacity="0.7"
                />
              ))}
              {!isMobile && !reducedMotion && (
                <line
                  ref={shootingStarRef}
                  x1="140"
                  y1="30"
                  x2="210"
                  y2="62"
                  stroke="#F45116"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0"
                />
              )}
            </svg>
            <div
              className="absolute inset-x-0 bottom-0 h-44"
              style={{
                background:
                  'radial-gradient(ellipse 75% 80% at 50% 100%, rgba(244,81,22,0.22) 0%, rgba(244,81,22,0.06) 55%, transparent 85%)',
              }}
            />
          </div>
        )}

        {/* 3. HEADLIGHT FLASHLIGHT CONE OVERLAY (Desktop, pointer: fine, !liteMode) */}
        {finePointer && !liteMode && !reducedMotion && (
          <div
            ref={headlightOverlayRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300"
            style={{
              background:
                'radial-gradient(320px circle at var(--hl-x, 50%) var(--hl-y, 50%), rgba(245, 241, 234, 0.14) 0%, rgba(244, 81, 22, 0.09) 38%, transparent 72%)',
            }}
          />
        )}

        {/* 1. ROLLING GARAGE DOOR SHUTTER OVERLAY (scrubs upward cleanly) */}
        {!reducedMotion && (
          <div
            ref={garageDoorRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex flex-col bg-[#161513] border-b-4 border-[#F45116]"
          >
            {SHUTTER_SLATS.map((slat) => (
              <div
                key={slat}
                className="flex-1 w-full border-b border-white/10 bg-gradient-to-b from-[#1E1C19] via-[#171614] to-[#111111] flex items-center justify-center"
              >
                <span className="w-3/4 h-[1px] bg-white/5" />
              </div>
            ))}
            <div className="h-5 w-full bg-[#111111] flex items-center justify-center gap-3 border-t border-[#F45116]/60">
              <span className="w-12 h-1 rounded-full bg-[#F45116]" />
              <span className="font-mono-tabular text-[9px] font-bold uppercase tracking-[0.22em] text-[#F5F1EA]/55">
                AOA NIGHT GARAGE · BAY 01
              </span>
              <span className="w-12 h-1 rounded-full bg-[#F45116]" />
            </div>
          </div>
        )}

        {/* GARAGE INTERIOR CONTENT */}
        <div
          ref={garageFrameRef}
          className="relative z-20 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-8"
        >
          {/* Top Row: Brand + Wheel Logo (14) + Link Hover Effects (11) */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-8 border-b border-white/10">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('hero');
              }}
              data-cursor="interactive"
              className="inline-flex items-center gap-3 text-[#F5F1EA] whitespace-nowrap shrink-0 group"
            >
              {/* 14. WHEEL LOGO spinning with scroll velocity */}
              <svg
                ref={wheelLogoRef}
                width="34"
                height="34"
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="shrink-0 will-change-transform"
              >
                <circle cx="18" cy="18" r="15" fill="#181715" stroke="#F45116" strokeWidth="2.5" />
                <circle cx="18" cy="18" r="10.5" stroke="#F5F1EA" strokeOpacity="0.45" strokeWidth="1.2" />
                <line x1="18" y1="7" x2="18" y2="29" stroke="#F5F1EA" strokeWidth="1.6" />
                <line x1="8.5" y1="12.5" x2="27.5" y2="23.5" stroke="#F5F1EA" strokeWidth="1.6" />
                <line x1="8.5" y1="23.5" x2="27.5" y2="12.5" stroke="#F5F1EA" strokeWidth="1.6" />
                <circle cx="18" cy="18" r="3.4" fill="#F45116" />
              </svg>

              <div>
                <span className="font-display text-base sm:text-lg font-bold tracking-tight block">
                  The Art of Automotive
                </span>
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[#F5F1EA]/55 block">
                  Night Garage · Atelier Division
                </span>
              </div>
            </a>

            <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {FOOTER_LINKS.map((link) => (
                <FooterNavLink
                  key={link.id}
                  label={link.label}
                  href={`#${link.id}`}
                  reducedMotion={reducedMotion}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(link.id);
                  }}
                />
              ))}
            </nav>
          </div>

          {/* Middle Interactive Garage Grid: Refuel Newsletter (5) + Social Parking Bays (4) + Odometer Strip (7) */}
          <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start border-b border-white/10">
            <div className="lg:col-span-5">
              <FooterNewsletterCard liteMode={liteMode} reducedMotion={reducedMotion} />
            </div>

            <div className="lg:col-span-7 flex flex-col gap-6">
              <FooterSocialBays reducedMotion={reducedMotion} />

              {/* 7. ODOMETER STRIP */}
              <div
                ref={odometerTriggerRef}
                className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-white/10"
              >
                {ODOMETER_STATS.map((stat) => {
                  const chars = stat.value.split('');
                  return (
                    <div key={stat.label}>
                      <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#F5F1EA] flex items-baseline">
                        {chars.map((ch, idx) => {
                          if (!/\d/.test(ch)) {
                            return (
                              <span key={idx} className="text-[#F45116] mx-[1px]">
                                {ch}
                              </span>
                            );
                          }
                          const digit = Number(ch);
                          if (reducedMotion) {
                            return <span key={idx}>{digit}</span>;
                          }
                          const stripIdx = stripCursor++;
                          return (
                            <span
                              key={idx}
                              className="inline-block h-[1.15em] overflow-hidden align-top leading-[1.15em]"
                            >
                              <span
                                ref={(el) => {
                                  digitStripRefs.current[stripIdx] = el;
                                }}
                                data-digit={digit}
                                className="inline-flex flex-col will-change-transform"
                              >
                                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                                  <span key={d} className="block h-[1.15em] leading-[1.15em]">
                                    {d}
                                  </span>
                                ))}
                              </span>
                            </span>
                          );
                        })}
                        {stat.suffix && <span className="text-[#F45116] ml-0.5">{stat.suffix}</span>}
                      </div>
                      <span className="mt-1 block text-[11px] font-medium text-[#F5F1EA]/65">
                        {stat.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Centered Bold Presentation Credit + 12. Back to Top Rocket Launch */}
          <div className="py-7 flex flex-col md:flex-row items-center justify-between gap-6 border-b border-white/10">
            <div className="hidden md:block w-36" aria-hidden="true" />
            <PresentedByBadge variant="footer" />

            <div className="relative flex justify-end md:w-40">
              <MagneticButton
                type="button"
                liquid={!liteMode}
                onClick={handleBackToTopClick}
                className="relative inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#1C1B19] border border-white/20 text-xs font-semibold text-[#F5F1EA] hover:bg-[#F45116] hover:border-[#F45116] hover:text-white transition-colors"
              >
                <svg
                  width="18"
                  height="22"
                  viewBox="0 0 18 22"
                  fill="none"
                  aria-hidden="true"
                  className="overflow-visible"
                >
                  <g ref={rocketCarRef}>
                    {/* Flame trail */}
                    <polygon
                      ref={rocketFlameRef}
                      points="6,16 9,22 12,16"
                      fill="#F45116"
                      opacity="0.35"
                    />
                    {/* Vertical Rocket Car */}
                    <path
                      d="M9 1 L13 7 V15 H5 V7 Z"
                      fill="#F5F1EA"
                      stroke="#F45116"
                      strokeWidth="1.2"
                    />
                    <circle cx="9" cy="8.5" r="1.6" fill="#F45116" />
                  </g>
                </svg>
                <span>Back to Top</span>
                <ArrowUp className="w-3.5 h-3.5 text-[#F45116] group-hover:text-white" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>

          {/* 2. GIANT ASSEMBLING NEON AOA SIGN + WET FLOOR REFLECTION */}
          <div
            ref={giantLogoRef}
            aria-hidden="true"
            className="mt-8 select-none overflow-hidden flex flex-col items-center"
          >
            <div ref={neonWrapRef} className="w-full max-w-[820px] will-change-[transform,opacity,filter]">
              <svg viewBox="0 0 900 220" fill="none" className="w-full h-auto block">
                {/* First A (3 modular pieces) */}
                <polygon
                  ref={(el) => {
                    wordmarkPiecesRef.current[0] = el;
                  }}
                  points="40,210 128,12 176,12 100,210"
                  fill="#F5F1EA"
                />
                <polygon
                  ref={(el) => {
                    wordmarkPiecesRef.current[1] = el;
                  }}
                  points="132,12 182,12 266,210 206,210"
                  fill="#F5F1EA"
                />
                <rect
                  ref={(el) => {
                    wordmarkPiecesRef.current[2] = el;
                  }}
                  x="98"
                  y="136"
                  width="110"
                  height="32"
                  rx="4"
                  fill="#F5F1EA"
                />

                {/* Center O (upper arc, lower arc, inner glowing orange ring) */}
                <path
                  ref={(el) => {
                    wordmarkPiecesRef.current[3] = el;
                  }}
                  d="M326,112 A116,98 0 0,1 558,112 L504,112 A62,52 0 0,0 380,112 Z"
                  fill="#F5F1EA"
                />
                <path
                  ref={(el) => {
                    wordmarkPiecesRef.current[4] = el;
                  }}
                  d="M558,112 A116,98 0 0,1 326,112 L380,112 A62,52 0 0,0 504,112 Z"
                  fill="#F5F1EA"
                />
                <circle
                  ref={(el) => {
                    wordmarkPiecesRef.current[5] = el;
                  }}
                  cx="442"
                  cy="112"
                  r="28"
                  stroke="#F45116"
                  strokeWidth="12"
                />

                {/* Final A (Racing Orange neon bar) */}
                <polygon
                  ref={(el) => {
                    wordmarkPiecesRef.current[6] = el;
                  }}
                  points="612,210 700,12 748,12 672,210"
                  fill="#F45116"
                />
                <polygon
                  ref={(el) => {
                    wordmarkPiecesRef.current[7] = el;
                  }}
                  points="704,12 754,12 838,210 778,210"
                  fill="#F45116"
                />
                <rect
                  ref={(el) => {
                    wordmarkPiecesRef.current[8] = el;
                  }}
                  x="670"
                  y="136"
                  width="110"
                  height="32"
                  rx="4"
                  fill="#F45116"
                />

                {/* Neon ignition flash overlay */}
                <rect
                  ref={wordmarkFlashRef}
                  x="0"
                  y="0"
                  width="900"
                  height="220"
                  rx="20"
                  fill="#F45116"
                  opacity="0"
                />
              </svg>
            </div>

            {/* Mirrored Wet Garage Floor Reflection */}
            {!liteMode && (
              <div
                ref={reflectionRef}
                className="w-full max-w-[820px] h-14 overflow-hidden opacity-20"
                style={{
                  transform: 'scaleY(-1)',
                  filter: 'blur(4px)',
                  WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent 90%)',
                  maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent 90%)',
                }}
              >
                <svg viewBox="0 0 900 220" fill="none" className="w-full h-auto block -mt-6">
                  <polygon points="40,210 128,12 176,12 100,210" fill="#F45116" fillOpacity="0.4" />
                  <polygon points="132,12 182,12 266,210 206,210" fill="#F45116" fillOpacity="0.4" />
                  <path d="M558,112 A116,98 0 0,1 326,112 L380,112 A62,52 0 0,0 504,112 Z" fill="#F5F1EA" fillOpacity="0.4" />
                  <polygon points="612,210 700,12 748,12 672,210" fill="#F45116" fillOpacity="0.85" />
                  <polygon points="704,12 754,12 838,210 778,210" fill="#F45116" fillOpacity="0.85" />
                </svg>
              </div>
            )}
          </div>

          {/* 6. PIT-STOP CREW & 9. IDLE EXHAUST SMOKE CAR */}
          <FooterPitCrewScene
            visibleRef={visibleRef}
            liteMode={liteMode}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
          />

          {/* 8. WAVING CHECKERED FLAG BAND */}
          <div
            onMouseEnter={() => handleFlagSpeedHover(true)}
            onMouseLeave={() => handleFlagSpeedHover(false)}
            aria-hidden="true"
            className="mt-4 h-4 w-full rounded-full overflow-hidden border border-white/15 bg-[#111111]"
          >
            <div ref={flagTrackRef} className="w-[108%] h-full grid grid-cols-18 grid-rows-2 will-change-transform">
              {CHECKER_CELLS.map((idx) => {
                const row = Math.floor(idx / 18);
                const col = idx % 18;
                const isLight = (row + col) % 2 === 0;
                return (
                  <span
                    key={idx}
                    className={isLight ? 'bg-[#F5F1EA]/90' : 'bg-[#111111]'}
                  />
                );
              })}
            </div>
          </div>

          {/* 13. SCROLL-LINKED SIGN-OFF TEXT + COPYRIGHT LINE */}
          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
            <p
              ref={signOffRef}
              className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#F5F1EA]"
            >
              {SIGNOFF_WORDS.map((word, wIdx) => (
                <React.Fragment key={wIdx}>
                  <span className={word.accent ? 'text-[#F45116]' : ''}>
                    {word.text.split('').map((ch, cIdx) => (
                      <span
                        key={cIdx}
                        className="signoff-char inline-block will-change-[transform,opacity]"
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                  {wIdx < SIGNOFF_WORDS.length - 1 ? ' ' : ''}
                </React.Fragment>
              ))}
            </p>

            <p className="text-xs text-[#F5F1EA]/65">
              © {new Date().getFullYear()} THE ART OF AUTOMOTIVE (AOA) · Presented by{' '}
              <strong className="font-bold text-[#F5F1EA]">ROHIT RAJ</strong>. Engineered for speed and design precision.
            </p>
          </div>
        </div>
      </div>

      {/* Preserved Easter Egg Car driving across bottom once */}
      {!liteMode && !reducedMotion && (
        <div
          ref={easterCarRef}
          aria-hidden="true"
          className={`pointer-events-none fixed bottom-3 left-0 z-40 transition-opacity duration-200 ${
            carTriggered ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ transform: 'translateX(-12vw)' }}
        >
          <svg width="76" height="28" viewBox="0 0 76 28" fill="none">
            <line x1="-38" y1="16" x2="8" y2="16" stroke="#F45116" strokeWidth="3" strokeLinecap="round" />
            <path
              d="M4 19 L10 12 L26 6 L46 6 L63 12 L72 16 L70 20 H6 Z"
              fill="#111111"
              stroke="#F5F1EA"
              strokeWidth="1"
            />
            <circle cx="19" cy="20" r="4.5" fill="#111111" stroke="#F45116" strokeWidth="1.5" />
            <circle cx="57" cy="20" r="4.5" fill="#111111" stroke="#F45116" strokeWidth="1.5" />
          </svg>
        </div>
      )}
    </footer>
  );
};
