import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Flag, Gauge, Play, RotateCcw, Sparkles, Trophy, Zap } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { TiltShineCard } from './ui/TiltShineCard';
import { OdometerNumber } from './ui/OdometerNumber';
import { MagneticButton } from './ui/MagneticButton';
import { DriverAvatarSvg } from './race/DriverAvatarSvg';
import {
  computeEffectiveStats,
  interpolateTimelineProgress,
  RACE_CARS,
  simulateThreeLapRace,
  TRACK_LAYOUTS,
  type CarId,
  type RaceSimulationResult,
  type TrackId,
  type TuningAllocation,
} from './race/raceData';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

interface EngineeringSectionProps {
  blueprintMode?: boolean;
  liteMode?: boolean;
  onToggleLiteMode?: () => void;
  onAutoEnableLiteMode?: () => void;
}

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${8 + ((idx * 37) % 84)}%`,
  delay: (idx % 6) * 0.06,
  color: idx % 3 === 0 ? '#F45116' : idx % 3 === 1 ? '#F5F1EA' : '#FF8A3D',
  rot: (idx % 2 === 0 ? 1 : -1) * (40 + (idx % 5) * 35),
}));

/**
 * Upgraded Engineering Section: ENGINEERING RACE
 * Preserves the 3 Engineering disciplines (Aerodynamics / Powertrain / Intelligent Tech)
 * mapped to 3 illustrated drivers & race cars (Kai/AERO, Rex/POWER, Nova/AI),
 * featuring a deterministic 3-lap GSAP MotionPath simulator, hologram telemetry scan, track switcher, tuning budget, and podium.
 */
export const EngineeringSection: React.FC<EngineeringSectionProps> = ({
  blueprintMode = false,
  liteMode: externalLiteMode,
  onToggleLiteMode,
  onAutoEnableLiteMode,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackDrawRef = useRef<SVGPathElement | null>(null);
  const motionPathRef = useRef<SVGPathElement | null>(null);
  const hologramBeamRef = useRef<HTMLDivElement | null>(null);
  const hologramHudRef = useRef<HTMLDivElement | null>(null);
  const carGroupRefs = useRef<Record<CarId, SVGGElement | null>>({
    aero: null,
    power: null,
    ai: null,
  });
  const trailPolyRefs = useRef<Record<CarId, SVGPolylineElement | null>>({
    aero: null,
    power: null,
    ai: null,
  });
  const confettiRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const trailPointsRef = useRef<Record<CarId, string[]>>({
    aero: [],
    power: [],
    ai: [],
  });

  const [activeDisciplineIdx, setActiveDisciplineIdx] = useState(0);
  const [trackId, setTrackId] = useState<TrackId>('speedway');
  const [tuning, setTuning] = useState<TuningAllocation>({ aero: 4, power: 3, ai: 3 });
  const [prediction, setPrediction] = useState<CarId>('aero');
  const [localLite, setLocalLite] = useState(false);
  const liteMode = externalLiteMode ?? localLite;

  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inView, setInView] = useState(true);
  const [raceStatus, setRaceStatus] = useState<'idle' | 'demo' | 'racing' | 'finished'>('idle');
  const [currentLap, setCurrentLap] = useState(1);
  const [totalLaps, setTotalLaps] = useState(3);
  const [overtakeMsg, setOvertakeMsg] = useState<string | null>(null);
  const [liveRows, setLiveRows] = useState<
    { carId: CarId; progress: number; gapSec: number }[]
  >([
    { carId: 'aero', progress: 0, gapSec: 0 },
    { carId: 'power', progress: 0, gapSec: 0 },
    { carId: 'ai', progress: 0, gapSec: 0 },
  ]);
  const [simResult, setSimResult] = useState<RaceSimulationResult | null>(null);
  const [ariaAnnouncement, setAriaAnnouncement] = useState('');

  const raceRafRef = useRef(0);
  const racePausedElapsedRef = useRef(0);
  const raceLastTickRef = useRef(0);
  const activeSimRef = useRef<RaceSimulationResult | null>(null);
  const activeLapsRef = useRef(3);
  const shownOvertakesRef = useRef<Set<number>>(new Set());
  const demoTriggeredRef = useRef(false);
  const lowFpsCountRef = useRef(0);

  const selectedTrack = useMemo(
    () => TRACK_LAYOUTS.find((t) => t.id === trackId) || TRACK_LAYOUTS[0],
    [trackId]
  );

  const totalUsedPoints = tuning.aero + tuning.power + tuning.ai;
  const remainingPoints = Math.max(0, 10 - totalUsedPoints);

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 768);
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, []);

  // Viewport IntersectionObserver: pauses live animations cleanly when off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Heading reveal + ScrollTrigger discipline focus + auto demo lap on scroll into view
  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      const words = sectionRef.current?.querySelectorAll('.eng-word-anim');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.04,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      // Highlight the 3 Engineering disciplines smoothly as user scrolls past the top of section
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 68%',
        end: 'bottom 35%',
        onUpdate: (self) => {
          const p = self.progress;
          setActiveDisciplineIdx(p < 0.33 ? 0 : p < 0.67 ? 1 : 2);
        },
      });

      // Trigger one short 1-lap demo race automatically when scrolled into view
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 60%',
        once: true,
        onEnter: () => {
          if (!demoTriggeredRef.current) {
            demoTriggeredRef.current = true;
            startRaceInternal(1, true);
          }
        },
      });
    }, sectionRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Draw track with stroke-dashoffset whenever Track Shape changes
  useEffect(() => {
    const pathEl = trackDrawRef.current;
    if (!pathEl) return;

    trailPointsRef.current = { aero: [], power: [], ai: [] };
    (['aero', 'power', 'ai'] as CarId[]).forEach((id) => {
      const poly = trailPolyRefs.current[id];
      if (poly) poly.setAttribute('points', '');
    });

    const ctx = gsap.context(() => {
      // Position all 3 cars cleanly at start grid
      (['aero', 'power', 'ai'] as CarId[]).forEach((id, idx) => {
        const carNode = carGroupRefs.current[id];
        if (!carNode || !motionPathRef.current) return;
        gsap.set(carNode, {
          motionPath: {
            path: motionPathRef.current,
            align: motionPathRef.current,
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
            start: Math.max(0, 0.99 - idx * 0.015),
            end: Math.max(0, 0.99 - idx * 0.015),
          },
        });
      });

      if (reducedMotion) return;
      const len = pathEl.getTotalLength();
      gsap.fromTo(
        pathEl,
        { strokeDasharray: len, strokeDashoffset: len },
        { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out' }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [trackId, isMobile, liteMode, reducedMotion]);

  // Feature #3: Hologram scan beam & data label flicker on discipline, driver, or track switch
  useEffect(() => {
    if (reducedMotion || liteMode) return;
    const beam = hologramBeamRef.current;
    const hud = hologramHudRef.current;
    if (!beam || !hud) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(
        beam,
        { xPercent: -120, opacity: 0 },
        { xPercent: 580, opacity: 0.92, duration: 0.95, ease: 'power2.inOut' }
      ).to(beam, { opacity: 0, duration: 0.2 }, '-=0.18');

      tl.fromTo(
        hud,
        { opacity: 0 },
        { opacity: 1, duration: 0.12, ease: 'none' },
        0.1
      )
        .to(hud, { opacity: 0.35, duration: 0.06, ease: 'none' })
        .to(hud, { opacity: 0.95, duration: 0.1, ease: 'none' })
        .to(hud, { opacity: 0.55, duration: 0.85, ease: 'power1.out' });
    }, sectionRef);

    return () => ctx.revert();
  }, [trackId, activeDisciplineIdx, prediction, liteMode, reducedMotion]);

  // Confetti burst on win (skipped if reducedMotion or liteMode)
  useEffect(() => {
    if (raceStatus !== 'finished' || reducedMotion || liteMode) return;
    const ctx = gsap.context(() => {
      confettiRefs.current.forEach((el, idx) => {
        if (!el) return;
        const piece = CONFETTI_PIECES[idx];
        gsap.fromTo(
          el,
          { y: -16, x: 0, opacity: 1, rotation: 0, scale: 0.7 },
          {
            y: 160 + (idx % 4) * 28,
            x: (idx % 2 === 0 ? 1 : -1) * (24 + (idx % 5) * 14),
            opacity: 0,
            rotation: piece.rot,
            scale: 1,
            duration: 1.35,
            delay: piece.delay,
            ease: 'power2.out',
          }
        );
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [raceStatus, reducedMotion, liteMode]);

  const stopRaceLoop = useCallback(() => {
    cancelAnimationFrame(raceRafRef.current);
  }, []);

  const startRaceInternal = useCallback(
    (lapsToRun = 3, isAutoDemo = false) => {
      stopRaceLoop();
      demoTriggeredRef.current = true;
      const sim = simulateThreeLapRace(selectedTrack, tuning, lapsToRun);
      activeSimRef.current = sim;
      activeLapsRef.current = lapsToRun;
      racePausedElapsedRef.current = 0;
      raceLastTickRef.current = performance.now();
      shownOvertakesRef.current = new Set();
      trailPointsRef.current = { aero: [], power: [], ai: [] };

      setSimResult(null);
      setTotalLaps(lapsToRun);
      setCurrentLap(1);
      setOvertakeMsg(null);
      setRaceStatus(isAutoDemo ? 'demo' : 'racing');
      setAriaAnnouncement(
        isAutoDemo
          ? `Demo lap started on ${selectedTrack.name}.`
          : `3-lap race started on ${selectedTrack.name}.`
      );

      // Instant text-only result under prefers-reduced-motion
      if (reducedMotion) {
        setSimResult(sim);
        setRaceStatus('finished');
        setCurrentLap(lapsToRun);
        const w = RACE_CARS.find((c) => c.id === sim.podium[0].carId)!;
        setAriaAnnouncement(
          `Race complete on ${selectedTrack.name}. Winner: ${w.name} driven by ${w.driverName}.`
        );
        return;
      }
    },
    [reducedMotion, selectedTrack, stopRaceLoop, tuning]
  );

  // Fixed-step animation loop that runs ONLY when actively racing and visible in viewport
  useEffect(() => {
    const active = raceStatus === 'racing' || raceStatus === 'demo';
    if (!active || !inView || reducedMotion || !activeSimRef.current) {
      stopRaceLoop();
      return;
    }

    const sim = activeSimRef.current;
    const pathEl = motionPathRef.current;
    if (!pathEl) return;
    const totalLen = pathEl.getTotalLength();
    const lapsCount = activeLapsRef.current;
    raceLastTickRef.current = performance.now();

    let prevHudSync = 0;

    const step = (now: number) => {
      const rawDt = Math.min(0.06, (now - raceLastTickRef.current) / 1000);
      raceLastTickRef.current = now;

      // Auto-enable Lite Mode if sustained FPS < 40
      if (rawDt > 0.026 && !liteMode) {
        lowFpsCountRef.current += 1;
        if (lowFpsCountRef.current > 18) {
          if (onAutoEnableLiteMode) onAutoEnableLiteMode();
          else setLocalLite(true);
        }
      } else {
        lowFpsCountRef.current = Math.max(0, lowFpsCountRef.current - 1);
      }

      racePausedElapsedRef.current += rawDt;
      const elapsed = racePausedElapsedRef.current;

      const positions: { carId: CarId; progress: number; timeEst: number }[] = [];

      sim.outcomes.forEach((outcome) => {
        const totalProg = interpolateTimelineProgress(outcome.timeline, elapsed);
        const lapFrac = (totalProg * lapsCount) % 1;
        const pointDist = (totalProg >= 1 ? 0.998 : lapFrac) * totalLen;
        const pt = pathEl.getPointAtLength(pointDist);
        const ahead = pathEl.getPointAtLength((pointDist + 4) % totalLen);
        const angleDeg = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;

        const carEl = carGroupRefs.current[outcome.carId];
        if (carEl) {
          carEl.setAttribute(
            'transform',
            `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`
          );
        }

        // Update light trail unless Lite Mode or mobile
        const poly = trailPolyRefs.current[outcome.carId];
        if (poly) {
          if (!liteMode && !isMobile) {
            const arr = trailPointsRef.current[outcome.carId];
            arr.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
            if (arr.length > 18) arr.shift();
            poly.setAttribute('points', arr.join(' '));
          } else {
            poly.setAttribute('points', '');
          }
        }

        positions.push({
          carId: outcome.carId,
          progress: totalProg,
          timeEst: outcome.totalTimeSec * totalProg,
        });
      });

      // Check for scheduled overtake banner
      sim.overtakes.forEach((ov, idx) => {
        if (!shownOvertakesRef.current.has(idx) && elapsed >= ov.elapsedSec) {
          shownOvertakesRef.current.add(idx);
          const passer = RACE_CARS.find((c) => c.id === ov.passerId)!;
          setOvertakeMsg(`Overtake! ${passer.driverName} (${passer.name}) takes P1`);
          window.setTimeout(() => setOvertakeMsg(null), 1500);
        }
      });

      // Sync leaderboard & lap readout at ~12Hz so React stays ultra-light
      if (now - prevHudSync > 85) {
        prevHudSync = now;
        const sorted = [...positions].sort((a, b) => b.progress - a.progress);
        const leadProg = sorted[0].progress;
        setCurrentLap(Math.min(lapsCount, Math.floor(leadProg * lapsCount) + 1));
        setLiveRows(
          sorted.map((item, idx) => ({
            carId: item.carId,
            progress: item.progress,
            gapSec: idx === 0 ? 0 : Number(((leadProg - item.progress) * sim.totalDurationSec).toFixed(2)),
          }))
        );
      }

      if (elapsed >= sim.totalDurationSec) {
        setSimResult(sim);
        setRaceStatus('finished');
        setCurrentLap(lapsCount);
        setLiveRows(
          sim.podium.map((o, idx) => ({
            carId: o.carId,
            progress: 1,
            gapSec: idx === 0 ? 0 : Number((o.totalTimeSec - sim.podium[0].totalTimeSec).toFixed(2)),
          }))
        );
        const winnerCar = RACE_CARS.find((c) => c.id === sim.podium[0].carId)!;
        setAriaAnnouncement(
          `Checkered flag on ${sim.track.name}. Winner: ${winnerCar.name} with driver ${winnerCar.driverName}.`
        );
        return;
      }

      raceRafRef.current = requestAnimationFrame(step);
    };

    raceRafRef.current = requestAnimationFrame(step);
    return () => stopRaceLoop();
  }, [raceStatus, inView, reducedMotion, liteMode, isMobile, stopRaceLoop, onAutoEnableLiteMode]);

  const handleSliderChange = (carId: CarId, nextVal: number) => {
    const otherTotal = totalUsedPoints - tuning[carId];
    const clamped = Math.max(0, Math.min(10 - otherTotal, nextVal));
    setTuning((prev) => ({ ...prev, [carId]: clamped }));
  };

  const handleLiteToggle = () => {
    if (onToggleLiteMode) onToggleLiteMode();
    else setLocalLite((prev) => !prev);
  };

  const activeTrackD =
    isMobile || liteMode ? selectedTrack.simplePathD : selectedTrack.pathD;

  const winnerCarId = simResult?.podium[0].carId;
  const predictionCorrect = winnerCarId ? prediction === winnerCarId : null;

  return (
    <section
      id="engineering"
      ref={sectionRef}
      data-section-index="05"
      className="relative py-20 lg:py-28 overflow-hidden section-wipe-surface"
    >
      <div className="max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12">
        {/* Header + Track Shape Selector + Lite Mode */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <SectionEyebrow label="ENGINEERING RACE" partIcon="piston" className="mb-4" />
            <SplitHeading
              as="h2"
              outlineToFill
              wordClassName="split-word-inner eng-word-anim"
              className="font-display font-extrabold text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.03] tracking-[-0.035em] text-[#111111]"
              lines={[
                { tokens: [{ text: 'Three Disciplines.' }] },
                { tokens: [{ text: 'One' }, { text: 'Live Circuit.', accent: true }] },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {TRACK_LAYOUTS.map((trk) => {
              const selected = trk.id === trackId;
              return (
                <button
                  key={trk.id}
                  type="button"
                  onClick={() => {
                    setTrackId(trk.id);
                    if (raceStatus === 'racing' || raceStatus === 'demo') {
                      stopRaceLoop();
                      setRaceStatus('idle');
                    }
                  }}
                  aria-pressed={selected}
                  data-cursor="interactive"
                  className={`px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[42px] ${
                    selected
                      ? 'bg-[#F45116] text-white shadow-sm'
                      : 'bg-[#F5F1EA]/90 border border-[#111111]/15 text-[#111111] hover:border-[#F45116]'
                  }`}
                >
                  {trk.name}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleLiteToggle}
              aria-pressed={liteMode}
              data-cursor="interactive"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap min-h-[42px] ${
                liteMode
                  ? 'bg-[#111111] text-[#F5F1EA] border-[#111111]'
                  : 'bg-[#F5F1EA]/85 text-[#5C5852] border-[#111111]/15 hover:text-[#111111]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
              <span>{liteMode ? 'Lite Mode: On' : 'Lite Mode'}</span>
            </button>
          </div>
        </div>

        {/* 3 Driver Personality & Engineering Discipline Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {RACE_CARS.map((car, idx) => {
            const eff = computeEffectiveStats(car, tuning);
            const isHighlighted = activeDisciplineIdx === idx;
            const isPredicted = prediction === car.id;
            return (
              <TiltShineCard
                key={car.id}
                liteMode={liteMode}
                onClick={() => {
                  setActiveDisciplineIdx(idx);
                  setPrediction(car.id);
                }}
                className={`rounded-[26px] p-5 border transition-colors duration-200 cursor-pointer ${
                  liteMode ? 'bg-[#F5F1EA]' : 'bg-[#F5F1EA]/88 backdrop-blur-md'
                } ${
                  isHighlighted || isPredicted
                    ? 'border-[#F45116] shadow-[0_18px_40px_-18px_rgba(244,81,22,0.35)]'
                    : 'border-[#111111]/12 hover:border-[#111111]/30'
                }`}
              >
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <DriverAvatarSvg carId={car.id} size={46} className="shrink-0" />
                    <div>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#F45116] block">
                        CAR {car.num} · {car.name}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#111111] leading-tight">
                        {car.driverName}{' '}
                        <span className="text-xs font-medium text-[#5C5852]">· {car.discipline}</span>
                      </h3>
                    </div>
                  </div>
                  <span
                    className="w-5 h-5 rounded-full border border-[#111111]/20 shrink-0"
                    style={{ backgroundColor: car.color }}
                    title={`${car.name} livery`}
                  />
                </div>

                <p className="relative z-10 mt-2.5 text-xs text-[#5C5852] leading-snug">
                  <strong className="text-[#111111]">{car.styleTag}:</strong> {car.strength}{' '}
                  <span className="opacity-80">({car.weakness})</span>
                </p>

                {/* 4 Stat Bars with Odometer Readout */}
                <div className="relative z-10 mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                  {[
                    { label: 'Speed', val: eff.speed },
                    { label: 'Acceleration', val: eff.acceleration },
                    { label: 'Handling', val: eff.handling },
                    { label: 'Consistency', val: eff.consistency },
                  ].map((st) => (
                    <div key={st.label}>
                      <div className="flex justify-between text-[11px] font-mono-tabular mb-0.5">
                        <span className="text-[#5C5852]">{st.label}</span>
                        <span className="font-bold text-[#111111]">
                          <OdometerNumber value={String(st.val)} liteMode={liteMode} />
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#111111]/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${st.val}%`,
                            backgroundColor: car.id === 'power' ? '#111111' : '#F45116',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </TiltShineCard>
            );
          })}
        </div>

        {/* Main Interactive Race Simulator + Leaderboard & Tuning Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: SVG Race Circuit & Live Telemetry Overlay */}
          <div className="lg:col-span-8">
            <div
              className={`relative h-full rounded-[30px] p-5 sm:p-7 overflow-hidden border ${
                blueprintMode
                  ? 'bg-[#071A38] text-[#E8F1FF] border-white/25'
                  : 'bg-[#111111] text-[#F5F1EA] border-[#111111]/15'
              } shadow-[0_28px_75px_-24px_rgba(17,17,17,0.35)]`}
            >
              {/* Top Track Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <span className="font-mono-tabular text-[11px] font-bold text-[#F45116] uppercase tracking-[0.14em]">
                    {selectedTrack.name} · {selectedTrack.subtitle}
                  </span>
                  <div className="text-xs text-[#F5F1EA]/70 mt-0.5">
                    Lap <strong className="text-white font-mono-tabular">{currentLap}</strong> /{' '}
                    <span className="font-mono-tabular">{totalLaps}</span>
                    {raceStatus === 'demo' && ' · Auto Demo Lap'}
                  </div>
                </div>

                {/* Overtake Flash or Checkered Flag */}
                <div className="flex items-center gap-2 min-h-[30px]">
                  {overtakeMsg && (
                    <span className="px-3 py-1 rounded-full bg-[#F45116] text-white text-xs font-bold animate-bounce">
                      {overtakeMsg}
                    </span>
                  )}
                  {raceStatus === 'finished' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F1EA] text-[#111111] text-xs font-bold">
                      <Flag className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
                      Checkered Flag
                    </span>
                  )}
                </div>
              </div>

              {/* Confetti Burst on Winner Reveal */}
              {raceStatus === 'finished' && !reducedMotion && !liteMode && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-10 z-20 h-48 overflow-hidden">
                  {CONFETTI_PIECES.map((c, idx) => (
                    <span
                      key={c.id}
                      ref={(el) => {
                        confettiRefs.current[idx] = el;
                      }}
                      style={{ left: c.left, backgroundColor: c.color }}
                      className="absolute top-0 w-2.5 h-4 rounded-xs"
                    />
                  ))}
                </div>
              )}

              {/* SVG Track Canvas + Feature #3 Hologram Scan Overlay */}
              <div className="relative mt-4 w-full aspect-[19/10] rounded-2xl bg-[#1A1917] border border-white/10 overflow-hidden flex items-center justify-center">
                {/* Holographic Cyan-Orange Scan Beam */}
                {!liteMode && !reducedMotion && (
                  <>
                    <div
                      ref={hologramBeamRef}
                      aria-hidden="true"
                      className="aoa-extra-anim pointer-events-none absolute inset-y-0 left-0 w-24 z-10 opacity-0"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.22) 48%, rgba(244,81,22,0.45) 54%, transparent 100%)',
                      }}
                    />
                    <div
                      ref={hologramHudRef}
                      aria-hidden="true"
                      className="aoa-extra-anim pointer-events-none absolute top-3 left-3.5 right-3.5 z-10 flex items-center justify-between font-mono-tabular text-[10px] tracking-[0.14em] text-[#38BDF8]/80 opacity-60"
                    >
                      <span>{activeDisciplineIdx === 0 ? '0.24 Cd DRAG' : activeDisciplineIdx === 1 ? '9,200 RPM PEAK' : '28.4 PSI GRIP'}</span>
                      <span className="text-[#F45116]/90">TELEMETRY SYNC · {selectedTrack.id.toUpperCase()}</span>
                    </div>
                  </>
                )}
                <svg
                  viewBox="0 0 760 400"
                  fill="none"
                  className="w-full h-full"
                  aria-label={`${selectedTrack.name} 3-car telemetry simulator`}
                >
                  {/* Track Outer Shoulder */}
                  <path
                    d={activeTrackD}
                    stroke="#2B2926"
                    strokeWidth={isMobile ? 28 : 34}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Drawn Asphalt Track Surface (stroke-dashoffset animated on select) */}
                  <path
                    ref={trackDrawRef}
                    d={activeTrackD}
                    stroke="#3C3935"
                    strokeWidth={isMobile ? 20 : 25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Reference path for MotionPath */}
                  <path ref={motionPathRef} d={activeTrackD} stroke="none" fill="none" />

                  {/* Ivory Racing Centerline */}
                  <path
                    d={activeTrackD}
                    stroke="#F5F1EA"
                    strokeOpacity="0.4"
                    strokeWidth="1.8"
                    strokeDasharray="10 10"
                  />

                  {/* Checkered Start / Finish Strip */}
                  <g transform={`translate(${selectedTrack.startX}, ${selectedTrack.startY})`}>
                    <rect x="-4" y="-15" width="8" height="30" rx="2" fill="#F5F1EA" />
                    <rect x="-4" y="-15" width="4" height="7.5" fill="#111111" />
                    <rect x="0" y="-7.5" width="4" height="7.5" fill="#111111" />
                    <rect x="-4" y="0" width="4" height="7.5" fill="#111111" />
                    <rect x="0" y="7.5" width="4" height="7.5" fill="#111111" />
                  </g>

                  {/* Colored Light Trails (disabled in Lite Mode / mobile) */}
                  {RACE_CARS.map((car) => (
                    <polyline
                      key={`trail-${car.id}`}
                      ref={(el) => {
                        trailPolyRefs.current[car.id] = el;
                      }}
                      points=""
                      fill="none"
                      stroke={car.trailColor}
                      strokeOpacity="0.55"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}

                  {/* 3 Flat-Vector Race Cars */}
                  {RACE_CARS.map((car) => (
                    <g
                      key={car.id}
                      ref={(el) => {
                        carGroupRefs.current[car.id] = el;
                      }}
                    >
                      <rect
                        x="-16"
                        y="-8.5"
                        width="32"
                        height="17"
                        rx="6"
                        fill={car.color}
                        stroke={car.id === 'power' ? '#F45116' : '#111111'}
                        strokeWidth="1.6"
                      />
                      {/* Racing Stripe & Visor Canopy */}
                      <line
                        x1="-14"
                        y1="0"
                        x2="14"
                        y2="0"
                        stroke={car.secondaryColor}
                        strokeWidth="2.6"
                      />
                      <rect x="-4" y="-5" width="11" height="10" rx="3" fill="#1B1A18" opacity="0.88" />
                      <text
                        x="-9"
                        y="2.5"
                        fontSize="6.5"
                        fontWeight="800"
                        fill={car.id === 'ai' ? '#111111' : '#FFFFFF'}
                      >
                        {car.num}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Winner Reveal + Podium + Why It Won */}
              {simResult && (
                <div className="mt-5 rounded-2xl bg-white/8 border border-white/15 p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <Trophy className="w-5 h-5 text-[#F45116] shrink-0" aria-hidden="true" />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#F45116]">
                          Why it won
                        </span>
                        <p className="text-sm text-[#F5F1EA] leading-snug">{simResult.whyWon}</p>
                      </div>
                    </div>

                    {raceStatus === 'finished' && (
                      <span
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                          predictionCorrect
                            ? 'bg-[#F45116] text-white'
                            : 'bg-white/12 text-[#F5F1EA]'
                        }`}
                      >
                        {predictionCorrect ? 'You called it!' : 'Not this time'}
                      </span>
                    )}
                  </div>

                  {/* Podium 1st, 2nd, 3rd */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {simResult.podium.map((entry, idx) => {
                      const car = RACE_CARS.find((c) => c.id === entry.carId)!;
                      const bestLap = Math.min(...entry.laps.map((l) => l.durationSec));
                      return (
                        <div
                          key={entry.carId}
                          className={`rounded-xl p-3 border flex items-center justify-between gap-2 ${
                            idx === 0
                              ? 'bg-[#F45116]/18 border-[#F45116]'
                              : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono-tabular text-sm font-extrabold text-[#F45116]">
                              {idx === 0 ? '1st' : idx === 1 ? '2nd' : '3rd'}
                            </span>
                            <DriverAvatarSvg carId={car.id} size={32} />
                            <div>
                              <span className="font-display text-xs font-bold text-white block">
                                {car.name} · {car.driverName}
                              </span>
                              <span className="font-mono-tabular text-[11px] text-[#F5F1EA]/70">
                                Best lap {bestLap.toFixed(2)}s
                              </span>
                            </div>
                          </div>
                          <span className="font-mono-tabular text-xs font-bold text-white">
                            {entry.totalTimeSec.toFixed(2)}s
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-4 text-[11px] font-mono-tabular text-[#F5F1EA]/75">
                    {simResult.decidingStats.map((stat) => (
                      <span key={stat}>{stat}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Leaderboard, 10-Point Tuning Panel & Predict Winner */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Live Leaderboard */}
            <div
              className={`rounded-[26px] border border-[#111111]/12 p-5 ${
                liteMode ? 'bg-[#F5F1EA]' : 'bg-[#F5F1EA]/88 backdrop-blur-md'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#111111] flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                  Live Leaderboard
                </span>
                <span className="font-mono-tabular text-[11px] text-[#5C5852]">
                  Lap {currentLap}/{totalLaps}
                </span>
              </div>

              <div className="space-y-2">
                {liveRows.map((row, pos) => {
                  const car = RACE_CARS.find((c) => c.id === row.carId)!;
                  return (
                    <div
                      key={row.carId}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/70 border border-[#111111]/8"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-tabular text-xs font-extrabold text-[#F45116] w-5">
                          P{pos + 1}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full border border-black/20"
                          style={{ backgroundColor: car.color }}
                        />
                        <span className="text-xs font-bold text-[#111111]">
                          {car.name} <span className="font-normal text-[#5C5852]">({car.driverName})</span>
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[#111111]">
                        {pos === 0 ? 'LEAD' : `+${row.gapSec.toFixed(2)}s`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 10-Point Upgrade Tuning Panel + Winner Prediction */}
            <div
              className={`rounded-[26px] border border-[#111111]/12 p-5 flex-1 flex flex-col justify-between ${
                liteMode ? 'bg-[#F5F1EA]' : 'bg-[#F5F1EA]/88 backdrop-blur-md'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#111111] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                    Tuning Budget
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-[#F45116]">
                    {remainingPoints} / 10 pts free
                  </span>
                </div>

                <div className="space-y-3">
                  {RACE_CARS.map((car) => (
                    <label key={car.id} className="block">
                      <div className="flex justify-between text-xs font-semibold text-[#111111] mb-1">
                        <span>
                          {car.name} ({car.driverName})
                        </span>
                        <span className="font-mono-tabular text-[#F45116]">
                          +{tuning[car.id]} pts
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={10}
                        value={tuning[car.id]}
                        onChange={(e) => handleSliderChange(car.id, Number(e.target.value))}
                        aria-label={`Tuning upgrade points for ${car.name}`}
                        className="w-full accent-[#F45116] cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                {/* Predict the Winner */}
                <div className="mt-5 pt-4 border-t border-[#111111]/10">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#5C5852] block mb-2">
                    Predict the Winner
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {RACE_CARS.map((car) => {
                      const picked = prediction === car.id;
                      return (
                        <button
                          key={car.id}
                          type="button"
                          onClick={() => setPrediction(car.id)}
                          aria-pressed={picked}
                          data-cursor="interactive"
                          className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer min-h-[40px] ${
                            picked
                              ? 'bg-[#111111] text-[#F5F1EA] border-[#111111]'
                              : 'bg-white/75 text-[#111111] border-[#111111]/15 hover:border-[#F45116]'
                          }`}
                        >
                          {car.driverName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Start Race / Race Again CTA */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <MagneticButton
                  type="button"
                  liquid={!liteMode}
                  onClick={() => startRaceInternal(3, false)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold shadow-[0_14px_28px_-10px_rgba(244,81,22,0.55)] transition-colors cursor-pointer min-h-[46px]"
                >
                  {raceStatus === 'finished' ? (
                    <>
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Race Again</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Start Race (3 Laps)</span>
                    </>
                  )}
                </MagneticButton>

                {raceStatus === 'finished' && (
                  <button
                    type="button"
                    onClick={() => setTuning({ aero: 4, power: 3, ai: 3 })}
                    data-cursor="interactive"
                    title="Reset tuning points"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-full border border-[#111111]/20 text-xs font-semibold text-[#111111] hover:border-[#F45116] transition-colors cursor-pointer min-h-[46px]"
                  >
                    <Award className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Accessible screen-reader announcement */}
        <div className="sr-only" aria-live="polite">
          {ariaAnnouncement}
        </div>
      </div>
    </section>
  );
};
