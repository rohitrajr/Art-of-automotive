import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { RotateCcw } from 'lucide-react';
import { buildRoadGeometry, type RouteChoice } from './journey/roadGeometry';
import {
  JourneyCarSvg,
  JourneyDriverSvg,
  RoadSceneryProp,
  type JourneyCarRefs,
  type JourneyDriverRefs,
} from './journey/JourneyAssets';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

interface TheJourneyProps {
  ready: boolean;
  skipped: boolean;
  scrollVelocityRef: React.MutableRefObject<number>;
  turboActive: boolean;
  onReplayScrollTop: () => void;
}

const DUST_PARTICLES = Array.from({ length: 6 }, (_, i) => i);

/**
 * Full-page background scroll storytelling experience ("THE JOURNEY").
 * Sits behind page sections (z-[2]) with interactive fork signpost, milestone pins,
 * Scene 1 start ignition, Scene 2 winding road + roundabout + loop-the-loop, and Scene 3 arrival juice drink.
 */
export const TheJourney: React.FC<TheJourneyProps> = ({
  ready,
  skipped,
  scrollVelocityRef,
  turboActive,
  onReplayScrollTop,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const activePathRef = useRef<SVGPathElement | null>(null);
  const tireTrackRef = useRef<SVGPathElement | null>(null);
  const dustRefs = useRef<(SVGCircleElement | null)[]>([]);
  const hudBadgeRef = useRef<HTMLDivElement | null>(null);
  const hudSpeedRef = useRef<HTMLSpanElement | null>(null);
  const hudGearRef = useRef<HTMLSpanElement | null>(null);
  const hudKmRef = useRef<HTMLSpanElement | null>(null);
  const hudRpmNeedleRef = useRef<SVGLineElement | null>(null);
  const skyMorningRef = useRef<HTMLDivElement | null>(null);
  const skySunsetRef = useRef<HTMLDivElement | null>(null);

  // Separate refs for car & driver layered inline SVGs
  const carGroupRef = useRef<SVGGElement | null>(null);
  const bodyRef = useRef<SVGGElement | null>(null);
  const doorRef = useRef<SVGGElement | null>(null);
  const headlightsRef = useRef<SVGGElement | null>(null);
  const taillightsRef = useRef<SVGGElement | null>(null);
  const exhaustGroupRef = useRef<SVGGElement | null>(null);
  const wheelsRef = useRef<(SVGGElement | null)[]>([]);
  const speedLinesRef = useRef<SVGGElement | null>(null);

  const driverGroupRef = useRef<SVGGElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const torsoRef = useRef<SVGGElement | null>(null);
  const leftArmRef = useRef<SVGGElement | null>(null);
  const rightArmRef = useRef<SVGGElement | null>(null);
  const leftLegRef = useRef<SVGGElement | null>(null);
  const rightLegRef = useRef<SVGGElement | null>(null);
  const bottleGroupRef = useRef<SVGGElement | null>(null);
  const liquidLevelRef = useRef<SVGRectElement | null>(null);
  const bubblesGroupRef = useRef<SVGGElement | null>(null);
  const mistGroupRef = useRef<SVGGElement | null>(null);
  const ahhBubbleRef = useRef<SVGGElement | null>(null);
  const footprintRefs = useRef<(SVGEllipseElement | null)[]>([]);

  const carRefs: JourneyCarRefs = useMemo(
    () => ({
      carGroupRef,
      bodyRef,
      doorRef,
      headlightsRef,
      taillightsRef,
      exhaustGroupRef,
      wheelsRef,
      speedLinesRef,
    }),
    []
  );

  const driverRefs: JourneyDriverRefs = useMemo(
    () => ({
      driverGroupRef,
      headRef,
      torsoRef,
      leftArmRef,
      rightArmRef,
      leftLegRef,
      rightLegRef,
      bottleGroupRef,
      liquidLevelRef,
      bubblesGroupRef,
      mistGroupRef,
      ahhBubbleRef,
    }),
    []
  );

  const [docDims, setDocDims] = useState<{
    width: number;
    height: number;
    parkY?: number;
  }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof document !== 'undefined' ? Math.max(4800, document.documentElement.scrollHeight) : 6400,
    parkY: undefined,
  });
  const [routeChoice, setRouteChoice] = useState<RouteChoice>('scenic');
  const [activeMilestoneIdx, setActiveMilestoneIdx] = useState(-1);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const [hudEngineOn, setHudEngineOn] = useState(false);
  const [journeyComplete, setJourneyComplete] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const progressRef = useRef(0);
  const scene1PlayedRef = useRef(false);
  const scene3PlayedRef = useRef(false);
  const scene3CtxRef = useRef<gsap.Context | null>(null);
  const prevScrollDirRef = useRef(1);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  // Dynamically regenerate SVG road dimensions via ResizeObserver
  useEffect(() => {
    if (skipped) return;
    let rafTimer = 0;

    const measure = () => {
      const w = document.documentElement.clientWidth || window.innerWidth;
      const h = Math.max(document.documentElement.scrollHeight, window.innerHeight * 4);
      const garageEl = document.getElementById('footer-garage');
      const parkY = garageEl
        ? Math.round(garageEl.getBoundingClientRect().top + window.scrollY - 68)
        : undefined;
      setDocDims((prev) =>
        Math.abs(prev.width - w) > 8 ||
        Math.abs(prev.height - h) > 24 ||
        Math.abs((prev.parkY ?? 0) - (parkY ?? 0)) > 16
          ? { width: w, height: h, parkY }
          : prev
      );
    };

    measure();
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafTimer);
      rafTimer = requestAnimationFrame(measure);
    });
    ro.observe(document.body);
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      cancelAnimationFrame(rafTimer);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [skipped]);

  const isMobile = docDims.width < 1024;
  const roadGeo = useMemo(
    () => buildRoadGeometry(docDims.width, docDims.height, isMobile, docDims.parkY),
    [docDims.width, docDims.height, isMobile, docDims.parkY]
  );

  // Keyboard Fork Selection (ArrowLeft = Scenic, ArrowRight = Speed)
  useEffect(() => {
    if (skipped) return;
    const handleForkKeys = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (e.key === 'ArrowLeft') setRouteChoice('scenic');
      if (e.key === 'ArrowRight') setRouteChoice('speed');
    };
    window.addEventListener('keydown', handleForkKeys);
    return () => window.removeEventListener('keydown', handleForkKeys);
  }, [skipped]);

  // SCENE 1: Start timeline (plays once on load after preloader finishes)
  useEffect(() => {
    if (!ready || skipped || reducedMotion || scene1PlayedRef.current) return;
    scene1PlayedRef.current = true;

    const startPt = activePathRef.current?.getPointAtLength(0) || {
      x: isMobile ? roadGeo.width * 0.76 : roadGeo.width * 0.83,
      y: isMobile ? 420 : 470,
    };

    const ctx = gsap.context(() => {
      // Reset states cleanly for Scene 1
      gsap.set(driverGroupRef.current, {
        x: startPt.x - 105,
        y: startPt.y + 8,
        opacity: 1,
        scale: 1,
      });
      gsap.set(doorRef.current, { rotation: 0 });
      gsap.set(headlightsRef.current, { opacity: 0 });
      gsap.set(exhaustGroupRef.current, { opacity: 0, scale: 0.4, x: 0 });
      gsap.set(bottleGroupRef.current, { opacity: 0 });
      gsap.set(ahhBubbleRef.current, { opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setShowScrollHint(true);
        },
      });

      // Driver walks from left toward parked car door
      tl.to(driverGroupRef.current, {
        x: startPt.x - 10,
        y: startPt.y - 18,
        duration: 1.05,
        ease: 'power2.out',
      });
      tl.to(
        [leftLegRef.current, rightLegRef.current],
        {
          rotation: (idx) => (idx === 0 ? 22 : -22),
          duration: 0.2,
          repeat: 4,
          yoyo: true,
          ease: 'sine.inOut',
        },
        0
      );
      tl.to(
        [leftArmRef.current, rightArmRef.current],
        {
          rotation: (idx) => (idx === 0 ? -18 : 18),
          duration: 0.2,
          repeat: 4,
          yoyo: true,
          ease: 'sine.inOut',
        },
        0
      );

      // Door opens outward with slight overshoot
      tl.to(doorRef.current, {
        rotation: -52,
        duration: 0.36,
        ease: 'back.out(2.2)',
      });

      // Driver sits inside cabin & door closes
      tl.to(driverGroupRef.current, {
        x: startPt.x,
        y: startPt.y,
        scale: 0.55,
        opacity: 0,
        duration: 0.32,
        ease: 'power2.in',
      });
      tl.to(doorRef.current, {
        rotation: 0,
        duration: 0.26,
        ease: 'power3.inOut',
      });

      // Engine ignition: headlights flicker, exhaust puffs, body shakes, HUD RPM jumps
      tl.call(() => setHudEngineOn(true));
      tl.to(headlightsRef.current, { opacity: 1, duration: 0.08 })
        .to(headlightsRef.current, { opacity: 0.2, duration: 0.06 })
        .to(headlightsRef.current, { opacity: 0.95, duration: 0.14 });

      tl.fromTo(
        exhaustGroupRef.current,
        { opacity: 0.85, scale: 0.45, x: 0 },
        { opacity: 0, scale: 2.1, x: -24, duration: 0.52, ease: 'power2.out' },
        '-=0.18'
      );

      tl.fromTo(
        bodyRef.current,
        { y: -2 },
        { y: 2, duration: 0.05, repeat: 6, yoyo: true, ease: 'none' },
        '-=0.45'
      );

      if (hudRpmNeedleRef.current) {
        tl.fromTo(
          hudRpmNeedleRef.current,
          { rotation: -115, transformOrigin: '24px 24px' },
          { rotation: 95, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.out' },
          '-=0.5'
        );
      }
    }, wrapperRef);

    return () => ctx.revert();
  }, [ready, skipped, reducedMotion, replaySeed, isMobile, roadGeo.width]);

  // Helper to run lazy-initialized Scene 3 Arrival (car parks, driver steps out, drinks AOA Fuel juice)
  const triggerArrivalScene = useCallback(() => {
    if (scene3PlayedRef.current || reducedMotion || skipped) return;
    scene3PlayedRef.current = true;
    setHudEngineOn(false);

    const park = roadGeo.parkPoint;
    scene3CtxRef.current?.revert();
    const ctx = gsap.context(() => {
      gsap.set(bottleGroupRef.current, { opacity: 1 });
      gsap.set(liquidLevelRef.current, { scaleY: 1 });
      gsap.set(bubblesGroupRef.current, { opacity: 0, y: 0 });
      gsap.set(mistGroupRef.current, { opacity: 0 });
      gsap.set(ahhBubbleRef.current, { opacity: 0, scale: 0.6 });
      gsap.set(footprintRefs.current, { opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setJourneyComplete(true);
        },
      });

      // 1. Engine shutoff: headlights fade, final exhaust puff, body settles
      tl.to(headlightsRef.current, { opacity: 0, duration: 0.45, ease: 'power2.out' });
      tl.fromTo(
        exhaustGroupRef.current,
        { opacity: 0.8, scale: 0.5, x: 0 },
        { opacity: 0, scale: 1.9, x: -22, duration: 0.55, ease: 'power2.out' },
        0
      );
      tl.to(bodyRef.current, { y: 1.5, duration: 0.25 }).to(bodyRef.current, { y: 0, duration: 0.25 });

      // 2. Door opens, driver steps out onto sand leaving footprints, door closes
      tl.to(doorRef.current, { rotation: -52, duration: 0.35, ease: 'back.out(2)' });
      tl.fromTo(
        driverGroupRef.current,
        { x: park.x, y: park.y, scale: 0.55, opacity: 0 },
        { x: park.x - 24, y: park.y - 22, scale: 1.25, opacity: 1, duration: 0.42, ease: 'power2.out' }
      );
      tl.to(doorRef.current, { rotation: 0, duration: 0.25 });

      // Driver walks a few steps forward on the sand, leaving small footprints
      tl.to(driverGroupRef.current, {
        x: park.x - 88,
        y: park.y - 16,
        duration: 1.05,
        ease: 'power1.inOut',
      });
      tl.to(
        [leftLegRef.current, rightLegRef.current],
        {
          rotation: (i) => (i === 0 ? 22 : -22),
          duration: 0.2,
          repeat: 4,
          yoyo: true,
        },
        '<'
      );
      footprintRefs.current.forEach((fp, idx) => {
        if (!fp) return;
        tl.to(fp, { opacity: 0.72, duration: 0.16 }, `<+${idx * 0.22}`);
      });

      // 3. Drink Animation: raise AOA Fuel bottle, tilt, liquid drains, bubbles rise, cool mist shimmers
      tl.to(rightArmRef.current, {
        rotation: -125,
        duration: 0.48,
        ease: 'power2.out',
      });
      tl.to(bottleGroupRef.current, {
        rotation: -28,
        duration: 0.3,
        ease: 'power1.out',
      });

      tl.to(bubblesGroupRef.current, {
        opacity: 1,
        y: -9,
        duration: 0.6,
        repeat: 2,
        yoyo: true,
        ease: 'sine.inOut',
      });
      tl.to(
        mistGroupRef.current,
        { opacity: 0.95, y: -6, duration: 0.85, ease: 'power1.out' },
        '<'
      );
      tl.to(
        liquidLevelRef.current,
        { scaleY: 0.12, duration: 1.5, ease: 'power1.inOut' },
        '<'
      );

      // 4. Lower bottle & satisfied "Ahh!" speech bubble, then pause briefly before showing Journey Complete card
      tl.to(rightArmRef.current, { rotation: 0, duration: 0.42, ease: 'power2.inOut' });
      tl.to(bottleGroupRef.current, { rotation: 0, duration: 0.3 }, '<');
      tl.to(mistGroupRef.current, { opacity: 0, duration: 0.25 }, '<');
      tl.to(ahhBubbleRef.current, { opacity: 1, scale: 1.08, duration: 0.38, ease: 'back.out(2)' });
      tl.to({}, { duration: 0.65 });
    }, wrapperRef);

    scene3CtxRef.current = ctx;
  }, [reducedMotion, skipped, roadGeo.parkPoint]);

  // SCENE 2 & MOTIONPATH SCRUB + SKY GRADIENT + TIRE TRACKS + DRIVER LENS TRACKER
  useEffect(() => {
    if (skipped) return;
    const pathEl = activePathRef.current;
    const tireEl = tireTrackRef.current;
    const carEl = carGroupRef.current;
    if (!pathEl || !carEl) return;

    if (reducedMotion) {
      // Static parked pose at Arrival under prefers-reduced-motion
      gsap.set(carEl, {
        motionPath: {
          path: pathEl,
          align: pathEl,
          alignOrigin: [0.5, 0.5],
          autoRotate: true,
          start: 1,
          end: 1,
        },
      });
      if (tireEl) {
        const len = tireEl.getTotalLength();
        gsap.set(tireEl, { strokeDasharray: len, strokeDashoffset: 0 });
      }
      gsap.set(driverGroupRef.current, {
        x: roadGeo.parkPoint.x - 88,
        y: roadGeo.parkPoint.y - 16,
        opacity: 1,
        scale: 1.25,
      });
      gsap.set(bottleGroupRef.current, { opacity: 1 });
      setActiveMilestoneIdx(roadGeo.milestones.length - 1);
      setJourneyComplete(true);
      return;
    }

    const totalLen = pathEl.getTotalLength();
    if (tireEl) {
      gsap.set(tireEl, {
        strokeDasharray: totalLen,
        strokeDashoffset: totalLen * (1 - progressRef.current),
      });
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.55,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            progressRef.current = p;

            if (p > 0.015) {
              setShowScrollHint(false);
            }

            if (tireEl) {
              tireEl.style.strokeDashoffset = `${(totalLen * (1 - p)).toFixed(1)}`;
            }

            // Wheel rotation proportional to scroll distance
            const wheelDeg = p * 2880;
            wheelsRef.current.forEach((w) => {
              if (w) w.style.transform = `rotate(${wheelDeg.toFixed(1)}deg)`;
            });

            // Track reverse / forward body flip lightly if scrolling backward
            const dir = self.direction || 1;
            if (dir !== prevScrollDirRef.current) {
              prevScrollDirRef.current = dir;
            }

            // Activate milestone pins as car passes
            let reachedIdx = -1;
            roadGeo.milestones.forEach((m, idx) => {
              if (p >= m.progress - 0.03) reachedIdx = idx;
            });
            setActiveMilestoneIdx(reachedIdx);

            // Sky gradient progression (morning -> noon -> sunset)
            if (skyMorningRef.current) {
              skyMorningRef.current.style.opacity = `${Math.max(0, 1 - p * 2.1).toFixed(3)}`;
            }
            if (skySunsetRef.current) {
              skySunsetRef.current.style.opacity = `${Math.max(0, (p - 0.42) * 1.6).toFixed(3)}`;
            }

            // Lazy-trigger Scene 3 Arrival when reaching the parking bay above footer
            if (p >= 0.89 && !scene3PlayedRef.current) {
              triggerArrivalScene();
            }
          },
        },
      });

      tl.to(
        carEl,
        {
          motionPath: {
            path: pathEl,
            align: pathEl,
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
          },
          ease: 'none',
        },
        0
      );
    }, wrapperRef);

    // Velocity-reactive loop: car speed lines, body bob, dust particles (desktop), Driver Lens follower
    let rafId = 0;
    const dustPhase = DUST_PARTICLES.map((i) => i * 0.4);
    let badgeX = isMobile ? 20 : 28;
    let badgeY = isMobile ? 96 : 112;

    const tickVisuals = (now: number) => {
      const rawVel = scrollVelocityRef.current;
      const absVel = Math.abs(rawVel);
      const speedNorm = Math.min(1, absVel / 34);
      const effectiveSpeed = turboActive ? 300 : Math.min(300, Math.round(absVel * 6.5));

      // Speed lines & gentle suspension bob when moving
      if (speedLinesRef.current) {
        speedLinesRef.current.style.opacity = (turboActive ? 0.95 : speedNorm * 0.85).toFixed(2);
      }
      if (bodyRef.current && absVel > 1.2) {
        const bob = Math.sin(now * 0.028) * 1.4 * speedNorm;
        bodyRef.current.style.transform = `translateY(${bob.toFixed(2)}px)`;
      }

      // Dust particles trailing the car on desktop
      if (!isMobile && carGroupRef.current) {
        const carRect = carGroupRef.current.getBoundingClientRect();
        const carInView = carRect.top > -120 && carRect.top < window.innerHeight + 120;
        const svgEl = wrapperRef.current?.querySelector('svg');
        if (carInView && svgEl && (absVel > 2.5 || turboActive)) {
          const svgRect = svgEl.getBoundingClientRect();
          const cx = carRect.left + carRect.width * 0.5 - svgRect.left;
          const cy = carRect.top + carRect.height * 0.5 - svgRect.top;

          dustRefs.current.forEach((dot, idx) => {
            if (!dot) return;
            dustPhase[idx] = (dustPhase[idx] + 0.045 + speedNorm * 0.04) % 1;
            const t = dustPhase[idx];
            const spreadX = (idx - 2.5) * 10 - (rawVel >= 0 ? 18 * t : -18 * t);
            const spreadY = -18 * t + Math.sin(idx * 2 + now * 0.01) * 7;
            dot.setAttribute('cx', (cx + spreadX).toFixed(1));
            dot.setAttribute('cy', (cy + spreadY).toFixed(1));
            dot.setAttribute('r', ((1 - t) * 4.5 + 1.5).toFixed(1));
            dot.setAttribute('opacity', ((1 - t) * (0.5 + speedNorm * 0.35)).toFixed(2));
          });
        } else {
          dustRefs.current.forEach((dot) => {
            if (dot) dot.setAttribute('opacity', '0');
          });
        }
      }

      // Driver Lens Badge follows car position inside viewport + live HUD readouts
      if (hudBadgeRef.current && carGroupRef.current) {
        const rect = carGroupRef.current.getBoundingClientRect();
        const targetBx = Math.max(
          16,
          Math.min(window.innerWidth - (isMobile ? 96 : 148), rect.left + rect.width * 0.5 + 34)
        );
        const targetBy = Math.max(
          86,
          Math.min(window.innerHeight - (isMobile ? 104 : 136), rect.top - 16)
        );
        badgeX += (targetBx - badgeX) * 0.14;
        badgeY += (targetBy - badgeY) * 0.14;
        hudBadgeRef.current.style.transform = `translate3d(${badgeX.toFixed(1)}px, ${badgeY.toFixed(1)}px, 0)`;
      }

      if (hudSpeedRef.current) {
        hudSpeedRef.current.textContent = `${effectiveSpeed}`;
      }
      if (hudGearRef.current) {
        const gear =
          effectiveSpeed < 20
            ? 'N'
            : effectiveSpeed < 65
            ? '1'
            : effectiveSpeed < 120
            ? '2'
            : effectiveSpeed < 175
            ? '3'
            : effectiveSpeed < 230
            ? '4'
            : effectiveSpeed < 275
            ? '5'
            : '6';
        hudGearRef.current.textContent = gear;
      }
      if (hudKmRef.current) {
        const maxKm = routeChoice === 'scenic' ? 18.4 : 14.2;
        hudKmRef.current.textContent = (progressRef.current * maxKm).toFixed(1);
      }

      rafId = requestAnimationFrame(tickVisuals);
    };
    rafId = requestAnimationFrame(tickVisuals);

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
      scene3CtxRef.current?.revert();
      scene3CtxRef.current = null;
    };
  }, [roadGeo, routeChoice, skipped, reducedMotion, isMobile, scrollVelocityRef, turboActive, replaySeed, triggerArrivalScene]);

  const handleReplay = () => {
    scene3CtxRef.current?.revert();
    scene3CtxRef.current = null;
    scene1PlayedRef.current = false;
    scene3PlayedRef.current = false;
    setJourneyComplete(false);
    setHudEngineOn(false);
    setActiveMilestoneIdx(-1);
    onReplayScrollTop();
    window.setTimeout(() => {
      setReplaySeed((s) => s + 1);
    }, 850);
  };

  if (skipped) return null;

  const activeFullD = routeChoice === 'scenic' ? roadGeo.scenicFullD : roadGeo.speedFullD;

  return (
    <>
      {/* Subtle Morning -> Noon -> Sunset Sky Gradient Overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
      >
        <div
          ref={skyMorningRef}
          className="absolute inset-0 opacity-100 transition-opacity duration-300"
          style={{
            background:
              'linear-gradient(180deg, rgba(254, 243, 199, 0.28) 0%, rgba(245, 241, 234, 0) 60%)',
          }}
        />
        <div
          ref={skySunsetRef}
          className="absolute inset-0 opacity-0 transition-opacity duration-300"
          style={{
            background:
              'linear-gradient(180deg, rgba(244, 81, 22, 0.08) 0%, rgba(253, 186, 116, 0.22) 65%, rgba(244, 81, 22, 0.16) 100%)',
          }}
        />
      </div>

      {/* Driver Lens Badge following the car across the page */}
      <div
        ref={hudBadgeRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 z-30 pointer-events-none flex items-center gap-2.5 rounded-full border-2 border-[#F45116] shadow-[0_14px_34px_-10px_rgba(17,17,17,0.35)] backdrop-blur-md transition-opacity duration-300 ${
          isMobile ? 'px-2 py-1.5' : 'px-3 py-2'
        } ${
          hudEngineOn || journeyComplete === false
            ? 'bg-[#111111]/90 text-[#F5F1EA] opacity-100'
            : 'bg-[#111111]/55 text-[#F5F1EA]/60 opacity-65'
        }`}
        style={{ willChange: 'transform' }}
      >
        {/* Circular Illustrated Driver Lens Portrait */}
        <div
          className={`rounded-full bg-[#F5F1EA] border border-[#F45116] flex items-center justify-center shrink-0 overflow-hidden ${
            isMobile ? 'w-8 h-8' : 'w-10 h-10'
          }`}
        >
          <svg viewBox="0 0 36 36" className="w-full h-full">
            <circle cx="18" cy="18" r="18" fill="#F5F1EA" />
            <rect x="8" y="24" width="20" height="14" rx="6" fill="#111111" />
            <circle cx="18" cy="16" r="7.2" fill="#E6C3A1" />
            <path d="M10 14 C10 8.5, 26 8.5, 26 14 Z" fill="#F45116" />
            <rect x="17" y="13" width="11" height="2.4" rx="1.2" fill="#111111" />
            <rect x="13" y="15.2" width="4.4" height="3" rx="0.8" fill="#111111" />
            <rect x="18.6" y="15.2" width="4.4" height="3" rx="0.8" fill="#111111" />
          </svg>
        </div>

        {/* Tiny Live HUD inside Driver Lens (speed, gear, km traveled, RPM jump needle) */}
        <div className="pr-1 flex items-center gap-2.5 leading-none font-mono-tabular">
          <div>
            <span className="text-[11px] font-bold text-white">
              <span ref={hudSpeedRef}>0</span>
              <span className="text-[9px] text-[#F5F1EA]/65 ml-0.5">km/h</span>
            </span>
            <span className="block text-[9px] text-[#F45116] mt-0.5">
              {hudEngineOn ? (
                <>
                  G<span ref={hudGearRef}>1</span> · <span ref={hudKmRef}>0.0</span>km
                </>
              ) : journeyComplete ? (
                'PARKED'
              ) : (
                'READY'
              )}
            </span>
          </div>

          {!isMobile && (
            <svg width="26" height="26" viewBox="0 0 48 48" className="shrink-0">
              <circle cx="24" cy="24" r="18" stroke="rgba(245,241,234,0.22)" strokeWidth="3" fill="none" />
              <line
                ref={hudRpmNeedleRef}
                x1="24"
                y1="24"
                x2="24"
                y2="9"
                stroke="#F45116"
                strokeWidth="3"
                strokeLinecap="round"
                transform="rotate(-115 24 24)"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Main Absolute Background Illustration Layer Spanning Full Document Height */}
      <div
        ref={wrapperRef}
        className="absolute inset-0 z-[2] pointer-events-none overflow-hidden"
        style={{ height: `${roadGeo.height}px` }}
      >
        <svg
          viewBox={`0 0 ${roadGeo.width} ${roadGeo.height}`}
          width={roadGeo.width}
          height={roadGeo.height}
          fill="none"
          className="w-full h-full"
          aria-hidden="true"
        >
          {/* Scenic Route Lake (sand shore + turquoise-blue flat water) */}
          <g transform={`translate(${roadGeo.lakeCenter.x}, ${roadGeo.lakeCenter.y})`}>
            <ellipse cx="0" cy="0" rx={isMobile ? 68 : 118} ry={isMobile ? 38 : 66} fill="#E6DAC6" />
            <ellipse cx="4" cy="2" rx={isMobile ? 54 : 96} ry={isMobile ? 28 : 48} fill="#7FB7BE" fillOpacity="0.68" />
            <path d="M-24 -6 Q-6 -14 14 -6" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
            <path d="M-10 10 Q12 4 32 10" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
          </g>

          {/* Roadside Flat-Vector Trees, Rocks, Speed Signs */}
          {roadGeo.props.map((prop, idx) => (
            <RoadSceneryProp key={idx} item={prop} />
          ))}

          {/* Unused Fork Branch (dimmed when other branch selected) */}
          <path
            d={routeChoice === 'scenic' ? roadGeo.speedBranchD : roadGeo.scenicBranchD}
            stroke="#111111"
            strokeOpacity="0.16"
            strokeWidth={isMobile ? 22 : 34}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={routeChoice === 'scenic' ? roadGeo.speedBranchD : roadGeo.scenicBranchD}
            stroke="#F5F1EA"
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeDasharray="12 12"
          />

          {/* Active Road Edge Soft Shadow */}
          <path
            d={activeFullD}
            stroke="rgba(17,17,17,0.12)"
            strokeWidth={isMobile ? 38 : 54}
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="translate(4, 6)"
          />

          {/* Active Road Dark Asphalt Surface */}
          <path
            ref={activePathRef}
            d={activeFullD}
            stroke="#1E1D1B"
            strokeOpacity="0.88"
            strokeWidth={isMobile ? 28 : 42}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active Road Ivory Dashed Centerline */}
          <path
            d={activeFullD}
            stroke="#F5F1EA"
            strokeOpacity="0.78"
            strokeWidth="2.4"
            strokeDasharray="14 14"
            strokeLinecap="round"
          />

          {/* Speed Route Racing-Orange Chevrons */}
          <g opacity={routeChoice === 'speed' ? 0.95 : 0.25}>
            {roadGeo.chevrons.map((ch, i) => (
              <path
                key={i}
                d="M-7 -6 L4 0 L-7 6"
                stroke="#F45116"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform={`translate(${ch.x}, ${ch.y}) rotate(${ch.angle})`}
              />
            ))}
          </g>

          {/* Animated Tire Tracks drawing behind the car */}
          <path
            ref={tireTrackRef}
            d={activeFullD}
            stroke="#F45116"
            strokeOpacity="0.58"
            strokeWidth={isMobile ? 8 : 11}
            strokeDasharray="4 6"
            strokeLinecap="round"
          />

          {/* Styled Arrival Parking Spot & Sandy Apron near Footer */}
          <g transform={`translate(${roadGeo.parkPoint.x}, ${roadGeo.parkPoint.y})`}>
            <ellipse cx="-60" cy="-16" rx="86" ry="38" fill="#E6DAC6" fillOpacity="0.72" />
            <rect
              x="-44"
              y="-24"
              width="88"
              height="48"
              rx="10"
              fill="#1E1D1B"
              stroke="#F5F1EA"
              strokeWidth="2.5"
              strokeDasharray="8 5"
            />
            <rect x="34" y="-17" width="6" height="34" rx="3" fill="#F45116" />
            <text x="-34" y="18" fontSize="9" fontWeight="700" fill="#F5F1EA" opacity="0.65">
              PARK AOA-01
            </text>
          </g>

          {/* Scene 3 Sand Footprints */}
          {[0, 1, 2, 3].map((fpIdx) => (
            <ellipse
              key={fpIdx}
              ref={(el) => {
                footprintRefs.current[fpIdx] = el;
              }}
              cx={roadGeo.parkPoint.x - 32 - fpIdx * 15}
              cy={roadGeo.parkPoint.y - 6 + (fpIdx % 2 === 0 ? -4 : 4)}
              rx="3.5"
              ry="2"
              fill="#8C7B65"
              opacity="0"
            />
          ))}

          {/* Milestone Nodes / Pointers on the Road */}
          {roadGeo.milestones.map((m, idx) => {
            const reached = activeMilestoneIdx >= idx;
            return (
              <g key={m.id} transform={`translate(${m.x}, ${m.y})`}>
                <circle
                  r={reached ? 18 : 13}
                  fill="#F45116"
                  fillOpacity={reached ? 0.24 : 0.14}
                />
                <circle
                  r={reached ? 12 : 9.5}
                  fill={reached ? '#F45116' : '#F5F1EA'}
                  stroke="#111111"
                  strokeWidth="2.4"
                />
                <text
                  y="3.2"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill={reached ? '#FFFFFF' : '#111111'}
                >
                  {m.step}
                </text>
              </g>
            );
          })}

          {/* Dust Particles kicked up behind the car at speed (desktop only) */}
          {!isMobile &&
            DUST_PARTICLES.map((idx) => (
              <circle
                key={idx}
                ref={(el) => {
                  dustRefs.current[idx] = el;
                }}
                cx="0"
                cy="0"
                r="3"
                fill={idx % 2 === 0 ? '#D8CBB8' : '#F45116'}
                opacity="0"
              />
            ))}

          {/* Layered Car + Driver Vector Characters */}
          <JourneyCarSvg refs={carRefs} />
          <JourneyDriverSvg refs={driverRefs} />
        </svg>
      </div>

      {/* Interactive Journey Controls Layer (above background road so clicks always work) */}
      <div
        className="absolute inset-0 z-[25] pointer-events-none overflow-hidden"
        style={{ height: `${roadGeo.height}px` }}
      >
        {/* SCENE 1 Hint: "Scroll to start the journey" */}
        {showScrollHint && !reducedMotion && (
          <div
            style={{
              left: `${isMobile ? roadGeo.width * 0.6 : roadGeo.width * 0.78}px`,
              top: isMobile ? '355px' : '405px',
            }}
            className="absolute -translate-x-1/2 pointer-events-none px-3.5 py-1.5 rounded-full bg-[#111111] text-[#F5F1EA] text-xs font-semibold shadow-lg border border-[#F45116]/60 whitespace-nowrap animate-bounce"
          >
            Scroll to start the journey ↓
          </div>
        )}

        {/* Pop-up Milestone Cards along the Road */}
        {roadGeo.milestones.map((m, idx) => {
          const visible = activeMilestoneIdx >= idx;
          return (
            <div
              key={m.id}
              style={{
                left: `${Math.max(120, Math.min(roadGeo.width - 130, m.x))}px`,
                top: `${m.y - 52}px`,
              }}
              className={`absolute -translate-x-1/2 w-52 sm:w-56 rounded-2xl px-4 py-3 bg-[#F5F1EA]/90 backdrop-blur-md border border-[#111111]/12 shadow-md transition-all duration-300 pointer-events-none ${
                visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-95'
              }`}
            >
              <span className="font-mono-tabular text-[10px] font-bold text-[#F45116] block">
                MILESTONE {m.step}
              </span>
              <h4 className="font-display text-sm font-bold text-[#111111]">{m.title}</h4>
              <p className="text-[11px] text-[#5C5852] leading-snug mt-0.5">{m.detail}</p>
            </div>
          );
        })}

        {/* THE FORK Interactive Signpost (Scenic Route vs Speed Route) */}
        <div
          style={{
            left: `${roadGeo.forkPoint.x}px`,
            top: `${roadGeo.forkPoint.y - 44}px`,
          }}
          className="absolute -translate-x-1/2 pointer-events-auto rounded-2xl bg-[#111111]/92 backdrop-blur-md text-[#F5F1EA] border border-white/15 p-2.5 shadow-xl flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setRouteChoice('scenic')}
            data-cursor="interactive"
            aria-pressed={routeChoice === 'scenic'}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              routeChoice === 'scenic'
                ? 'bg-[#F45116] text-white'
                : 'bg-white/10 text-[#F5F1EA]/75 hover:text-white'
            }`}
          >
            ← Scenic Route
          </button>
          <button
            type="button"
            onClick={() => setRouteChoice('speed')}
            data-cursor="interactive"
            aria-pressed={routeChoice === 'speed'}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              routeChoice === 'speed'
                ? 'bg-[#F45116] text-white'
                : 'bg-white/10 text-[#F5F1EA]/75 hover:text-white'
            }`}
          >
            Speed Route →
          </button>
        </div>

        {/* SCENE 3 Arrival Sticker: positioned with clear distance away from driver & juice animation */}
        {journeyComplete && (
          <div
            style={{
              left: isMobile
                ? `${Math.round(roadGeo.width * 0.5)}px`
                : `${Math.max(155, roadGeo.parkPoint.x - 320)}px`,
              top: isMobile
                ? `${roadGeo.parkPoint.y + 62}px`
                : `${roadGeo.parkPoint.y - 42}px`,
            }}
            className="absolute -translate-x-1/2 pointer-events-auto flex flex-col items-center gap-2 rounded-2xl bg-[#F5F1EA]/95 backdrop-blur-md border-2 border-[#F45116] px-5 py-3.5 shadow-xl"
          >
            <span className="font-display text-sm font-extrabold text-[#111111] whitespace-nowrap">
              Journey complete 🍹
            </span>
            <button
              type="button"
              onClick={handleReplay}
              data-cursor="interactive"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Replay journey</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
};
