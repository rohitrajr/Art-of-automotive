import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AOA_IMAGES } from '../config/images';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SmartImage } from './ui/SmartImage';
import { MagneticButton } from './ui/MagneticButton';
import { NightDriveCockpit } from './cinematic/NightDriveCockpit';

gsap.registerPlugin(ScrollTrigger);

interface CinematicSectionProps {
  scrollVelocityRef: React.MutableRefObject<number>;
  onThemeChange: (dark: boolean) => void;
  liteMode?: boolean;
  driveTrigger?: number;
  onReplayDrive?: () => void;
  onScrollToY?: (top: number) => void;
}

interface DriveSceneMeta {
  id: 'dawn' | 'highway' | 'tunnel' | 'city';
  label: string;
  eyebrow: string;
  tokens: { text: string; accent?: boolean }[];
  subtitle: string;
  targetProgress: number;
}

const DRIVE_SCENES: DriveSceneMeta[] = [
  {
    id: 'dawn',
    label: 'Dawn',
    eyebrow: '01 · DAWN IGNITION',
    tokens: [{ text: 'Start' }, { text: 'the' }, { text: 'Engine.', accent: true }],
    subtitle: 'First light breaks over the hood as gauges sweep and beams ignite.',
    targetProgress: 0.08,
  },
  {
    id: 'highway',
    label: 'Highway',
    eyebrow: '02 · OPEN HIGHWAY',
    tokens: [{ text: 'Feel' }, { text: 'the' }, { text: 'Speed.', accent: true }],
    subtitle: 'Horizon lines compress at 300 km/h while steering precision takes hold.',
    targetProgress: 0.36,
  },
  {
    id: 'tunnel',
    label: 'Tunnel',
    eyebrow: '03 · THE TUNNEL',
    tokens: [{ text: 'Light' }, { text: 'Everything', accent: true }, { text: 'Up.' }],
    subtitle: 'Orange light rings rush past the canopy as reflections streak across glass.',
    targetProgress: 0.64,
  },
  {
    id: 'city',
    label: 'City',
    eyebrow: '04 · CITY NIGHT',
    tokens: [{ text: 'Own' }, { text: 'the' }, { text: 'Night.', accent: true }],
    subtitle: 'Skyline bokeh drifts through light rain as the twin-turbo settles to idle.',
    targetProgress: 0.9,
  },
];

const SPEED_LINE_ANGLES = Array.from({ length: 12 }, (_, idx) => idx * 30 - 165);
const ROAD_DASHES = [0, 1, 2, 3, 4, 5];
const ROADSIDE_PAIRS = [0, 1, 2, 3, 4];
const TUNNEL_RINGS = [0, 1, 2, 3, 4, 5, 6];
const BOKEH_LIGHTS = [
  { x: '12%', y: '34%', size: 42, color: '#F45116', op: 0.45 },
  { x: '22%', y: '24%', size: 24, color: '#F5F1EA', op: 0.35 },
  { x: '34%', y: '41%', size: 34, color: '#F45116', op: 0.38 },
  { x: '48%', y: '22%', size: 20, color: '#F5F1EA', op: 0.3 },
  { x: '63%', y: '32%', size: 48, color: '#F45116', op: 0.4 },
  { x: '74%', y: '25%', size: 26, color: '#F5F1EA', op: 0.36 },
  { x: '84%', y: '38%', size: 38, color: '#F45116', op: 0.42 },
  { x: '91%', y: '28%', size: 22, color: '#F5F1EA', op: 0.32 },
];
const RAIN_STREAKS = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  left: `${6 + ((idx * 23) % 88)}%`,
  top: `${8 + ((idx * 17) % 62)}%`,
  len: 18 + (idx % 3) * 10,
}));

const MARQUEE_TEXT =
  'SPEED • DESIGN • POWER • FUTURE • SPEED • DESIGN • POWER • FUTURE • ';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function getSceneIndex(progress: number): number {
  if (progress < 0.25) return 0;
  if (progress < 0.52) return 1;
  if (progress < 0.77) return 2;
  return 3;
}

/**
 * CINEMATIC EXPERIENCE — "THE NIGHT DRIVE"
 * Pinned 4-scene cockpit drive (Dawn -> Highway -> Tunnel -> City Night)
 * preserving Ken Burns backdrop, split-word reveals, orange light sweep,
 * dual outlined marquee, and ivory-to-black theme transition.
 */
export const CinematicSection: React.FC<CinematicSectionProps> = ({
  scrollVelocityRef,
  onThemeChange,
  liteMode = false,
  driveTrigger = 0,
  onReplayDrive,
  onScrollToY,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  // Preserved refs
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const row1Ref = useRef<HTMLDivElement | null>(null);
  const row2Ref = useRef<HTMLDivElement | null>(null);
  const row1SkewRef = useRef<HTMLDivElement | null>(null);
  const row2SkewRef = useRef<HTMLDivElement | null>(null);

  // Night Drive cockpit & scene refs
  const cockpitTiltRef = useRef<HTMLDivElement | null>(null);
  const backdropParallaxRef = useRef<HTMLDivElement | null>(null);
  const mirrorWrapRef = useRef<HTMLDivElement | null>(null);
  const mirrorCarRef = useRef<SVGGElement | null>(null);
  const dashStreakRef = useRef<HTMLDivElement | null>(null);
  const windshieldStreakRef = useRef<HTMLDivElement | null>(null);
  const headlightGlowRef = useRef<HTMLDivElement | null>(null);
  const rpmNeedleRef = useRef<SVGLineElement | null>(null);
  const rpmTextRef = useRef<SVGTextElement | null>(null);
  const speedNeedleRef = useRef<SVGLineElement | null>(null);
  const speedTextRef = useRef<SVGTextElement | null>(null);
  const steeringWheelRef = useRef<SVGGElement | null>(null);
  const wiperLeftRef = useRef<SVGLineElement | null>(null);
  const wiperRightRef = useRef<SVGLineElement | null>(null);

  // Scene layers
  const dawnHorizonRef = useRef<HTMLDivElement | null>(null);
  const highwayLayerRef = useRef<HTMLDivElement | null>(null);
  const roadPlaneRef = useRef<HTMLDivElement | null>(null);
  const roadDashRefs = useRef<(HTMLDivElement | null)[]>([]);
  const speedLineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const roadsideLeftRefs = useRef<(HTMLDivElement | null)[]>([]);
  const roadsideRightRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tunnelLayerRef = useRef<HTMLDivElement | null>(null);
  const tunnelRingRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cityLayerRef = useRef<HTMLDivElement | null>(null);
  const skylineBackRef = useRef<SVGSVGElement | null>(null);
  const skylineFrontRef = useRef<SVGSVGElement | null>(null);
  const bokehRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rainLayerRef = useRef<HTMLDivElement | null>(null);
  const rainDropRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lensFlareRef = useRef<HTMLDivElement | null>(null);
  const finalOverlayRef = useRef<HTMLDivElement | null>(null);
  const sceneFlashRef = useRef<HTMLDivElement | null>(null);
  const barTopRef = useRef<HTMLDivElement | null>(null);
  const barBottomRef = useRef<HTMLDivElement | null>(null);
  const headlineStageRef = useRef<HTMLDivElement | null>(null);
  const aberrationRef = useRef<HTMLDivElement | null>(null);

  const progressRef = useRef(0);
  const smoothVelRef = useRef(0);
  const loopPhaseRef = useRef(0);
  const prevSceneIdxRef = useRef(0);
  const inViewRef = useRef(false);

  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      setIsMobile(window.innerWidth < 768);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, []);

  // Flash wipe transition across windshield whenever crossing scene boundaries
  const playSceneFlash = useCallback(() => {
    if (reducedMotion || !sceneFlashRef.current) return;
    gsap.killTweensOf(sceneFlashRef.current);
    gsap.fromTo(
      sceneFlashRef.current,
      { opacity: 0.65, clipPath: 'inset(0% 100% 0% 0%)' },
      {
        opacity: 0,
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.42,
        ease: 'power2.out',
      }
    );
  }, [reducedMotion]);

  // Split-word reveal animation each time active scene changes
  useEffect(() => {
    if (reducedMotion || !headlineStageRef.current) return;
    const ctx = gsap.context(() => {
      const words = headlineStageRef.current?.querySelectorAll('.night-word-anim');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { yPercent: 112, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.68, stagger: 0.055, ease: 'power3.out' }
        );
      }
    }, headlineStageRef);
    return () => ctx.revert();
  }, [activeSceneIdx, reducedMotion]);

  // Trigger Dawn headlight flicker + gauge ignition sweep when Hero "Watch Experience" clicks
  useEffect(() => {
    if (driveTrigger <= 0 || reducedMotion) return;
    const ctx = gsap.context(() => {
      if (headlightGlowRef.current) {
        gsap.timeline()
          .to(headlightGlowRef.current, { opacity: 0.95, duration: 0.08 })
          .to(headlightGlowRef.current, { opacity: 0.2, duration: 0.07 })
          .to(headlightGlowRef.current, { opacity: 1, duration: 0.14 });
      }
      playSceneFlash();
    }, sectionRef);
    return () => ctx.revert();
  }, [driveTrigger, reducedMotion, playSceneFlash]);

  // Main ScrollTrigger pin + theme inversion + letterbox bars + Ken Burns + marquee
  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      // Theme shift (ivory <-> black)
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 52%',
        end: 'bottom 48%',
        onEnter: () => onThemeChange(true),
        onEnterBack: () => onThemeChange(true),
        onLeave: () => onThemeChange(false),
        onLeaveBack: () => onThemeChange(false),
      });

      if (reducedMotion) return;

      const mm = gsap.matchMedia();

      const setupPin = (endDist: string) => {
        const st = ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top top',
          end: endDist,
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          onEnter: () => {
            inViewRef.current = true;
            if (barTopRef.current && barBottomRef.current) {
              gsap.to([barTopRef.current, barBottomRef.current], {
                scaleY: 1,
                duration: 0.45,
                ease: 'power2.out',
              });
            }
          },
          onEnterBack: () => {
            inViewRef.current = true;
            if (barTopRef.current && barBottomRef.current) {
              gsap.to([barTopRef.current, barBottomRef.current], {
                scaleY: 1,
                duration: 0.45,
                ease: 'power2.out',
              });
            }
          },
          onLeave: () => {
            inViewRef.current = false;
            if (barTopRef.current && barBottomRef.current) {
              gsap.to([barTopRef.current, barBottomRef.current], {
                scaleY: 0,
                duration: 0.4,
                ease: 'power2.in',
              });
            }
          },
          onLeaveBack: () => {
            inViewRef.current = false;
            if (barTopRef.current && barBottomRef.current) {
              gsap.to([barTopRef.current, barBottomRef.current], {
                scaleY: 0,
                duration: 0.4,
                ease: 'power2.in',
              });
            }
          },
          onUpdate: (self) => {
            const p = self.progress;
            progressRef.current = p;

            const nextScene = getSceneIndex(p);
            if (nextScene !== prevSceneIdxRef.current) {
              prevSceneIdxRef.current = nextScene;
              setActiveSceneIdx(nextScene);
              playSceneFlash();
            }
          },
        });
        triggerRef.current = st;
      };

      mm.add('(min-width: 1024px)', () => setupPin('+=460%'));
      mm.add('(max-width: 1023px)', () => setupPin('+=250%'));

      // Preserved Ken Burns zoom on background photo across whole pinned drive
      if (mediaRef.current) {
        gsap.fromTo(
          mediaRef.current,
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
      }

      // Preserved orange light sweep
      if (sweepRef.current) {
        gsap.fromTo(
          sweepRef.current,
          { xPercent: -120, opacity: 0 },
          {
            xPercent: 140,
            opacity: 0.85,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 75%',
              end: 'bottom 25%',
              scrub: 0.7,
            },
          }
        );
      }

      // Preserved opposite-direction dual outlined marquees
      if (row1Ref.current) {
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
      }
      if (row2Ref.current) {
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
      }
    }, sectionRef);

    return () => {
      onThemeChange(false);
      triggerRef.current = null;
      ctx.revert();
    };
  }, [onThemeChange, reducedMotion, playSceneFlash]);

  // Continuous lightweight RAF driving perspective road, tunnel rings, gauges, wipers, bokeh, & velocity
  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const p = progressRef.current;
      const rawVel = Math.abs(scrollVelocityRef.current);
      smoothVelRef.current += (Math.min(48, rawVel) - smoothVelRef.current) * 0.12;
      const velFactor = smoothVelRef.current / 32; // 0..1.5

      // Advance internal loop phase smoothly from scroll velocity + idle forward motion
      const sceneBaseSpeed = p < 0.25 ? 0.35 : p < 0.77 ? 1.45 : 0.45;
      loopPhaseRef.current = (loopPhaseRef.current + (sceneBaseSpeed + velFactor * 2.1) * dt) % 1000;
      const phase = loopPhaseRef.current;

      // 1. Marquee subtle velocity skew (on separate wrapper so GSAP xPercent is preserved)
      const skew = Math.max(-4.5, Math.min(4.5, scrollVelocityRef.current * -0.08));
      if (row1SkewRef.current) row1SkewRef.current.style.transform = `skewY(${skew.toFixed(2)}deg)`;
      if (row2SkewRef.current) row2SkewRef.current.style.transform = `skewY(${(-skew).toFixed(2)}deg)`;

      // 2. Scene Weights & Blends (Dawn 0..0.25, Highway 0.25..0.52, Tunnel 0.52..0.77, City 0.77..1.0)
      const dawnW = clamp01(1 - (p - 0.2) / 0.08);
      const highwayW = clamp01((p - 0.2) / 0.08) * clamp01(1 - (p - 0.48) / 0.08);
      const tunnelW = clamp01((p - 0.47) / 0.08) * clamp01(1 - (p - 0.73) / 0.08);
      const cityW = clamp01((p - 0.72) / 0.08);

      // Scene 1: Dawn sunrise & headlight ignition
      if (dawnHorizonRef.current) {
        const horizonGrow = clamp01(p / 0.24);
        dawnHorizonRef.current.style.opacity = (dawnW * (0.25 + horizonGrow * 0.75)).toFixed(3);
        dawnHorizonRef.current.style.transform = `scaleY(${(0.5 + horizonGrow * 1.1).toFixed(3)})`;
      }
      if (headlightGlowRef.current) {
        const flicker = p < 0.05 ? (Math.sin(p * 180) > -0.2 ? 0.85 : 0.25) : 0.75;
        headlightGlowRef.current.style.opacity = (
          clamp01(p / 0.04) * flicker * (1 - cityW * 0.35)
        ).toFixed(3);
      }

      // Scene 2: Perspective Highway + Radiating Speed Lines + Parallax Trees/Posts
      if (highwayLayerRef.current) {
        const hVis = clamp01(highwayW + tunnelW * 0.2);
        highwayLayerRef.current.style.opacity = hVis.toFixed(3);
        if (roadPlaneRef.current) {
          const curveTilt = Math.sin(p * Math.PI * 6) * 5.5;
          roadPlaneRef.current.style.transform = `perspective(380px) rotateX(72deg) rotateZ(${curveTilt.toFixed(
            2
          )}deg)`;
        }

        // Translating center dashes along Y in perspective
        roadDashRefs.current.forEach((el, idx) => {
          if (!el) return;
          const t = (phase * 0.9 + idx / ROAD_DASHES.length) % 1;
          el.style.transform = `translate3d(-50%, ${(t * 420 - 40).toFixed(1)}px, 0) scaleY(${(
            0.4 +
            t * 1.4
          ).toFixed(2)})`;
          el.style.opacity = (0.2 + t * 0.75).toFixed(2);
        });

        // Roadside posts (left/right) and stylized trees rushing outward
        roasideUpdate(roadsideLeftRefs.current, roadsideRightRefs.current, phase);

        // Orange radiating speed lines scaled by highway/tunnel progress + velocity
        const streakPower = clamp01(highwayW + tunnelW * 0.9) * (0.38 + velFactor * 0.62);
        speedLineRefs.current.forEach((el, idx) => {
          if (!el) return;
          const angle = SPEED_LINE_ANGLES[idx];
          const pulse = 0.7 + 0.4 * ((phase * 1.6 + idx * 0.17) % 1);
          el.style.opacity = (streakPower * 0.72).toFixed(3);
          el.style.transform = `rotate(${angle}deg) scaleX(${(pulse + velFactor * 0.45).toFixed(2)})`;
        });
      }

      // Scene 3: Tunnel Ring Lights + Vignette + Mirror + Light Reflections + Chromatic Aberration
      if (tunnelLayerRef.current) {
        tunnelLayerRef.current.style.opacity = tunnelW.toFixed(3);
        tunnelRingRefs.current.forEach((ring, idx) => {
          if (!ring) return;
          const rt = (phase * 1.25 + idx / TUNNEL_RINGS.length) % 1;
          const sc = 0.14 + rt * rt * 2.55;
          ring.style.transform = `translate3d(-50%, -50%, 0) scale(${sc.toFixed(3)})`;
          ring.style.opacity = (rt < 0.12 ? rt / 0.12 : rt > 0.85 ? (1 - rt) / 0.15 : 0.92).toFixed(
            3
          );
        });
      }

      if (vignetteRef.current) {
        const vigScale = 1.15 - tunnelW * 0.28 - velFactor * 0.06;
        vignetteRef.current.style.transform = `scale(${vigScale.toFixed(3)})`;
        vignetteRef.current.style.opacity = (0.55 + tunnelW * 0.4 + velFactor * 0.08).toFixed(3);
      }

      if (mirrorWrapRef.current && mirrorCarRef.current) {
        mirrorWrapRef.current.style.opacity = (0.35 + tunnelW * 0.65).toFixed(2);
        mirrorCarRef.current.style.opacity = (0.2 + tunnelW * 0.8).toFixed(2);
      }

      if (dashStreakRef.current && windshieldStreakRef.current) {
        const streakWave = ((phase * 0.85) % 1) * 140 - 20;
        dashStreakRef.current.style.opacity = (tunnelW * 0.85).toFixed(2);
        dashStreakRef.current.style.transform = `translate3d(${(streakWave * 4.5).toFixed(1)}px, 0, 0)`;
        windshieldStreakRef.current.style.opacity = (tunnelW * 0.5).toFixed(2);
        windshieldStreakRef.current.style.transform = `translate3d(${(streakWave * 3.8).toFixed(
          1
        )}px, 0, 0) rotate(-18deg)`;
      }

      if (aberrationRef.current) {
        const abAlpha = !liteMode && !isMobile ? tunnelW * (0.35 + velFactor * 0.45) : 0;
        aberrationRef.current.style.opacity = clamp01(abAlpha).toFixed(3);
      }

      // Scene 4: City Skyline, Bokeh, Rain, Scroll-Scrubbed Wipers, Lens Flare & Idle State
      if (cityLayerRef.current) {
        cityLayerRef.current.style.opacity = cityW.toFixed(3);
        const cityLocal = clamp01((p - 0.77) / 0.23);

        if (skylineBackRef.current) {
          skylineBackRef.current.style.transform = `translate3d(${(-cityLocal * 18).toFixed(
            1
          )}px, ${((1 - cityW) * 24).toFixed(1)}px, 0)`;
        }
        if (skylineFrontRef.current) {
          skylineFrontRef.current.style.transform = `translate3d(${(-cityLocal * 36).toFixed(
            1
          )}px, ${((1 - cityW) * 32).toFixed(1)}px, 0)`;
        }

        // Bokeh drift & pulse (hidden in liteMode)
        if (!liteMode) {
          bokehRefs.current.forEach((b, idx) => {
            if (!b) return;
            const driftX = Math.sin(now * 0.0008 + idx) * 12;
            const driftY = Math.cos(now * 0.0007 + idx * 1.4) * 8;
            const bScale = 0.88 + Math.sin(now * 0.0018 + idx) * 0.16;
            b.style.transform = `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(
              1
            )}px, 0) scale(${bScale.toFixed(2)})`;
          });
        }

        // Rain on desktop (!liteMode & !isMobile)
        if (rainLayerRef.current) {
          const rainOp = !liteMode && !isMobile ? cityW * 0.7 : 0;
          rainLayerRef.current.style.opacity = rainOp.toFixed(3);
          if (rainOp > 0.02) {
            rainDropRefs.current.forEach((drop, idx) => {
              if (!drop) return;
              const dropProg = (now * 0.0014 + idx * 0.19) % 1;
              drop.style.transform = `translate3d(${(-dropProg * 28).toFixed(1)}px, ${(
                dropProg * 240
              ).toFixed(1)}px, 0) rotate(12deg)`;
            });
          }
        }

        // Slow wipers sweeping cleanly tied to Scene 4 scroll progress
        if (wiperLeftRef.current && wiperRightRef.current && !isMobile) {
          const sweepDeg = cityW > 0.05 ? Math.sin(cityLocal * Math.PI * 3.2) * 52 : -46;
          wiperLeftRef.current.setAttribute('transform', `rotate(${sweepDeg.toFixed(1)} 340 435)`);
          wiperRightRef.current.setAttribute('transform', `rotate(${sweepDeg.toFixed(1)} 820 435)`);
        }

        // Passing lens-flare streak in City Night
        if (lensFlareRef.current) {
          lensFlareRef.current.style.opacity = (
            cityW * Math.max(0, Math.sin(cityLocal * Math.PI * 2.5)) * 0.65
          ).toFixed(3);
          lensFlareRef.current.style.transform = `translate3d(${((cityLocal * 160 - 40)).toFixed(
            1
          )}%, 0, 0)`;
        }

        // Final "Where engineering meets emotion." overlay & Replay Drive button fade in at end
        if (finalOverlayRef.current) {
          const endW = clamp01((p - 0.87) / 0.1);
          finalOverlayRef.current.style.opacity = endW.toFixed(3);
          finalOverlayRef.current.style.transform = `translate3d(0, ${((1 - endW) * 14).toFixed(
            1
          )}px, 0)`;
          finalOverlayRef.current.style.pointerEvents = endW > 0.45 ? 'auto' : 'none';
        }
      }

      // 3. Cockpit Gauges (Speedometer + RPM) & Steering Wheel responding to scenes + scroll velocity
      let targetSpeed = 0;
      let targetRpm = 900;
      if (p < 0.25) {
        const s1 = clamp01(p / 0.25);
        // Dawn ignition needle sweep then cruise build
        targetSpeed = s1 < 0.45 ? Math.sin((s1 / 0.45) * Math.PI) * 280 : 35 + ((s1 - 0.45) / 0.55) * 95;
        targetRpm = s1 < 0.45 ? 900 + Math.sin((s1 / 0.45) * Math.PI) * 6800 : 2800 + s1 * 2400;
      } else if (p < 0.52) {
        const s2 = clamp01((p - 0.25) / 0.27);
        targetSpeed = 130 + s2 * 170; // climbs cleanly to 300 km/h
        targetRpm = 5200 + s2 * 3600;
      } else if (p < 0.77) {
        const s3 = clamp01((p - 0.52) / 0.25);
        targetSpeed = 300 - s3 * 55;
        targetRpm = 8800 - s3 * 1600;
      } else {
        const s4 = clamp01((p - 0.77) / 0.23);
        targetSpeed = Math.max(0, 245 * (1 - s4 * 1.12)); // settles down to rest
        targetRpm = Math.max(850, 7200 - s4 * 6350); // drops smoothly to idle
      }

      const displaySpeed = Math.min(300, Math.round(targetSpeed + velFactor * 16));
      const displayRpm = Math.min(9200, Math.round(targetRpm + velFactor * 450));

      if (speedNeedleRef.current && speedTextRef.current) {
        const speedDeg = -125 + (displaySpeed / 300) * 250;
        speedNeedleRef.current.setAttribute('transform', `rotate(${speedDeg.toFixed(1)} 0 0)`);
        speedTextRef.current.textContent = displaySpeed.toString().padStart(3, '0');
      }
      if (rpmNeedleRef.current && rpmTextRef.current) {
        const rpmDeg = -122 + (displayRpm / 9200) * 244;
        rpmNeedleRef.current.setAttribute('transform', `rotate(${rpmDeg.toFixed(1)} 0 0)`);
        rpmTextRef.current.textContent = displayRpm.toString().padStart(4, '0');
      }

      if (steeringWheelRef.current) {
        const steerAngle =
          p < 0.25
            ? 0
            : p < 0.77
            ? Math.sin(p * Math.PI * 6) * 18
            : Math.sin(p * Math.PI * 2) * 4 * (1 - cityW);
        steeringWheelRef.current.setAttribute('transform', `rotate(${steerAngle.toFixed(1)})`);
      }

      // Dynamic velocity blur subtly on backdrop (only when desktop & !liteMode & scrolling fast)
      if (backdropParallaxRef.current) {
        const blurPx = !liteMode && !isMobile ? Math.min(2.2, velFactor * 1.25) : 0;
        backdropParallaxRef.current.style.filter = blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, liteMode, isMobile, scrollVelocityRef]);

  // Helper to update left & right roadside posts/trees in Highway perspective
  const roasideUpdate = (
    lefts: (HTMLDivElement | null)[],
    rights: (HTMLDivElement | null)[],
    phase: number
  ) => {
    lefts.forEach((el, idx) => {
      if (!el) return;
      const t = (phase * 0.72 + idx / ROADSIDE_PAIRS.length) % 1;
      const spreadX = -50 - t * 290;
      const dropY = t * 185;
      const sc = 0.22 + t * 1.15;
      el.style.transform = `translate3d(${spreadX.toFixed(1)}px, ${dropY.toFixed(1)}px, 0) scale(${sc.toFixed(2)})`;
      el.style.opacity = (t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 0.88).toFixed(2);
    });
    rights.forEach((el, idx) => {
      if (!el) return;
      const t = (phase * 0.72 + idx / ROADSIDE_PAIRS.length) % 1;
      const spreadX = 50 + t * 290;
      const dropY = t * 185;
      const sc = 0.22 + t * 1.15;
      el.style.transform = `translate3d(${spreadX.toFixed(1)}px, ${dropY.toFixed(1)}px, 0) scale(${sc.toFixed(2)})`;
      el.style.opacity = (t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 0.88).toFixed(2);
    });
  };

  // Extra Feature #2: Mouse Look (Desktop cockpit shift + gentle 3D tilt)
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (isMobile || liteMode || reducedMotion || window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    if (cockpitTiltRef.current) {
      gsap.to(cockpitTiltRef.current, {
        x: nx * -18,
        y: ny * -10,
        rotateY: nx * 3.5,
        rotateX: ny * -2.2,
        duration: 0.45,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
    if (backdropParallaxRef.current) {
      gsap.to(backdropParallaxRef.current, {
        x: nx * 12,
        y: ny * 7,
        duration: 0.55,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };

  const handleMouseLeave = () => {
    if (cockpitTiltRef.current) {
      gsap.to(cockpitTiltRef.current, {
        x: 0,
        y: 0,
        rotateY: 0,
        rotateX: 0,
        duration: 0.5,
        ease: 'power3.out',
      });
    }
    if (backdropParallaxRef.current) {
      gsap.to(backdropParallaxRef.current, {
        x: 0,
        y: 0,
        duration: 0.5,
        ease: 'power3.out',
      });
    }
  };

  const jumpToScene = (targetProgress: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const targetY = st.start + (st.end - st.start) * targetProgress;
    if (onScrollToY) {
      onScrollToY(targetY);
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const handleReplayClick = () => {
    const st = triggerRef.current;
    if (st) {
      if (onScrollToY) {
        onScrollToY(st.start);
      } else {
        window.scrollTo({ top: st.start, behavior: 'smooth' });
      }
      return;
    }
    if (onReplayDrive) {
      onReplayDrive();
    } else if (sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Reduced-Motion Fallback: Four static illustrated frames stacked one below the other
  if (reducedMotion) {
    return (
      <section
        id="experience"
        ref={sectionRef}
        data-section-index="08"
        className="relative py-20 lg:py-28 bg-[#111111] text-[#F5F1EA]"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <SectionEyebrow label="CINEMATIC EXPERIENCE · THE NIGHT DRIVE" dark partIcon="headlight" className="mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DRIVE_SCENES.map((sc) => (
              <div
                key={sc.id}
                className="rounded-[28px] bg-[#191816] border border-white/12 p-7 flex flex-col justify-between min-h-[260px]"
              >
                <div>
                  <span className="font-mono-tabular text-xs font-bold text-[#F45116] uppercase tracking-[0.16em]">
                    {sc.eyebrow}
                  </span>
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                    {sc.tokens.map((t, i) => (
                      <span key={i} className={t.accent ? 'text-[#F45116]' : ''}>
                        {t.text}{' '}
                      </span>
                    ))}
                  </h2>
                  <p className="mt-3 text-sm text-[#F5F1EA]/75 leading-relaxed">{sc.subtitle}</p>
                </div>

                {sc.id === 'city' && (
                  <p className="mt-6 pt-4 border-t border-white/10 font-display text-sm font-semibold text-[#F5F1EA]/90">
                    Where engineering meets emotion.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const currentScene = DRIVE_SCENES[activeSceneIdx];

  return (
    <section
      id="experience"
      ref={sectionRef}
      data-section-index="08"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[100svh] min-h-[640px] flex flex-col justify-between overflow-hidden bg-[#111111] text-[#F5F1EA]"
    >
      {/* Top & Bottom Cinema Letterbox Bars (slide in while driving) */}
      <div
        ref={barTopRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-8 sm:h-10 bg-black z-30 origin-top"
        style={{ transform: 'scaleY(0)' }}
      />
      <div
        ref={barBottomRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-8 sm:h-10 bg-black z-30 origin-bottom"
        style={{ transform: 'scaleY(0)' }}
      />

      {/* Base Environment & Parallax Stage */}
      <div ref={backdropParallaxRef} className="absolute inset-0 overflow-hidden pointer-events-none will-change-transform">
        {/* Preserved Ken Burns Cinematic Photo Backdrop */}
        <div ref={mediaRef} className="w-full h-full will-change-transform">
          <SmartImage
            src={AOA_IMAGES.cinematic.src}
            alt={AOA_IMAGES.cinematic.alt}
            loading="lazy"
            fallbackTitle="The Night Drive"
            onLoad={() => ScrollTrigger.refresh()}
            className="w-full h-full object-cover opacity-30 contrast-[1.15]"
          />
        </div>

        {/* SCENE 1: Thin Orange Dawn Horizon Glow */}
        <div
          ref={dawnHorizonRef}
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[26%] h-44 origin-bottom"
          style={{
            background:
              'radial-gradient(ellipse 75% 85% at 50% 100%, rgba(244,81,22,0.52) 0%, rgba(245,241,234,0.14) 48%, transparent 80%)',
          }}
        />

        {/* SCENE 2: Perspective Highway + Speed Lines + Roadside Light Posts / Trees */}
        <div
          ref={highwayLayerRef}
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[14%] top-[44%] opacity-0 overflow-hidden"
        >
          {/* Tilted 3D-Perspective Asphalt Surface */}
          <div
            ref={roadPlaneRef}
            className="relative mx-auto w-[340px] sm:w-[460px] h-full border-x-[3px] border-[#F45116]/65 bg-gradient-to-b from-[#0E0D0C]/40 to-[#1D1B18]"
          >
            {ROAD_DASHES.map((d) => (
              <div
                key={d}
                ref={(el) => {
                  roadDashRefs.current[d] = el;
                }}
                className="absolute left-1/2 top-0 w-2 h-12 rounded-full bg-[#F5F1EA]"
              />
            ))}
          </div>

          {/* Roadside Light Posts & Geometric Pine Silhouettes (Left & Right) */}
          <div className="absolute inset-x-0 top-4 flex justify-center">
            {ROADSIDE_PAIRS.map((idx) => (
              <React.Fragment key={idx}>
                <div
                  ref={(el) => {
                    roadsideLeftRefs.current[idx] = el;
                  }}
                  className="absolute top-0 flex items-end gap-2"
                >
                  <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-b-[26px] border-l-transparent border-r-transparent border-b-[#1D1B18]" />
                  <div className="w-1 h-12 bg-[#2B2926] relative">
                    <span className="absolute -top-1 -right-2 w-3 h-1.5 rounded-full bg-[#F45116]" />
                  </div>
                </div>
                <div
                  ref={(el) => {
                    roadsideRightRefs.current[idx] = el;
                  }}
                  className="absolute top-0 flex items-end gap-2"
                >
                  <div className="w-1 h-12 bg-[#2B2926] relative">
                    <span className="absolute -top-1 -left-2 w-3 h-1.5 rounded-full bg-[#F45116]" />
                  </div>
                  <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-b-[26px] border-l-transparent border-r-transparent border-b-[#1D1B18]" />
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* Orange Radiating Speed Lines from Vanishing Center */}
          <div className="absolute left-1/2 top-6">
            {SPEED_LINE_ANGLES.map((_, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  speedLineRefs.current[idx] = el;
                }}
                className="absolute left-0 top-0 w-44 sm:w-64 h-[2px] origin-left bg-gradient-to-r from-transparent via-[#F45116] to-[#F5F1EA]/70"
              />
            ))}
          </div>
        </div>

        {/* SCENE 3: Tunnel-Vision Rushing Orange Ring Lights */}
        <div
          ref={tunnelLayerRef}
          aria-hidden="true"
          className="absolute inset-0 opacity-0 overflow-hidden"
        >
          {TUNNEL_RINGS.map((r) => (
            <div
              key={r}
              ref={(el) => {
                tunnelRingRefs.current[r] = el;
              }}
              className="absolute left-1/2 top-[48%] w-[360px] h-[230px] rounded-[46%] border-[4px] border-[#F45116] shadow-[0_0_16px_rgba(244,81,22,0.55)] will-change-transform"
            />
          ))}
        </div>

        {/* SCENE 4: Night City Skyline + Bokeh + Light Rain + Lens Flare */}
        <div
          ref={cityLayerRef}
          aria-hidden="true"
          className="absolute inset-0 opacity-0 overflow-hidden"
        >
          {/* Back Skyline Silhouette */}
          <svg
            ref={skylineBackRef}
            viewBox="0 0 1200 320"
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-x-0 bottom-[18%] w-full h-[54%] opacity-75"
          >
            <path
              d="M0 320 V190 H70 V140 H130 V210 H190 V95 H265 V180 H320 V120 H410 V200 H490 V75 H570 V175 H640 V110 H725 V190 H790 V88 H875 V165 H945 V125 H1030 V205 H1110 V145 H1200 V320 Z"
              fill="#191816"
            />
          </svg>

          {/* Front Skyline + Glowing Windows */}
          <svg
            ref={skylineFrontRef}
            viewBox="0 0 1200 320"
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-x-0 bottom-[18%] w-full h-[50%]"
          >
            <path
              d="M0 320 V220 H95 V130 H175 V230 H250 V155 H340 V210 H430 V115 H515 V225 H610 V145 H705 V200 H815 V125 H905 V215 H990 V160 H1095 V230 H1200 V320 Z"
              fill="#111111"
            />
            {[
              { x: 118, y: 155, w: 10, h: 12, c: '#F45116' },
              { x: 142, y: 178, w: 10, h: 12, c: '#F5F1EA' },
              { x: 280, y: 175, w: 12, h: 10, c: '#F45116' },
              { x: 454, y: 140, w: 14, h: 14, c: '#F5F1EA' },
              { x: 478, y: 168, w: 10, h: 12, c: '#F45116' },
              { x: 642, y: 165, w: 12, h: 12, c: '#F45116' },
              { x: 842, y: 150, w: 14, h: 14, c: '#F5F1EA' },
              { x: 868, y: 180, w: 12, h: 12, c: '#F45116' },
              { x: 1020, y: 185, w: 12, h: 12, c: '#F5F1EA' },
            ].map((win, idx) => (
              <rect
                key={idx}
                x={win.x}
                y={win.y}
                width={win.w}
                height={win.h}
                rx="2"
                fill={win.c}
                opacity="0.75"
              />
            ))}
          </svg>

          {/* Soft Bokeh Circles (orange & ivory, disabled in liteMode) */}
          {!liteMode &&
            BOKEH_LIGHTS.map((b, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  bokehRefs.current[idx] = el;
                }}
                style={{
                  left: b.x,
                  top: b.y,
                  width: b.size,
                  height: b.size,
                  backgroundColor: b.color,
                  opacity: b.op,
                  filter: 'blur(3px)',
                }}
                className="absolute rounded-full will-change-transform"
              />
            ))}

          {/* Passing Lens-Flare Streak */}
          <div
            ref={lensFlareRef}
            className="absolute top-[36%] left-0 w-72 h-1.5 rounded-full opacity-0"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #F45116 45%, #F5F1EA 65%, transparent 100%)',
            }}
          />

          {/* Light Rain on Windshield (Desktop only, !liteMode) */}
          {!liteMode && !isMobile && (
            <div ref={rainLayerRef} className="absolute inset-0 opacity-0">
              {RAIN_STREAKS.map((r, idx) => (
                <div
                  key={r.id}
                  ref={(el) => {
                    rainDropRefs.current[idx] = el;
                  }}
                  style={{ left: r.left, top: r.top, height: r.len }}
                  className="absolute w-[1.5px] rounded-full bg-gradient-to-b from-transparent via-[#F5F1EA]/70 to-[#F45116]/60 will-change-transform"
                />
              ))}
            </div>
          )}
        </div>

        {/* Windshield Light Reflection Streak (Scene 3 Tunnel) */}
        <div
          ref={windshieldStreakRef}
          aria-hidden="true"
          className="absolute top-[22%] left-0 w-64 h-6 rounded-full opacity-0"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(244,81,22,0.55) 50%, rgba(245,241,234,0.45) 75%, transparent 100%)',
          }}
        />

        {/* Tightening Radial Vignette */}
        <div
          ref={vignetteRef}
          aria-hidden="true"
          className="absolute inset-0 will-change-transform"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(17,17,17,0.08) 18%, rgba(17,17,17,0.68) 60%, rgba(17,17,17,0.96) 90%)',
          }}
        />

        {/* Preserved Sweeping Racing-Orange Light Streak */}
        <div
          ref={sweepRef}
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-[42vw] mix-blend-screen"
          style={{
            background:
              'linear-gradient(105deg, transparent 0%, rgba(244,81,22,0.06) 35%, rgba(244,81,22,0.4) 50%, rgba(255,148,77,0.2) 56%, transparent 78%)',
          }}
        />
      </div>

      {/* Preserved Dual Opposite-Direction Giant Outlined Marquees */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-[20%] z-[5] space-y-1 opacity-30 overflow-hidden"
      >
        <div ref={row1SkewRef} className="will-change-transform">
          <div ref={row1Ref} className="whitespace-nowrap will-change-transform">
            <span className="font-display font-extrabold text-[clamp(2.4rem,5.2vw,4.6rem)] leading-none tracking-[-0.04em] text-outline-light">
              {MARQUEE_TEXT}
            </span>
          </div>
        </div>
        <div ref={row2SkewRef} className="will-change-transform">
          <div ref={row2Ref} className="whitespace-nowrap will-change-transform">
            <span className="font-display font-extrabold text-[clamp(2.4rem,5.2vw,4.6rem)] leading-none tracking-[-0.04em] text-outline-orange">
              {MARQUEE_TEXT}
            </span>
          </div>
        </div>
      </div>

      {/* Subtle SVG Film Grain Overlay (Desktop only, disabled in liteMode) */}
      {!liteMode && !isMobile && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15] opacity-[0.045]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      )}

      {/* Scene-Change Orange Light-Flash Wipe */}
      <div
        ref={sceneFlashRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[25] opacity-0"
        style={{
          background:
            'linear-gradient(95deg, transparent 0%, rgba(244,81,22,0.52) 50%, rgba(245,241,234,0.35) 75%, transparent 100%)',
        }}
      />

      {/* Interior Cockpit Framing, Mirror, Gauges, Wipers, Steering Wheel */}
      <NightDriveCockpit
        cockpitTiltRef={cockpitTiltRef}
        mirrorWrapRef={mirrorWrapRef}
        mirrorCarRef={mirrorCarRef}
        dashStreakRef={dashStreakRef}
        rpmNeedleRef={rpmNeedleRef}
        rpmTextRef={rpmTextRef}
        speedNeedleRef={speedNeedleRef}
        speedTextRef={speedTextRef}
        steeringWheelRef={steeringWheelRef}
        headlightGlowRef={headlightGlowRef}
        wiperLeftRef={wiperLeftRef}
        wiperRightRef={wiperRightRef}
        showWipers={!isMobile}
      />

      {/* Extra Feature #1: Vertical Scene Progress Strip (Dawn, Highway, Tunnel, City) */}
      <nav
        aria-label="Night Drive Scenes"
        className="hidden sm:flex flex-col gap-3 absolute left-5 lg:left-8 top-1/2 -translate-y-1/2 z-30"
      >
        {DRIVE_SCENES.map((sc, idx) => {
          const isCurrent = idx === activeSceneIdx;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => jumpToScene(sc.targetProgress)}
              data-cursor="interactive"
              className="group flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F45116] rounded-full px-1 py-0.5"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'bg-[#F45116] scale-125 shadow-[0_0_12px_rgba(244,81,22,0.9)]'
                    : 'bg-[#F5F1EA]/30 group-hover:bg-[#F5F1EA]/70'
                }`}
              />
              <span
                className={`font-mono-tabular text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  isCurrent ? 'text-white font-bold' : 'text-[#F5F1EA]/45 group-hover:text-[#F5F1EA]/80'
                }`}
              >
                {sc.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Main Typographic Headline Overlay (Split-word mask reveal per scene + Chromatic Aberration in Tunnel) */}
      <div className="relative z-30 max-w-[1440px] mx-auto w-full px-5 sm:px-16 lg:px-24 pt-20 sm:pt-28 pointer-events-none">
        <SectionEyebrow label={`THE NIGHT DRIVE · ${currentScene.eyebrow}`} dark partIcon="headlight" className="mb-3" />

        <div ref={headlineStageRef} className="relative">
          {/* Subtle Chromatic Aberration Layer in Scene 3 Tunnel */}
          <div
            ref={aberrationRef}
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 opacity-0 font-display font-extrabold text-[clamp(2.25rem,5.2vw,4.8rem)] leading-[0.98] tracking-[-0.04em] text-[#F45116]"
            style={{ transform: 'translate3d(-3px, 1px, 0)' }}
          >
            {currentScene.tokens.map((t) => t.text).join(' ')}
          </div>

          <h2
            key={currentScene.id}
            className="font-display font-extrabold text-[clamp(2.25rem,5.2vw,4.8rem)] leading-[0.98] tracking-[-0.04em] text-[#F5F1EA] max-w-4xl"
            style={{ textWrap: 'balance' }}
          >
            <span className="split-line-mask">
              {currentScene.tokens.map((token, idx) => (
                <React.Fragment key={idx}>
                  <span className="split-word-mask">
                    <span className={`night-word-anim ${token.accent ? 'text-[#F45116]' : ''}`}>
                      {token.text}
                    </span>
                  </span>
                  {idx < currentScene.tokens.length - 1 ? ' ' : ''}
                </React.Fragment>
              ))}
            </span>
          </h2>
        </div>

        <p className="mt-3 text-sm sm:text-base text-[#F5F1EA]/75 max-w-md leading-relaxed">
          {currentScene.subtitle}
        </p>

        {/* Scene 4 End Glass Overlay: "Where engineering meets emotion." + Replay Drive Button */}
        <div
          ref={finalOverlayRef}
          style={{ opacity: 0, pointerEvents: 'none' }}
          className="mt-6 inline-flex flex-wrap items-center gap-4 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-5 py-2.5"
        >
          <span className="font-display text-sm sm:text-base font-bold text-[#F5F1EA]">
            Where engineering meets emotion.
          </span>
          <MagneticButton
            type="button"
            liquid={!liteMode}
            onClick={handleReplayClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-xs font-bold shadow-[0_10px_24px_-8px_rgba(244,81,22,0.8)]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Replay Drive</span>
          </MagneticButton>
        </div>
      </div>
    </section>
  );
};
