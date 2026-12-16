import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Flame,
  Gauge,
  Ghost,
  MapPin,
  Palette,
  Play,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import gsap from 'gsap';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { TiltShineCard } from './ui/TiltShineCard';
import { OdometerNumber } from './ui/OdometerNumber';
import { MagneticButton } from './ui/MagneticButton';
import { DriverAvatarSvg } from './race/DriverAvatarSvg';
import type { CarId } from './race/raceData';
import { EndlessAudioEngine } from './endless/endlessAudio';
import {
  EndlessCanvasGame,
  type LiveRunPayload,
} from './endless/EndlessCanvasGame';
import { CrashReplayCanvas } from './endless/CrashReplayCanvas';
import {
  downloadScoreCardImage,
  EndlessCarCardSvg,
  EndlessTrackPreviewSvg,
} from './endless/TrackPreviewSvg';
import {
  ACHIEVEMENTS,
  CAR_LIVERIES,
  ENDLESS_CARS,
  ENDLESS_MODES,
  ENDLESS_TRACKS,
  NITRO_FLAMES,
  UPGRADE_CATALOG,
  getUpgradedStats,
  loadEndlessSave,
  writeEndlessSave,
  type AchievementDef,
  type CarLiveryId,
  type DailyMissionState,
  type EndlessGameMode,
  type EndlessRunSummary,
  type EndlessSaveData,
  type EndlessTrackId,
  type NitroFlameId,
  type UpgradeKey,
} from './endless/endlessTypes';

type PlayScreen = 'select' | 'game' | 'garage' | 'gameover';

/**
 * Isolated React ErrorBoundary so any error inside AOA Endless cannot break the rest of the page.
 */
class GameErrorBoundary extends Component<
  { resetToken: string; onRecover: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { resetToken: string; onRecover: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetToken: string }) {
    if (prevProps.resetToken !== this.props.resetToken && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full min-h-[440px] rounded-[28px] bg-[#161513] border border-white/15 p-8 flex flex-col items-center justify-center text-center text-[#F5F1EA]">
          <Gauge className="w-10 h-10 text-[#F45116] mb-3" aria-hidden="true" />
          <h3 className="font-display text-xl font-bold">AOA Endless Telemetry Reset</h3>
          <p className="mt-2 text-sm text-[#F5F1EA]/70 max-w-md">
            The canvas encountered a safe recovery stop. Your garage progress, coins, and records remain intact.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRecover();
            }}
            className="mt-5 px-6 py-3 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold cursor-pointer"
          >
            Return to Select
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface PlayZoneSectionProps {
  liteMode: boolean;
  onToggleLiteMode: () => void;
  onGameActiveChange?: (active: boolean) => void;
}

/**
 * PLAY ZONE: AOA ENDLESS.
 * Single endless top-down Canvas 2D racing game with 3 cars, 5 tracks, 3 game modes,
 * instant mid-game track switcher, Paint & Nitro Studio, Garage upgrades, Ghost car,
 * Slipstream drafting, Overdrive boost pads, Rival interceptors, and 0.5x Crash Replay.
 */
export const PlayZoneSection: React.FC<PlayZoneSectionProps> = ({
  liteMode,
  onToggleLiteMode,
  onGameActiveChange,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const windowContentRef = useRef<HTMLDivElement | null>(null);
  const audioEngineRef = useRef<EndlessAudioEngine | null>(null);

  const [save, setSave] = useState<EndlessSaveData>(() => loadEndlessSave());
  const [screen, setScreen] = useState<PlayScreen>('select');
  const [selectedCarId, setSelectedCarId] = useState<CarId>('aero');
  const [selectedTrackId, setSelectedTrackId] = useState<EndlessTrackId>('speedway');
  const [garageCarId, setGarageCarId] = useState<CarId>('aero');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showGhost, setShowGhost] = useState(true);
  const [runSeed, setRunSeed] = useState(1);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [runSummary, setRunSummary] = useState<EndlessRunSummary | null>(null);
  const [ariaAnnouncement, setAriaAnnouncement] = useState('');

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    return () => {
      audioEngineRef.current?.stop();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.14 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const active = screen === 'game' && inView;
    onGameActiveChange?.(active);
    return () => {
      onGameActiveChange?.(false);
    };
  }, [screen, inView, onGameActiveChange]);

  // GSAP menu transitions (transform + opacity only, cleaned up via gsap.context)
  useEffect(() => {
    if (reducedMotion || !windowContentRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        windowContentRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out', clearProps: 'transform' }
      );
    }, windowContentRef);
    return () => ctx.revert();
  }, [screen, reducedMotion]);

  const getAudioEngine = useCallback(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new EndlessAudioEngine();
    }
    return audioEngineRef.current;
  }, []);

  const handleToggleSound = useCallback(() => {
    const engine = getAudioEngine();
    if (soundEnabled) {
      engine.stop();
      setSoundEnabled(false);
    } else {
      const started = engine.start();
      setSoundEnabled(started);
    }
  }, [soundEnabled, getAudioEngine]);

  const selectedCar = useMemo(
    () => ENDLESS_CARS.find((c) => c.id === selectedCarId) || ENDLESS_CARS[0],
    [selectedCarId]
  );
  const selectedTrack = useMemo(
    () => ENDLESS_TRACKS.find((t) => t.id === selectedTrackId) || ENDLESS_TRACKS[0],
    [selectedTrackId]
  );
  const selectedModeSpec = useMemo(
    () => ENDLESS_MODES.find((m) => m.id === save.selectedMode) || ENDLESS_MODES[0],
    [save.selectedMode]
  );

  const comboKey = `${selectedCarId}_${selectedTrackId}`;
  const currentComboBest = save.bestScores[comboKey] || 0;

  const startEngineRun = useCallback((overrideTrackId?: EndlessTrackId) => {
    if (overrideTrackId) setSelectedTrackId(overrideTrackId);
    setRunSummary(null);
    setRunSeed((s) => s + 1);
    setScreen('game');
  }, []);

  const handleSwitchTrackMidGame = useCallback((nextTrackId: EndlessTrackId) => {
    setSelectedTrackId(nextTrackId);
    setRunSummary(null);
    setRunSeed((s) => s + 1);
    setScreen('game');
  }, []);

  const handleSelectMode = (mode: EndlessGameMode) => {
    setSave((prev) => {
      const next = { ...prev, selectedMode: mode };
      writeEndlessSave(next);
      return next;
    });
  };

  const handleSelectLivery = (carId: CarId, liveryId: CarLiveryId) => {
    setSave((prev) => {
      const next = {
        ...prev,
        carLiveries: { ...prev.carLiveries, [carId]: liveryId },
      };
      writeEndlessSave(next);
      return next;
    });
  };

  const handleSelectFlame = (nitroFlame: NitroFlameId) => {
    setSave((prev) => {
      const next = { ...prev, nitroFlame };
      writeEndlessSave(next);
      return next;
    });
  };

  const handleGameOver = useCallback(
    (payload: LiveRunPayload) => {
      setSave((prev) => {
        const key = `${selectedCarId}_${selectedTrackId}`;
        const prevBest = prev.bestScores[key] || 0;
        const isNewBest = payload.score > prevBest;

        const nextBestScores = {
          ...prev.bestScores,
          [key]: isNewBest ? payload.score : prevBest,
        };
        const nextBestDistances = {
          ...prev.bestDistancesByTrack,
          [selectedTrackId]: Math.max(
            prev.bestDistancesByTrack[selectedTrackId] || 0,
            payload.distanceM
          ),
        };

        const nextGhosts =
          isNewBest && payload.ghostSamples.length > 1
            ? { ...prev.ghosts, [key]: payload.ghostSamples }
            : prev.ghosts;

        const nextRivalsTotal = (prev.rivalsPassedTotal || 0) + payload.rivalsPassed;

        // Evaluate daily missions
        let missionBonusCoins = 0;
        const newlyCompletedMissions: DailyMissionState[] = [];
        const nextMissions = prev.missions.map((m) => {
          if (m.claimed) return m;
          let delta = 0;
          if (m.metric === 'nearmiss') delta = payload.nearMisses;
          else if (m.metric === 'distance') delta = payload.distanceM;
          else if (m.metric === 'nitroSec') delta = payload.nitroSeconds;
          else if (m.metric === 'coins') delta = payload.coinsEarned;
          else if (m.metric === 'powerups') delta = payload.powerUpsCollected;

          const updatedProg =
            m.metric === 'distance'
              ? Math.max(m.progress, payload.distanceM)
              : Number((m.progress + delta).toFixed(1));
          const reached = updatedProg >= m.target;
          if (reached) {
            missionBonusCoins += m.reward;
            const completed = { ...m, progress: m.target, claimed: true };
            newlyCompletedMissions.push(completed);
            return completed;
          }
          return { ...m, progress: updatedProg };
        });

        // Evaluate achievements
        const unlockedSet = new Set(prev.achievements);
        const newlyUnlocked: AchievementDef[] = [];
        const maybeUnlock = (id: AchievementDef['id']) => {
          if (!unlockedSet.has(id)) {
            unlockedSet.add(id);
            const def = ACHIEVEMENTS.find((a) => a.id === id);
            if (def) newlyUnlocked.push(def);
          }
        };

        maybeUnlock('first_crash');
        if (payload.distanceM >= 1000) maybeUnlock('km1_club');
        if (payload.maxCombo >= 10) maybeUnlock('combo_10');
        if (selectedTrackId === 'storm' && payload.distanceM >= 1500) {
          maybeUnlock('storm_survivor');
        }
        if (nextRivalsTotal >= 3) maybeUnlock('rival_hunter');
        const allTracks2Km = ENDLESS_TRACKS.every(
          (t) => (nextBestDistances[t.id] || 0) >= 2000
        );
        if (allTracks2Km) maybeUnlock('track_master');

        const nextSave: EndlessSaveData = {
          ...prev,
          coins: prev.coins + payload.coinsEarned + missionBonusCoins,
          bestScores: nextBestScores,
          bestDistancesByTrack: nextBestDistances,
          rivalsPassedTotal: nextRivalsTotal,
          ghosts: nextGhosts,
          achievements: Array.from(unlockedSet),
          missions: nextMissions,
        };

        writeEndlessSave(nextSave);

        setRunSummary({
          carId: selectedCarId,
          trackId: selectedTrackId,
          mode: prev.selectedMode,
          finishReason: payload.finishReason,
          distanceM: payload.distanceM,
          score: payload.score,
          coinsEarned: payload.coinsEarned + missionBonusCoins,
          nearMisses: payload.nearMisses,
          maxCombo: payload.maxCombo,
          nitroSeconds: payload.nitroSeconds,
          powerUpsCollected: payload.powerUpsCollected,
          rivalsPassed: payload.rivalsPassed,
          boostPadsHit: payload.boostPadsHit,
          slipstreamCount: payload.slipstreamCount,
          isNewBest,
          previousBest: prevBest,
          newlyUnlockedAchievements: newlyUnlocked,
          newlyCompletedMissions,
          replayFrames: payload.replayFrames,
        });

        setAriaAnnouncement(
          `Run complete on ${selectedTrack.name} with ${selectedCar.name}. Final score ${payload.score} points, distance ${payload.distanceM} meters.${
            isNewBest ? ' New personal record!' : ''
          }`
        );

        return nextSave;
      });
      setScreen('gameover');
    },
    [selectedCarId, selectedTrackId, selectedCar.name, selectedTrack.name]
  );

  const handlePurchaseUpgrade = (carId: CarId, key: UpgradeKey) => {
    setSave((prev) => {
      const currentLevel = prev.upgrades[carId][key];
      const spec = UPGRADE_CATALOG.find((u) => u.key === key);
      if (!spec || currentLevel >= 4) return prev;
      const cost = spec.prices[currentLevel];
      if (prev.coins < cost) return prev;

      const nextSave: EndlessSaveData = {
        ...prev,
        coins: prev.coins - cost,
        upgrades: {
          ...prev.upgrades,
          [carId]: {
            ...prev.upgrades[carId],
            [key]: currentLevel + 1,
          },
        },
      };
      writeEndlessSave(nextSave);
      return nextSave;
    });
  };

  const garageCar = ENDLESS_CARS.find((c) => c.id === garageCarId) || ENDLESS_CARS[0];
  const garageCarStats = getUpgradedStats(garageCar, save.upgrades[garageCar.id]);

  return (
    <section
      id="play-zone"
      ref={sectionRef}
      data-section-index="06"
      className="relative py-20 lg:py-28 overflow-hidden section-wipe-surface"
    >
      <div className="sr-only" aria-live="polite">
        {ariaAnnouncement}
      </div>

      <div className="max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <SectionEyebrow label="PLAY ZONE · AOA ENDLESS" partIcon="wheel" className="mb-4" />
            <SplitHeading
              as="h2"
              outlineToFill
              className="font-display font-extrabold text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.03] tracking-[-0.035em] text-[#111111]"
              lines={[{ tokens: [{ text: 'Take the' }, { text: 'Wheel.', accent: true }] }]}
            />
          </div>

          {/* Quick Telemetry Summary Strip */}
          <div
            className={`flex flex-wrap items-center gap-3 rounded-[24px] border border-[#111111]/12 px-5 py-3 ${
              liteMode ? 'bg-[#F5F1EA]' : 'bg-[#F5F1EA]/90 backdrop-blur-md'
            }`}
          >
            <div className="flex items-center gap-2 pr-3 border-r border-[#111111]/10">
              <Coins className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C5852] block">
                  Coins
                </span>
                <span className="font-mono-tabular text-lg font-extrabold text-[#111111]">
                  <OdometerNumber value={save.coins.toLocaleString()} liteMode={liteMode} />
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pr-3 border-r border-[#111111]/10">
              <Trophy className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C5852] block">
                  Badges
                </span>
                <span className="font-mono-tabular text-lg font-extrabold text-[#111111]">
                  <OdometerNumber value={`${save.achievements.length}/${ACHIEVEMENTS.length}`} liteMode={liteMode} />
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleLiteMode}
              aria-pressed={liteMode}
              data-cursor="interactive"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer min-h-[38px] ${
                liteMode
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'border-[#111111]/15 text-[#111111] hover:border-[#F45116]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
              <span>{liteMode ? 'Lite: On' : 'Lite Mode'}</span>
            </button>
          </div>
        </div>

        {/* Rounded Game Window (16:9 Desktop, Tall Mobile) */}
        <div className="rounded-[32px] bg-[#111111] text-[#F5F1EA] border border-[#111111]/15 shadow-[0_32px_90px_-24px_rgba(17,17,17,0.45)] overflow-hidden min-h-[620px] lg:aspect-[16/9] flex flex-col">
          <div ref={windowContentRef} className="flex-1 flex flex-col h-full">
            {/* SCREEN 1: SELECT */}
            {screen === 'select' && (
              <div className="flex-1 flex flex-col justify-between p-5 sm:p-7 lg:p-8 gap-4">
                {/* Arcade Window Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F45116] text-white text-[11px] font-bold uppercase tracking-[0.14em]">
                      AOA ENDLESS
                    </span>
                    <span className="text-xs text-[#F5F1EA]/70 hidden sm:inline">
                      Draft cars, hit boost pads, pass Rivals, and swap tracks anytime.
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGhost((g) => !g)}
                      aria-pressed={showGhost}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                        showGhost
                          ? 'border-[#F45116] bg-[#F45116]/15 text-white'
                          : 'border-white/15 text-white/70 hover:text-white'
                      }`}
                    >
                      <Ghost className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
                      <span>{showGhost ? 'Ghost: On' : 'Ghost: Off'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleSound}
                      aria-pressed={soundEnabled}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                        soundEnabled
                          ? 'border-[#F45116] bg-[#F45116]/15 text-white'
                          : 'border-white/15 text-white/70 hover:text-white'
                      }`}
                    >
                      {soundEnabled ? (
                        <Volume2 className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{soundEnabled ? 'Sound: On' : 'Muted'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setGarageCarId(selectedCarId);
                        setScreen('garage');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/18 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
                      <span>Garage & Paint</span>
                    </button>
                  </div>
                </div>

                {/* Car Picker (3 cards) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F45116]">
                      01 · Choose Machine
                    </span>
                    <span className="text-[11px] text-[#F5F1EA]/55 font-mono-tabular">
                      Reflects Garage upgrades & custom paint
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {ENDLESS_CARS.map((car) => {
                      const active = selectedCarId === car.id;
                      const stats = getUpgradedStats(car, save.upgrades[car.id]);
                      const statRows = [
                        { label: 'Top Speed', val: stats.topSpeed },
                        { label: 'Accel', val: stats.acceleration },
                        { label: 'Handling', val: stats.handling },
                        { label: 'Nitro', val: stats.nitro },
                      ];

                      return (
                        <button
                          key={car.id}
                          type="button"
                          onClick={() => setSelectedCarId(car.id)}
                          aria-pressed={active}
                          data-card="tilt"
                          data-cursor="interactive"
                          className={`relative overflow-hidden text-left rounded-[22px] p-3.5 sm:p-4 border transition-all duration-200 cursor-pointer ${
                            active
                              ? 'bg-[#1D1B18] border-[#F45116] -translate-y-1 shadow-[0_18px_40px_-18px_rgba(244,81,22,0.55)]'
                              : 'bg-[#171614] border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5">
                              <DriverAvatarSvg carId={car.id} size={36} />
                              <div>
                                <h3 className="font-display text-base font-extrabold text-white leading-tight">
                                  {car.name}
                                </h3>
                                <span className="text-[11px] text-[#F5F1EA]/65">
                                  Driver: <strong className="text-[#F45116]">{car.driverName}</strong>
                                </span>
                              </div>
                            </div>
                            <EndlessCarCardSvg
                              carId={car.id}
                              liveryId={save.carLiveries[car.id]}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2">
                            {statRows.map((st) => (
                              <div key={st.label}>
                                <div className="flex justify-between text-[10px] font-mono-tabular text-[#F5F1EA]/70 mb-0.5">
                                  <span>{st.label}</span>
                                  <span>{st.val}</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      active ? 'bg-[#F45116]' : 'bg-[#F5F1EA]/70'
                                    }`}
                                    style={{ width: `${st.val}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Track Picker (5 cards) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F45116]">
                      02 · Select Track (Switch Anytime)
                    </span>
                    <span className="text-[11px] text-[#F5F1EA]/55 hidden sm:inline">
                      Switch tracks before or during any run
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {ENDLESS_TRACKS.map((track) => {
                      const active = selectedTrackId === track.id;
                      const bestTrackDist = save.bestDistancesByTrack[track.id] || 0;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => setSelectedTrackId(track.id)}
                          aria-pressed={active}
                          data-card="tilt"
                          data-cursor="interactive"
                          className={`relative overflow-hidden text-left rounded-[20px] p-3 border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                            active
                              ? 'bg-[#1D1B18] border-[#F45116] -translate-y-0.5 shadow-[0_14px_30px_-14px_rgba(244,81,22,0.5)]'
                              : 'bg-[#171614] border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div>
                            <EndlessTrackPreviewSvg trackId={track.id} />
                            <div className="mt-2 flex items-center justify-between gap-1">
                              <h4 className="font-display text-xs font-bold text-white truncate">
                                {track.name}
                              </h4>
                              <div className="flex items-center gap-0.5 shrink-0" aria-label={`Difficulty ${track.difficulty} of 5`}>
                                {[1, 2, 3, 4, 5].map((dot) => (
                                  <span
                                    key={dot}
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      dot <= track.difficulty ? 'bg-[#F45116]' : 'bg-white/20'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="mt-1 text-[11px] text-[#F5F1EA]/65 leading-snug">
                              {track.description}
                            </p>
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-white/8 flex items-center justify-between text-[10px] font-mono-tabular text-[#F5F1EA]/60">
                            <span>Best Distance</span>
                            <span className="text-white font-bold">{bestTrackDist} m</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Game Mode + Start Engine Footer Row */}
                <div className="pt-3 border-t border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    {/* 3 Game Modes Segmented Switcher */}
                    <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-white/8">
                      {ENDLESS_MODES.map((m) => {
                        const active = save.selectedMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSelectMode(m.id)}
                            title={m.description}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#F45116] text-white'
                                : 'text-[#F5F1EA]/70 hover:text-white'
                            }`}
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-xs">
                      <span className="text-[#F45116] font-semibold">
                        {selectedModeSpec.shortTag}:
                      </span>{' '}
                      <span className="text-[#F5F1EA]/75">{selectedModeSpec.description}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between xl:justify-end gap-3">
                    <div className="mr-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F5F1EA]/55 block">
                        Best · {selectedCar.name} / {selectedTrack.name}
                      </span>
                      <span className="font-mono-tabular text-base font-extrabold text-white">
                        {currentComboBest > 0 ? `${currentComboBest.toLocaleString()} PTS` : 'Ready to set record'}
                      </span>
                    </div>

                    <MagneticButton
                      type="button"
                      liquid={!liteMode}
                      onClick={() => startEngineRun()}
                      className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-bold shadow-[0_14px_30px_-10px_rgba(244,81,22,0.75)] cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Start Engine</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </MagneticButton>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 2: ACTIVE GAMEPLAY */}
            {screen === 'game' && (
              <GameErrorBoundary
                resetToken={`${runSeed}-${selectedCarId}-${selectedTrackId}-${save.selectedMode}`}
                onRecover={() => setScreen('select')}
              >
                <EndlessCanvasGame
                  key={`${runSeed}-${selectedCarId}-${selectedTrackId}-${save.selectedMode}`}
                  car={selectedCar}
                  track={selectedTrack}
                  mode={save.selectedMode}
                  liveryId={save.carLiveries[selectedCarId]}
                  nitroFlameId={save.nitroFlame}
                  upgrades={save.upgrades[selectedCarId]}
                  ghostSamples={save.ghosts[comboKey]}
                  showGhost={showGhost}
                  liteMode={liteMode}
                  soundEnabled={soundEnabled}
                  reducedMotion={reducedMotion}
                  inView={inView}
                  audioEngine={getAudioEngine()}
                  onToggleSound={handleToggleSound}
                  onToggleLite={onToggleLiteMode}
                  onAutoLite={() => {
                    if (!liteMode) onToggleLiteMode();
                  }}
                  onToggleGhost={() => setShowGhost((g) => !g)}
                  onSwitchTrack={handleSwitchTrackMidGame}
                  onExitToSelect={() => setScreen('select')}
                  onGameOver={handleGameOver}
                />
              </GameErrorBoundary>
            )}

            {/* SCREEN 3: GARAGE UPGRADES + PAINT & NITRO STUDIO */}
            {screen === 'garage' && (
              <div className="flex-1 flex flex-col justify-between p-5 sm:p-7 gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/10">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F45116] block">
                      TUNING & PAINT STUDIO
                    </span>
                    <h3 className="font-display text-2xl font-extrabold text-white">
                      Upgrade & Customize Fleet
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 font-mono-tabular text-sm font-bold">
                      <Coins className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                      <span>{save.coins.toLocaleString()} Coins</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setScreen('select')}
                      className="px-4 py-2 rounded-full border border-white/20 hover:border-[#F45116] text-xs font-semibold cursor-pointer"
                    >
                      Back to Select
                    </button>
                  </div>
                </div>

                {/* Car Tabs + Specs + Upgrades + Liveries */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-4 rounded-[24px] bg-[#181715] border border-white/10 p-4 sm:p-5">
                    <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/8 mb-3.5">
                      {ENDLESS_CARS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setGarageCarId(c.id)}
                          className={`flex-1 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                            garageCarId === c.id
                              ? 'bg-[#F45116] text-white'
                              : 'text-[#F5F1EA]/70 hover:text-white'
                          }`}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5">
                        <DriverAvatarSvg carId={garageCar.id} size={38} />
                        <div>
                          <div className="font-display font-bold text-lg text-white">
                            {garageCar.name}
                          </div>
                          <div className="text-xs text-[#F45116]">
                            Pilot: {garageCar.driverName}
                          </div>
                        </div>
                      </div>
                      <EndlessCarCardSvg
                        carId={garageCar.id}
                        liveryId={save.carLiveries[garageCar.id]}
                      />
                    </div>

                    <div className="space-y-2 mt-3">
                      {[
                        { label: 'Top Speed', val: garageCarStats.topSpeed, max: 100 },
                        { label: 'Acceleration', val: garageCarStats.acceleration, max: 100 },
                        { label: 'Handling', val: garageCarStats.handling, max: 100 },
                        { label: 'Nitro', val: garageCarStats.nitro, max: 100 },
                        { label: 'Max Armor HP', val: garageCarStats.maxHealth, max: 180 },
                      ].map((row) => (
                        <div key={row.label}>
                          <div className="flex justify-between text-xs font-mono-tabular mb-0.5">
                            <span className="text-[#F5F1EA]/75">{row.label}</span>
                            <span className="font-bold text-white">{row.val}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[#F45116] rounded-full transition-all duration-200"
                              style={{ width: `${Math.min(100, (row.val / row.max) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: 4 Upgrade Cards + Paint & Flame Studio */}
                  <div className="lg:col-span-8 flex flex-col gap-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {UPGRADE_CATALOG.map((u) => {
                        const lvl = save.upgrades[garageCar.id][u.key];
                        const isMax = lvl >= 4;
                        const cost = isMax ? 0 : u.prices[lvl];
                        const canAfford = !isMax && save.coins >= cost;

                        return (
                          <TiltShineCard
                            key={u.key}
                            liteMode={liteMode}
                            className="rounded-[22px] bg-[#181715] border border-white/10 p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="relative z-10">
                              <div className="flex items-center justify-between">
                                <h4 className="font-display text-base font-bold text-white">
                                  {u.label}
                                </h4>
                                <span className="font-mono-tabular text-xs font-bold text-[#F45116]">
                                  Lv {lvl}/4
                                </span>
                              </div>
                              <p className="text-xs text-[#F5F1EA]/65 mt-0.5">{u.statHint}</p>

                              <div className="grid grid-cols-4 gap-1.5 mt-3">
                                {[0, 1, 2, 3].map((idx) => (
                                  <div
                                    key={idx}
                                    className={`h-1.5 rounded-full ${
                                      idx < lvl ? 'bg-[#F45116]' : 'bg-white/12'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={!canAfford || isMax}
                              onClick={() => handlePurchaseUpgrade(garageCar.id, u.key)}
                              className={`relative z-10 w-full py-2 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                                isMax
                                  ? 'bg-white/10 text-[#F5F1EA]/55 cursor-default'
                                  : canAfford
                                  ? 'bg-[#F45116] hover:bg-[#d9410b] text-white cursor-pointer'
                                  : 'bg-white/8 text-[#F5F1EA]/40 cursor-not-allowed'
                              }`}
                            >
                              {isMax ? (
                                <span>MAXED OUT</span>
                              ) : (
                                <>
                                  <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Upgrade · {cost} Coins</span>
                                </>
                              )}
                            </button>
                          </TiltShineCard>
                        );
                      })}
                    </div>

                    {/* Paint Livery & Nitro Flame Selector */}
                    <div className="rounded-[22px] bg-[#181715] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F45116] flex items-center gap-1.5 mb-2">
                          <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{garageCar.name} Paint Livery</span>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {CAR_LIVERIES.map((liv) => {
                            const active = save.carLiveries[garageCar.id] === liv.id;
                            return (
                              <button
                                key={liv.id}
                                type="button"
                                onClick={() => handleSelectLivery(garageCar.id, liv.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-[#F45116] border-[#F45116] text-white'
                                    : 'bg-white/5 border-white/15 text-white/80 hover:border-[#F45116]'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-white/40"
                                  style={{ backgroundColor: liv.body }}
                                />
                                <span>{liv.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F45116] flex items-center gap-1.5 mb-2">
                          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Nitro Flame Exhaust</span>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {NITRO_FLAMES.map((fl) => {
                            const active = save.nitroFlame === fl.id;
                            return (
                              <button
                                key={fl.id}
                                type="button"
                                onClick={() => handleSelectFlame(fl.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-[#F45116] border-[#F45116] text-white'
                                    : 'bg-white/5 border-white/15 text-white/80 hover:border-[#F45116]'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: fl.outer }}
                                />
                                <span>{fl.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#F5F1EA]/65">
                    Changes save automatically to your browser and apply to every track.
                  </span>
                  <MagneticButton
                    type="button"
                    liquid={!liteMode}
                    onClick={() => {
                      setSelectedCarId(garageCar.id);
                      startEngineRun();
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Drive {garageCar.name} Now</span>
                  </MagneticButton>
                </div>
              </div>
            )}

            {/* SCREEN 4: GAME OVER + INSTANT TRACK SWAP + 0.5x CRASH REPLAY */}
            {screen === 'gameover' && runSummary && (
              <div className="flex-1 flex flex-col justify-between p-5 sm:p-7 gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <DriverAvatarSvg carId={runSummary.carId} size={42} />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F45116] block">
                        {runSummary.finishReason === 'timeup' ? '90S BLITZ FINISH' : 'RUN COMPLETE'} ·{' '}
                        {ENDLESS_TRACKS.find((t) => t.id === runSummary.trackId)?.name}
                      </span>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                          {runSummary.score.toLocaleString()} PTS
                        </h3>
                        {runSummary.isNewBest && (
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F45116] text-white text-[11px] font-bold uppercase tracking-wider ${
                              reducedMotion ? '' : 'animate-pulse'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            <span>NEW RECORD!</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="font-mono-tabular text-xs text-[#F5F1EA]/75">
                    Track Best:{' '}
                    <strong className="text-white">
                      {Math.max(runSummary.score, runSummary.previousBest).toLocaleString()} PTS
                    </strong>
                  </div>
                </div>

                {/* Middle Grid: Crash Replay + Telemetry + Highlights */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-5 flex flex-col">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F1EA]/65 mb-2">
                      Black-Box Replay (Last 3s · 0.5x)
                    </span>
                    <div className="flex-1 min-h-[175px]">
                      <CrashReplayCanvas
                        frames={runSummary.replayFrames}
                        track={
                          ENDLESS_TRACKS.find((t) => t.id === runSummary.trackId) ||
                          ENDLESS_TRACKS[0]
                        }
                        carId={runSummary.carId}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-2xl bg-[#181715] border border-white/10 p-3">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#F5F1EA]/55 block">
                          Distance
                        </span>
                        <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-white">
                          {runSummary.distanceM} m
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#181715] border border-white/10 p-3">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#F5F1EA]/55 block">
                          Coins Earned
                        </span>
                        <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-[#F45116]">
                          +{runSummary.coinsEarned}
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#181715] border border-white/10 p-3">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#F5F1EA]/55 block">
                          Near-Miss / Combo
                        </span>
                        <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-white">
                          {runSummary.nearMisses} / x{runSummary.maxCombo}
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#181715] border border-white/10 p-3">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#F5F1EA]/55 block">
                          Rivals / Boosts
                        </span>
                        <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-white">
                          {runSummary.rivalsPassed} / {runSummary.boostPadsHit}
                        </span>
                      </div>
                    </div>

                    {/* Instant Switch Track Bar right on Game Over */}
                    <div className="rounded-2xl bg-[#181715] border border-white/10 p-3.5">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F45116] flex items-center gap-1.5 mb-2">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Change Track &amp; Launch Instantly</span>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ENDLESS_TRACKS.map((t) => {
                          const isSame = t.id === runSummary.trackId;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => startEngineRun(t.id)}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                                isSame
                                  ? 'bg-[#F45116] border-[#F45116] text-white'
                                  : 'bg-white/6 border-white/15 text-white/85 hover:border-[#F45116]'
                              }`}
                            >
                              {t.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Unlocks / Highlights */}
                    {(runSummary.newlyUnlockedAchievements.length > 0 ||
                      runSummary.newlyCompletedMissions.length > 0) && (
                      <div className="rounded-2xl bg-[#181715] border border-[#F45116]/40 p-3 flex flex-wrap gap-2">
                        {runSummary.newlyUnlockedAchievements.map((ach) => (
                          <span
                            key={ach.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F45116]/20 border border-[#F45116] text-xs font-semibold text-white"
                          >
                            <Award className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
                            <span>Badge: {ach.title}</span>
                          </span>
                        ))}
                        {runSummary.newlyCompletedMissions.map((m) => (
                          <span
                            key={m.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-xs font-semibold text-emerald-200"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {m.label} (+{m.reward}c)
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 4 Action Buttons */}
                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <MagneticButton
                      type="button"
                      liquid={!liteMode}
                      onClick={() => startEngineRun()}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Race Again</span>
                    </MagneticButton>

                    <button
                      type="button"
                      onClick={() => setScreen('select')}
                      className="px-5 py-3 rounded-full border border-white/20 hover:border-[#F45116] text-white text-sm font-semibold cursor-pointer"
                    >
                      Change Car or Track
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setGarageCarId(runSummary.carId);
                        setScreen('garage');
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-semibold cursor-pointer"
                    >
                      <Wrench className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                      <span>Open Garage</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const carSpec =
                        ENDLESS_CARS.find((c) => c.id === runSummary.carId) || ENDLESS_CARS[0];
                      const trackSpec =
                        ENDLESS_TRACKS.find((t) => t.id === runSummary.trackId) ||
                        ENDLESS_TRACKS[0];
                      const modeLabel =
                        ENDLESS_MODES.find((m) => m.id === runSummary.mode)?.name || 'Endless';
                      downloadScoreCardImage({
                        carName: carSpec.name,
                        driverName: carSpec.driverName,
                        trackName: trackSpec.name,
                        modeLabel,
                        score: runSummary.score,
                        distanceM: runSummary.distanceM,
                        maxCombo: runSummary.maxCombo,
                        isNewBest: runSummary.isNewBest,
                      });
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/25 hover:border-[#F45116] text-white text-sm font-semibold cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                    <span>Share Score</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Daily Missions (3) & Achievements (6) Strip */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Daily Missions */}
          <TiltShineCard
            liteMode={liteMode}
            className={`lg:col-span-6 rounded-[26px] border border-[#111111]/12 p-5 ${
              liteMode ? 'bg-[#F5F1EA]' : 'bg-[#F5F1EA]/90 backdrop-blur-md'
            }`}
          >
            <div className="relative z-10 flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                <h3 className="font-display text-sm font-extrabold uppercase tracking-[0.08em] text-[#111111]">
                  Daily Missions
                </h3>
              </div>
              <span className="font-mono-tabular text-[11px] text-[#5C5852]">
                Auto-rewards on completion
              </span>
            </div>

            <div className="relative z-10 space-y-2.5">
              {save.missions.map((m) => {
                const pct = Math.min(100, (m.progress / m.target) * 100);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-[#111111]/[0.04] px-4 py-2.5 border border-[#111111]/8"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#111111] flex items-center gap-1.5">
                        {m.claimed && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
                        )}
                        {m.label}
                      </span>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#F45116]">
                        {m.claimed
                          ? `Claimed +${m.reward}`
                          : `${Math.floor(m.progress)}/${m.target} · +${m.reward}c`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#111111]/10 overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-[#F45116] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </TiltShineCard>

          {/* Achievements */}
          <TiltShineCard
            liteMode={liteMode}
            className={`lg:col-span-6 rounded-[26px] border border-[#111111]/12 p-5 ${
              liteMode ? 'bg-[#F5F1EA]' : 'bg-[#F5F1EA]/90 backdrop-blur-md'
            }`}
          >
            <div className="relative z-10 flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                <h3 className="font-display text-sm font-extrabold uppercase tracking-[0.08em] text-[#111111]">
                  Paddock Achievements
                </h3>
              </div>
              <span className="font-mono-tabular text-[11px] text-[#5C5852]">
                {save.achievements.length} / {ACHIEVEMENTS.length} Unlocked
              </span>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = save.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl px-3.5 py-2.5 border transition-colors ${
                      unlocked
                        ? 'bg-[#111111] text-[#F5F1EA] border-[#F45116]'
                        : 'bg-[#111111]/[0.04] text-[#5C5852] border-[#111111]/8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-display text-xs font-bold ${
                          unlocked ? 'text-white' : 'text-[#111111]'
                        }`}
                      >
                        {ach.title}
                      </span>
                      <Flame
                        className={`w-3.5 h-3.5 shrink-0 ${
                          unlocked ? 'text-[#F45116]' : 'text-[#111111]/20'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p
                      className={`mt-0.5 text-[11px] leading-snug ${
                        unlocked ? 'text-[#F5F1EA]/70' : 'text-[#5C5852]'
                      }`}
                    >
                      {ach.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </TiltShineCard>
        </div>
      </div>
    </section>
  );
};
