import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Flame,
  Heart,
  MapPin,
  Pause,
  Play,
  Shield,
  Timer,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DriverAvatarSvg } from '../race/DriverAvatarSvg';
import type { CarId } from '../race/raceData';
import type { EndlessAudioEngine } from './endlessAudio';
import {
  ENDLESS_TRACKS,
  NITRO_FLAMES,
  getUpgradedStats,
  resolveCarColors,
  type CarLiveryId,
  type CarUpgrades,
  type EndlessCarSpec,
  type EndlessGameMode,
  type EndlessTrackId,
  type EndlessTrackSpec,
  type GhostSample,
  type NitroFlameId,
  type PowerUpType,
  type ReplaySnapshot,
} from './endlessTypes';

type HazardKind = 'traffic' | 'rival' | 'barrier' | 'oil' | 'rock' | 'puddle' | 'sand';

interface HazardObj {
  active: boolean;
  kind: HazardKind;
  laneX: number; // -0.9 .. 0.9
  laneVx: number;
  y: number;
  w: number;
  h: number;
  speedRatio: number;
  color: string;
  braking: boolean;
  nearMissed: boolean;
  hit: boolean;
}

interface PickupObj {
  active: boolean;
  kind: 'coin' | 'boost' | PowerUpType;
  laneX: number;
  y: number;
}

interface ParticleObj {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface LiveRunPayload {
  finishReason: 'wrecked' | 'timeup';
  distanceM: number;
  score: number;
  coinsEarned: number;
  nearMisses: number;
  maxCombo: number;
  nitroSeconds: number;
  powerUpsCollected: number;
  rivalsPassed: number;
  boostPadsHit: number;
  slipstreamCount: number;
  ghostSamples: GhostSample[];
  replayFrames: ReplaySnapshot[];
}

interface EndlessCanvasGameProps {
  car: EndlessCarSpec;
  track: EndlessTrackSpec;
  mode: EndlessGameMode;
  liveryId: CarLiveryId;
  nitroFlameId: NitroFlameId;
  upgrades: CarUpgrades;
  ghostSamples: GhostSample[] | undefined;
  showGhost: boolean;
  liteMode: boolean;
  soundEnabled: boolean;
  reducedMotion: boolean;
  inView: boolean;
  audioEngine: EndlessAudioEngine;
  onToggleSound: () => void;
  onToggleLite: () => void;
  onAutoLite: () => void;
  onToggleGhost: () => void;
  onSwitchTrack: (trackId: EndlessTrackId) => void;
  onExitToSelect: () => void;
  onGameOver: (payload: LiveRunPayload) => void;
}

const LOGICAL_W = 860;
const LOGICAL_H = 480;
const FIXED_DT = 1 / 60;
const MAX_HAZARDS = 30;
const MAX_PICKUPS = 36;
const MAX_PARTICLES = 96;

export const EndlessCanvasGame: React.FC<EndlessCanvasGameProps> = ({
  car,
  track,
  mode,
  liveryId,
  nitroFlameId,
  upgrades,
  ghostSamples,
  showGhost,
  liteMode,
  soundEnabled,
  reducedMotion,
  inView,
  audioEngine,
  onToggleSound,
  onToggleLite,
  onAutoLite,
  onToggleGhost,
  onSwitchTrack,
  onExitToSelect,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stats = useMemo(() => getUpgradedStats(car, upgrades), [car, upgrades]);
  const carPalette = useMemo(() => resolveCarColors(car, liveryId), [car, liveryId]);
  const flameSpec = useMemo(
    () => NITRO_FLAMES.find((f) => f.id === nitroFlameId) || NITRO_FLAMES[0],
    [nitroFlameId]
  );

  const effectiveMaxHealth = mode === 'hardcore' ? 1 : stats.maxHealth;
  const maxNitro = 90 + stats.nitro * 0.75;

  const onGameOverRef = useRef(onGameOver);
  const onAutoLiteRef = useRef(onAutoLite);
  const pausedRef = useRef(false);
  const inViewRef = useRef(inView);
  const liteModeRef = useRef(liteMode);
  const reducedMotionRef = useRef(reducedMotion);
  const showGhostRef = useRef(showGhost);
  const ghostSamplesRef = useRef(ghostSamples);

  onGameOverRef.current = onGameOver;
  onAutoLiteRef.current = onAutoLite;
  inViewRef.current = inView;
  liteModeRef.current = liteMode;
  reducedMotionRef.current = reducedMotion;
  showGhostRef.current = showGhost;
  ghostSamplesRef.current = ghostSamples;

  const [paused, setPaused] = useState(false);
  const [trackPickerOpen, setTrackPickerOpen] = useState(false);
  pausedRef.current = paused || trackPickerOpen;

  const [autoPauseReason, setAutoPauseReason] = useState<string | null>(null);
  const [milestoneBanner, setMilestoneBanner] = useState<string | null>(null);
  const [driverRadio, setDriverRadio] = useState<string | null>(null);
  const milestoneTimerRef = useRef<number | null>(null);
  const radioTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState({
    speedKmh: 120,
    distanceM: 0,
    score: 0,
    combo: 1,
    health: effectiveMaxHealth,
    maxHealth: effectiveMaxHealth,
    nitro: maxNitro,
    maxNitro,
    coins: 0,
    timeLeft: mode === 'blitz90' ? 90 : 0,
    draftCharge: 0,
    shield: false,
    magnetSec: 0,
    slowmoSec: 0,
  });

  const keysRef = useRef({ left: false, right: false, nitro: false });
  const pointerDragXRef = useRef<number | null>(null);
  const endedRef = useRef(false);

  // Mutable simulation state (fixed timestep + pooled arrays)
  const simRef = useRef({
    dist: 0,
    score: 0,
    coins: 0,
    combo: 1,
    maxCombo: 1,
    nearMisses: 0,
    powerUps: 0,
    rivalsPassed: 0,
    boostPadsHit: 0,
    slipstreamCount: 0,
    nitroSeconds: 0,
    speedKmh: 120,
    health: effectiveMaxHealth,
    nitro: maxNitro,
    timeLeft: mode === 'blitz90' ? 90 : 0,
    draftCharge: 0,
    draftTargetX: null as number | null,
    draftTargetY: null as number | null,
    draftBoostTimer: 0,
    playerX: 0, // -1 .. 1 inside road
    vx: 0,
    angle: 0,
    hitFlash: 0,
    shakeTime: 0,
    shakeMag: 0,
    shield: false,
    magnetTimer: 0,
    slowmoTimer: 0,
    slipTimer: 0,
    nextMilestone: 1000,
    nextRivalDist: 1500,
    spawnCooldown: 0.45,
    coinCooldown: 0.25,
    boostCooldown: 5.0,
    powerCooldown: 6.5,
    lightningAlpha: 0,
    radioCooldown: 1.2,
    frameTick: 0,
    lowFpsStreak: 0,
    hazards: Array.from({ length: MAX_HAZARDS }, (): HazardObj => ({
      active: false,
      kind: 'traffic',
      laneX: 0,
      laneVx: 0,
      y: -60,
      w: 32,
      h: 56,
      speedRatio: 0.4,
      color: '#3B3734',
      braking: false,
      nearMissed: false,
      hit: false,
    })),
    pickups: Array.from({ length: MAX_PICKUPS }, (): PickupObj => ({
      active: false,
      kind: 'coin',
      laneX: 0,
      y: -30,
    })),
    particles: Array.from({ length: MAX_PARTICLES }, (): ParticleObj => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#F45116',
    })),
    ghostRecorded: [] as GhostSample[],
    lastGhostDist: -50,
    replayBuffer: [] as ReplaySnapshot[],
  });

  const spawnParticle = useCallback(
    (x: number, y: number, vx: number, vy: number, life: number, size: number, color: string) => {
      const cap = liteModeRef.current ? 28 : MAX_PARTICLES;
      const pool = simRef.current.particles;
      for (let i = 0; i < cap; i++) {
        if (!pool[i].active) {
          pool[i] = { active: true, x, y, vx, vy, life, maxLife: life, size, color };
          return;
        }
      }
    },
    []
  );

  const showBanner = useCallback((msg: string) => {
    setMilestoneBanner(msg);
    if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
    milestoneTimerRef.current = window.setTimeout(() => setMilestoneBanner(null), 2300);
  }, []);

  const showRadio = useCallback((msg: string) => {
    if (simRef.current.radioCooldown > 0) return;
    simRef.current.radioCooldown = 4.6;
    setDriverRadio(msg);
    if (radioTimerRef.current) window.clearTimeout(radioTimerRef.current);
    radioTimerRef.current = window.setTimeout(() => setDriverRadio(null), 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
      if (radioTimerRef.current) window.clearTimeout(radioTimerRef.current);
    };
  }, []);

  // Auto-pause on tab hidden or scrolled offscreen
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && !endedRef.current) {
        setPaused(true);
        setAutoPauseReason('Tab hidden');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!inView && !endedRef.current) {
      setPaused(true);
      setAutoPauseReason('Paused off-screen');
    }
  }, [inView]);

  // Keyboard controls (suppress page scrolling for Arrows & Space ONLY while actively playing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (endedRef.current) return;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        if (trackPickerOpen) {
          setTrackPickerOpen(false);
        } else {
          setPaused((prev) => !prev);
          setAutoPauseReason(null);
        }
        return;
      }
      if (paused || trackPickerOpen || !inView) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        keysRef.current.right = true;
      } else if (e.code === 'Space' || e.key === 'Shift') {
        e.preventDefault();
        keysRef.current.nitro = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.code === 'Space' || e.key === 'Shift') keysRef.current.nitro = false;
    };

    const onBlur = () => {
      keysRef.current = { left: false, right: false, nitro: false };
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [paused, trackPickerOpen, inView]);

  // Main Fixed-Timestep Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudSync = 0;

    const roadShiftAt = (d: number) =>
      Math.sin(d * track.curveFreq) * track.curveAmp +
      Math.cos(d * track.curveFreq * 0.48) * (track.curveAmp * 0.35);

    const finishRun = (reason: 'wrecked' | 'timeup') => {
      if (endedRef.current) return;
      const s = simRef.current;
      endedRef.current = true;
      audioEngine.updateEngine(0, false, true);
      onGameOverRef.current({
        finishReason: reason,
        distanceM: Math.round(s.dist),
        score: Math.round(s.score),
        coinsEarned: s.coins,
        nearMisses: s.nearMisses,
        maxCombo: s.maxCombo,
        nitroSeconds: Number(s.nitroSeconds.toFixed(1)),
        powerUpsCollected: s.powerUps,
        rivalsPassed: s.rivalsPassed,
        boostPadsHit: s.boostPadsHit,
        slipstreamCount: s.slipstreamCount,
        ghostSamples: s.ghostRecorded,
        replayFrames: [...s.replayBuffer],
      });
    };

    const stepPhysics = (dt: number) => {
      const s = simRef.current;
      s.frameTick += 1;
      s.radioCooldown = Math.max(0, s.radioCooldown - dt);
      s.hitFlash = Math.max(0, s.hitFlash - dt * 3);
      s.shakeTime = Math.max(0, s.shakeTime - dt);
      s.magnetTimer = Math.max(0, s.magnetTimer - dt);
      s.slowmoTimer = Math.max(0, s.slowmoTimer - dt);
      s.slipTimer = Math.max(0, s.slipTimer - dt);
      s.draftBoostTimer = Math.max(0, s.draftBoostTimer - dt);

      if (mode === 'blitz90') {
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        if (s.timeLeft <= 0) {
          finishRun('timeup');
          return;
        }
      }

      const maxCapKmh = (225 + stats.topSpeed * 1.48) * track.speedBonus;
      const difficultyScale = 1 + Math.min(0.45, s.dist / 12000);
      const baseCruiseKmh = Math.min(maxCapKmh, (165 + s.dist * 0.025) * track.speedBonus);

      // Nitro state & recharge
      const canNitro = keysRef.current.nitro && s.nitro > 1;
      if (canNitro) {
        s.nitro = Math.max(0, s.nitro - 24 * dt);
        s.nitroSeconds += dt;
      } else {
        const regenRate = mode === 'blitz90' ? 5.2 : 3.2;
        s.nitro = Math.min(maxNitro, s.nitro + regenRate * dt);
      }

      const boostMult = s.draftBoostTimer > 0 ? 1.15 : 1;
      const targetKmh = (canNitro ? maxCapKmh * 1.24 : baseCruiseKmh) * boostMult;
      const accelRate = (38 + stats.acceleration * 0.95) * (canNitro ? 1.8 : 1);
      if (s.speedKmh < targetKmh) {
        s.speedKmh = Math.min(targetKmh, s.speedKmh + accelRate * dt);
      } else {
        s.speedKmh = Math.max(targetKmh, s.speedKmh - 55 * dt);
      }

      // World scroll meters/sec
      const worldTimeScale = s.slowmoTimer > 0 ? 0.56 : 1;
      const metersPerSec = (s.speedKmh / 3.6) * 0.58 * worldTimeScale;
      const scoreMult = mode === 'hardcore' ? 1.5 : 1;
      s.dist += metersPerSec * dt;
      s.score += metersPerSec * 0.85 * s.combo * scoreMult * dt;

      // 1000m milestone banner
      if (s.dist >= s.nextMilestone) {
        const km = Math.round(s.nextMilestone / 1000);
        showBanner(`${km} KM! Keep pushing`);
        showRadio(km === 1 ? '1 KM cleared!' : `${km} KM pace strong!`);
        s.nextMilestone += 1000;
      }

      // Spawn AOA Rival Interceptor every 1,500m
      if (s.dist >= s.nextRivalDist) {
        s.nextRivalDist += 1500;
        const rivalSlot = s.hazards.find((h) => !h.active);
        if (rivalSlot) {
          rivalSlot.active = true;
          rivalSlot.kind = 'rival';
          rivalSlot.laneX = Math.random() > 0.5 ? -0.45 : 0.45;
          rivalSlot.laneVx = (Math.random() > 0.5 ? 1 : -1) * 0.32;
          rivalSlot.y = -85;
          rivalSlot.w = 34;
          rivalSlot.h = 58;
          rivalSlot.speedRatio = 0.54;
          rivalSlot.color = '#111111';
          rivalSlot.braking = false;
          rivalSlot.hit = false;
          rivalSlot.nearMissed = false;
          showRadio('AOA Rival spotted ahead — overtake cleanly!');
        }
      }

      // Player steering + handling/grip simulation
      const steerDir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
      const steerAgility = 1.65 + (stats.handling / 100) * 1.55;
      const grip = track.gripFactor + (stats.handling / 100) * 0.22;
      const effectiveGrip = s.slipTimer > 0 ? 0.25 : Math.min(1, grip);

      if (pointerDragXRef.current !== null) {
        const diff = pointerDragXRef.current - s.playerX;
        s.vx += (diff * 7 - s.vx) * Math.min(1, effectiveGrip * 14 * dt);
      } else if (steerDir !== 0) {
        s.vx += (steerDir * steerAgility - s.vx) * Math.min(1, effectiveGrip * 12 * dt);
      } else {
        s.vx *= Math.pow(0.06, effectiveGrip * dt);
      }

      const curveSlope = roadShiftAt(s.dist + 20) - roadShiftAt(s.dist);
      s.vx -= curveSlope * (1 - effectiveGrip * 0.72) * 2.2 * dt;

      s.playerX += s.vx * dt;
      s.angle = s.vx * 0.14;

      if (Math.abs(s.playerX) > 0.94) {
        s.playerX = Math.sign(s.playerX) * 0.94;
        s.vx *= -0.3;
        s.speedKmh = Math.max(95, s.speedKmh - 22 * dt);
      }

      const roadHalf = LOGICAL_W * 0.29 * track.laneScale;
      const roadCx = LOGICAL_W * 0.5 + roadShiftAt(s.dist) * 95;
      const playerPxX = roadCx + s.playerX * roadHalf;
      const playerPxY = LOGICAL_H * 0.78;

      // Custom Nitro Flame & Drift Sparks
      if (canNitro && s.frameTick % 2 === 0) {
        spawnParticle(playerPxX - 7, playerPxY + 26, (Math.random() - 0.5) * 30, 140, 0.25, 4.5, flameSpec.outer);
        spawnParticle(playerPxX + 7, playerPxY + 26, (Math.random() - 0.5) * 30, 150, 0.25, 4, flameSpec.core);
      }
      if (!liteModeRef.current && !reducedMotionRef.current && Math.abs(s.vx) > 1.35 && s.speedKmh > 205 && s.frameTick % 3 === 0) {
        spawnParticle(playerPxX - 11, playerPxY + 24, -s.vx * 20, 95, 0.22, 2.4, '#F59E0B');
        spawnParticle(playerPxX + 11, playerPxY + 24, -s.vx * 20, 95, 0.22, 2.4, '#F45116');
      }
      if (!liteModeRef.current && track.id === 'storm' && s.frameTick % 2 === 0) {
        spawnParticle(Math.random() * LOGICAL_W, -10, -45, 520, 0.9, 1.8, '#93C5FD');
      }
      if (!liteModeRef.current && track.id === 'storm' && Math.random() < 0.004) {
        s.lightningAlpha = 0.75;
      }
      s.lightningAlpha = Math.max(0, s.lightningAlpha - dt * 2.4);

      // Spawn Obstacles
      s.spawnCooldown -= dt;
      if (s.spawnCooldown <= 0) {
        s.spawnCooldown = Math.max(0.28, (0.72 / track.trafficDensity) / difficultyScale);
        const slot = s.hazards.find((h) => !h.active);
        if (slot) {
          let kind: HazardKind = 'traffic';
          const r = Math.random();
          if (track.id === 'canyon' && r < 0.26) kind = 'rock';
          else if (track.id === 'desert' && r < 0.34) kind = 'sand';
          else if (track.id === 'storm' && r < 0.32) kind = 'puddle';
          else if (r < 0.14) kind = 'barrier';
          else if (r < 0.22) kind = 'oil';

          slot.active = true;
          slot.kind = kind;
          slot.laneX = Math.random() * 1.56 - 0.78;
          slot.laneVx = 0;
          slot.y = -70;
          slot.hit = false;
          slot.nearMissed = false;
          slot.braking = track.id === 'city' && kind === 'traffic' && Math.random() < 0.45;
          slot.speedRatio = kind === 'traffic' ? (slot.braking ? 0.26 : 0.46) : 0;
          slot.w = kind === 'sand' ? 68 : kind === 'barrier' ? 54 : kind === 'puddle' || kind === 'oil' ? 42 : 30;
          slot.h = kind === 'sand' ? 44 : kind === 'barrier' ? 18 : kind === 'puddle' || kind === 'oil' ? 28 : 54;
          slot.color =
            kind === 'traffic'
              ? slot.braking
                ? '#2B2B2E'
                : '#3D3B38'
              : kind === 'barrier'
              ? '#F45116'
              : kind === 'rock'
              ? '#7C6553'
              : kind === 'sand'
              ? '#D6B68B'
              : kind === 'oil'
              ? '#09090B'
              : '#60A5FA';
        }
      }

      // Spawn Coins
      s.coinCooldown -= dt;
      if (s.coinCooldown <= 0) {
        s.coinCooldown = 0.52;
        const coinSlot = s.pickups.find((p) => !p.active);
        if (coinSlot) {
          coinSlot.active = true;
          coinSlot.kind = 'coin';
          coinSlot.laneX = Math.random() * 1.5 - 0.75;
          coinSlot.y = -30;
        }
      }

      // Spawn Overdrive Boost Pads on road
      s.boostCooldown -= dt;
      if (s.boostCooldown <= 0) {
        s.boostCooldown = 6.2 + Math.random() * 3.5;
        const bSlot = s.pickups.find((p) => !p.active);
        if (bSlot) {
          bSlot.active = true;
          bSlot.kind = 'boost';
          bSlot.laneX = Math.random() * 1.3 - 0.65;
          bSlot.y = -45;
        }
      }

      // Spawn Power-ups
      s.powerCooldown -= dt;
      if (s.powerCooldown <= 0) {
        s.powerCooldown = 9 + Math.random() * 4;
        const pSlot = s.pickups.find((p) => !p.active);
        if (pSlot) {
          const types: PowerUpType[] = ['shield', 'magnet', 'slowmo', 'repair'];
          pSlot.active = true;
          pSlot.kind = types[Math.floor(Math.random() * types.length)];
          pSlot.laneX = Math.random() * 1.4 - 0.7;
          pSlot.y = -35;
        }
      }

      const pxSpeedScale = metersPerSec * 14.5;
      let draftingThisStep = false;

      // Update hazards + collisions + near-misses + slipstream + rival passes
      for (const h of s.hazards) {
        if (!h.active) continue;
        h.y += pxSpeedScale * (1 - h.speedRatio) * dt;

        // Rival interceptor weaves smoothly inside lanes
        if (h.kind === 'rival') {
          h.laneX += h.laneVx * dt;
          if (Math.abs(h.laneX) > 0.72) {
            h.laneX = Math.sign(h.laneX) * 0.72;
            h.laneVx *= -1;
          }
        }

        const hx = roadCx + h.laneX * roadHalf;
        const dx = Math.abs(hx - playerPxX);
        const dy = Math.abs(h.y - playerPxY);
        const colW = h.w * 0.5 + 13;
        const colH = h.h * 0.5 + 22;

        // Slipstream drafting check behind moving cars
        if (
          !h.hit &&
          (h.kind === 'traffic' || h.kind === 'rival') &&
          h.y < playerPxY - 40 &&
          h.y > playerPxY - 165 &&
          dx < 24
        ) {
          draftingThisStep = true;
          s.draftTargetX = hx;
          s.draftTargetY = h.y + 24;
        }

        if (!h.hit && dx < colW && dy < colH) {
          h.hit = true;
          if (h.kind === 'sand') {
            const sandPenalty = Math.max(0.12, 0.45 - (stats.handling / 100) * 0.28);
            s.speedKmh *= 1 - sandPenalty;
            if (!liteModeRef.current) spawnParticle(playerPxX, playerPxY + 20, 0, 80, 0.35, 5, '#D6B68B');
            showRadio('Watch the sand!');
          } else if (h.kind === 'oil' || h.kind === 'puddle') {
            s.slipTimer = 0.9;
            showRadio('Low grip — countersteer!');
          } else if (s.shield) {
            s.shield = false;
            h.active = false;
            audioEngine.playPowerUp();
            showRadio('Shield absorbed impact!');
          } else {
            const rawDmg = Math.round(14 + (s.speedKmh / 350) * 20);
            if (mode === 'hardcore') {
              s.health = 0;
            } else if (mode === 'blitz90') {
              // In 90s Blitz, crashes slow you down heavily without ending the run
              s.speedKmh = Math.max(90, s.speedKmh * 0.44);
            } else {
              s.health = Math.max(0, s.health - rawDmg);
              s.speedKmh = Math.max(85, s.speedKmh * 0.52);
            }
            s.combo = 1;
            s.hitFlash = 1;
            if (!reducedMotionRef.current) {
              s.shakeTime = 0.28;
              s.shakeMag = 7;
            }
            audioEngine.playCrash();
            for (let k = 0; k < (liteModeRef.current ? 5 : 12); k++) {
              spawnParticle(
                playerPxX,
                playerPxY,
                (Math.random() - 0.5) * 220,
                (Math.random() - 0.5) * 180,
                0.45,
                4,
                k % 2 === 0 ? '#F45116' : '#E5E5E5'
              );
            }
          }
        } else if (
          !h.hit &&
          !h.nearMissed &&
          h.kind === 'rival' &&
          h.y > playerPxY + 42
        ) {
          // Clean rival overtake!
          h.nearMissed = true;
          s.rivalsPassed += 1;
          s.score += 500 * scoreMult;
          s.coins += mode === 'hardcore' ? 30 : 15;
          s.nitro = Math.min(maxNitro, s.nitro + 30);
          audioEngine.playRivalPass();
          showBanner('RIVAL OVERTAKEN · +500 PTS & +15 COINS');
        } else if (
          !h.hit &&
          !h.nearMissed &&
          h.kind === 'traffic' &&
          dy < colH + 14 &&
          dx >= colW &&
          dx < colW + 26
        ) {
          h.nearMissed = true;
          s.nearMisses += 1;
          s.combo = Math.min(12, s.combo + 1);
          s.maxCombo = Math.max(s.maxCombo, s.combo);
          s.score += 150 * s.combo * scoreMult;
          s.nitro = Math.min(maxNitro, s.nitro + 14);
          if (Math.random() < 0.35) showRadio('Nice overtake!');
        }

        if (h.y > LOGICAL_H + 90) h.active = false;
      }

      if (draftingThisStep) {
        s.draftCharge = Math.min(1, s.draftCharge + dt * 1.45);
        if (s.draftCharge >= 1) {
          s.draftCharge = 0;
          s.slipstreamCount += 1;
          s.draftBoostTimer = 1.4;
          s.speedKmh += 32;
          s.score += 120 * s.combo * scoreMult;
          s.nitro = Math.min(maxNitro, s.nitro + 20);
          audioEngine.playBoost();
          showBanner('SLIPSTREAM SURGE · +120 PTS');
        }
      } else {
        s.draftCharge = Math.max(0, s.draftCharge - dt * 1.1);
        s.draftTargetX = null;
        s.draftTargetY = null;
      }

      // Update coins, boost pads & power-ups
      for (const p of s.pickups) {
        if (!p.active) continue;
        p.y += pxSpeedScale * dt;
        if (p.kind === 'coin' && s.magnetTimer > 0 && p.y > 40) {
          p.laneX += (s.playerX - p.laneX) * Math.min(1, dt * 6);
        }
        const px = roadCx + p.laneX * roadHalf;
        const hitRadius = p.kind === 'boost' ? 36 : 28;
        if (Math.hypot(px - playerPxX, p.y - playerPxY) < hitRadius) {
          p.active = false;
          if (p.kind === 'coin') {
            s.coins += mode === 'hardcore' ? 2 : 1;
            s.score += 40 * s.combo * scoreMult;
            audioEngine.playCoin();
          } else if (p.kind === 'boost') {
            s.boostPadsHit += 1;
            s.speedKmh += 48;
            s.nitro = Math.min(maxNitro, s.nitro + 24);
            s.score += 100 * scoreMult;
            audioEngine.playBoost();
            showRadio('Overdrive strip! +24 Nitro');
            for (let k = 0; k < (liteModeRef.current ? 4 : 9); k++) {
              spawnParticle(px, playerPxY, (Math.random() - 0.5) * 140, 120, 0.3, 3.5, flameSpec.outer);
            }
          } else {
            s.powerUps += 1;
            audioEngine.playPowerUp();
            if (p.kind === 'shield') s.shield = true;
            if (p.kind === 'magnet') s.magnetTimer = 7;
            if (p.kind === 'slowmo') s.slowmoTimer = 5;
            if (p.kind === 'repair') s.health = Math.min(effectiveMaxHealth, s.health + 28);
            showRadio(`${p.kind.toUpperCase()} online!`);
          }
        } else if (p.y > LOGICAL_H + 40) {
          p.active = false;
        }
      }

      // Update particles
      for (const pt of s.particles) {
        if (!pt.active) continue;
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) pt.active = false;
      }

      // Ghost sample recording every ~45m
      if (s.dist - s.lastGhostDist >= 45 && s.ghostRecorded.length < 320) {
        s.lastGhostDist = s.dist;
        s.ghostRecorded.push([Math.round(s.dist), Number(s.playerX.toFixed(3))]);
      }

      // Crash replay circular ring buffer (~3s @ 30Hz = 90 snapshots)
      if (s.frameTick % 2 === 0) {
        const snap: ReplaySnapshot = {
          dist: s.dist,
          playerX: s.playerX,
          playerAngle: s.angle,
          roadShift: roadShiftAt(s.dist),
          nitroActive: canNitro,
          shieldActive: s.shield,
          hitFlash: s.hitFlash,
          hazards: s.hazards
            .filter((h) => h.active && h.y > -30 && h.y < LOGICAL_H + 30)
            .slice(0, 8)
            .map((h) => ({
              x: h.laneX,
              relY: h.y / LOGICAL_H,
              kind: h.kind,
              color: h.color,
              w: h.w,
              h: h.h,
            })),
        };
        s.replayBuffer.push(snap);
        if (s.replayBuffer.length > 90) s.replayBuffer.shift();
      }

      // Engine Audio Pitch Update
      audioEngine.updateEngine(Math.min(1, s.speedKmh / 360), canNitro || s.draftBoostTimer > 0, false);

      if (s.health <= 0) {
        finishRun('wrecked');
      }
    };

    const drawScene = () => {
      const s = simRef.current;
      const canNitro = keysRef.current.nitro && s.nitro > 1;
      const roadHalf = LOGICAL_W * 0.29 * track.laneScale;
      const roadCx = LOGICAL_W * 0.5 + roadShiftAt(s.dist) * 95;

      ctx.save();
      if (s.shakeTime > 0 && !reducedMotionRef.current) {
        ctx.translate((Math.random() - 0.5) * s.shakeMag, (Math.random() - 0.5) * s.shakeMag);
      }

      if ((canNitro || s.draftBoostTimer > 0) && !liteModeRef.current) {
        ctx.translate(LOGICAL_W / 2, LOGICAL_H / 2);
        ctx.scale(1.03, 1.03);
        ctx.translate(-LOGICAL_W / 2, -LOGICAL_H / 2);
      }

      // Day-Night Cycle & Sky Background
      const nightMix = Math.max(0, Math.min(0.65, (Math.sin(s.dist * 0.0012 - 0.8) + 1) * 0.35));
      const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      skyGrad.addColorStop(0, track.skyTop);
      skyGrad.addColorStop(1, track.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      if (nightMix > 0.08 && !liteModeRef.current) {
        ctx.fillStyle = `rgba(8, 10, 18, ${(nightMix * 0.45).toFixed(2)})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Winding Endless Road Band Segments
      const slices = liteModeRef.current ? 10 : 18;
      const sliceH = LOGICAL_H / slices;
      for (let i = 0; i < slices; i++) {
        const y0 = i * sliceH;
        const y1 = y0 + sliceH + 1;
        const distOffset0 = ((LOGICAL_H - y0) / LOGICAL_H) * 140;
        const distOffset1 = ((LOGICAL_H - y1) / LOGICAL_H) * 140;
        const cx0 = LOGICAL_W * 0.5 + roadShiftAt(s.dist + distOffset0) * 95;
        const cx1 = LOGICAL_W * 0.5 + roadShiftAt(s.dist + distOffset1) * 95;

        ctx.fillStyle = track.shoulderColor;
        ctx.beginPath();
        ctx.moveTo(cx0 - roadHalf - 16, y0);
        ctx.lineTo(cx0 + roadHalf + 16, y0);
        ctx.lineTo(cx1 + roadHalf + 16, y1);
        ctx.lineTo(cx1 - roadHalf - 16, y1);
        ctx.fill();

        ctx.fillStyle = track.roadColor;
        ctx.beginPath();
        ctx.moveTo(cx0 - roadHalf, y0);
        ctx.lineTo(cx0 + roadHalf, y0);
        ctx.lineTo(cx1 + roadHalf, y1);
        ctx.lineTo(cx1 - roadHalf, y1);
        ctx.fill();
      }

      // Dashed scrolling road lanes
      const dashOffset = (s.dist * 14.5) % 48;
      ctx.strokeStyle = 'rgba(245, 241, 234, 0.36)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([24, 24]);
      ctx.lineDashOffset = -dashOffset;
      [-0.33, 0.33].forEach((laneFrac) => {
        ctx.beginPath();
        for (let i = 0; i <= slices; i++) {
          const y = i * sliceH;
          const dOff = ((LOGICAL_H - y) / LOGICAL_H) * 140;
          const cx = LOGICAL_W * 0.5 + roadShiftAt(s.dist + dOff) * 95 + laneFrac * roadHalf;
          if (i === 0) ctx.moveTo(cx, y);
          else ctx.lineTo(cx, y);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Coins, Boost Pads & Power-Ups
      for (const p of s.pickups) {
        if (!p.active) continue;
        const px = roadCx + p.laneX * roadHalf;
        if (p.kind === 'coin') {
          ctx.fillStyle = '#F45116';
          ctx.beginPath();
          ctx.arc(px, p.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFF3E0';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (p.kind === 'boost') {
          ctx.save();
          ctx.fillStyle = 'rgba(244, 81, 22, 0.25)';
          ctx.strokeStyle = '#F45116';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(px - 22, p.y - 24, 44, 48, 8);
          ctx.fill();
          ctx.stroke();
          // Chevron arrows pointing up (forward)
          ctx.strokeStyle = '#FFF3E0';
          ctx.lineWidth = 2.6;
          [-8, 6].forEach((dy) => {
            ctx.beginPath();
            ctx.moveTo(px - 10, p.y + dy + 5);
            ctx.lineTo(px, p.y + dy - 5);
            ctx.lineTo(px + 10, p.y + dy + 5);
            ctx.stroke();
          });
          ctx.restore();
        } else {
          ctx.fillStyle =
            p.kind === 'shield'
              ? '#38BDF8'
              : p.kind === 'magnet'
              ? '#F45116'
              : p.kind === 'slowmo'
              ? '#A855F7'
              : '#10B981';
          ctx.beginPath();
          ctx.roundRect(px - 12, p.y - 12, 24, 24, 7);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.kind[0].toUpperCase(), px, p.y + 4);
        }
      }

      // Hazards & AOA Rival Interceptors
      for (const h of s.hazards) {
        if (!h.active) continue;
        const hx = roadCx + h.laneX * roadHalf;
        ctx.fillStyle = h.color;
        if (h.kind === 'oil' || h.kind === 'puddle' || h.kind === 'sand') {
          ctx.beginPath();
          ctx.ellipse(hx, h.y, h.w * 0.5, h.h * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (h.kind === 'rival') {
          ctx.save();
          ctx.fillStyle = '#111111';
          ctx.strokeStyle = '#F45116';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(hx - 17, h.y - 29, 34, 58, 9);
          ctx.fill();
          ctx.stroke();
          // Flashing beacon bar
          const flash = Math.floor(s.frameTick / 8) % 2 === 0;
          ctx.fillStyle = flash ? '#F45116' : '#FFF3E0';
          ctx.fillRect(hx - 11, h.y - 4, 10, 5);
          ctx.fillStyle = flash ? '#FFF3E0' : '#F45116';
          ctx.fillRect(hx + 1, h.y - 4, 10, 5);
          ctx.fillStyle = '#F45116';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('RIVAL', hx, h.y - 34);
          ctx.restore();
        } else if (h.kind === 'traffic') {
          ctx.beginPath();
          ctx.roundRect(hx - 15, h.y - 26, 30, 52, 7);
          ctx.fill();
          ctx.fillStyle = '#111111';
          ctx.fillRect(hx - 10, h.y - 12, 20, 22);
          if (h.braking) {
            ctx.fillStyle = '#EF4444';
            ctx.fillRect(hx - 12, h.y + 22, 8, 4);
            ctx.fillRect(hx + 4, h.y + 22, 8, 4);
          }
        } else {
          ctx.beginPath();
          ctx.roundRect(hx - h.w * 0.5, h.y - h.h * 0.5, h.w, h.h, 5);
          ctx.fill();
        }
      }

      // Slipstream Drafting Wind Streaks
      const px = roadCx + s.playerX * roadHalf;
      const py = LOGICAL_H * 0.78;
      if (s.draftCharge > 0.05 && s.draftTargetX !== null && s.draftTargetY !== null) {
        ctx.save();
        ctx.strokeStyle = `rgba(244, 81, 22, ${(0.35 + s.draftCharge * 0.6).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(s.draftTargetX - 11, s.draftTargetY);
        ctx.lineTo(px - 11, py - 24);
        ctx.moveTo(s.draftTargetX + 11, s.draftTargetY);
        ctx.lineTo(px + 11, py - 24);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Translucent Ghost Car from Best Run
      const curGhost = ghostSamplesRef.current;
      if (showGhostRef.current && curGhost && curGhost.length > 1) {
        const aheadSample = curGhost.find((g) => g[0] >= s.dist);
        if (aheadSample) {
          const distDelta = aheadSample[0] - s.dist;
          if (distDelta < 65) {
            const gx = roadCx + aheadSample[1] * roadHalf;
            const gy = LOGICAL_H * 0.78 - distDelta * 5.2;
            ctx.save();
            ctx.globalAlpha = 0.34;
            ctx.fillStyle = '#F5F1EA';
            ctx.strokeStyle = '#F45116';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(gx - 15, gy - 26, 30, 52, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#F5F1EA';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('GHOST', gx, gy - 31);
            ctx.restore();
          }
        }
      }

      // Particles
      for (const pt of s.particles) {
        if (!pt.active) continue;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Player Car with Custom Paint Livery + Headlights
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(s.angle);

      if (!liteModeRef.current && (nightMix > 0.1 || track.id === 'city' || track.id === 'storm')) {
        ctx.fillStyle = 'rgba(255, 236, 179, 0.22)';
        ctx.beginPath();
        ctx.moveTo(-11, -26);
        ctx.lineTo(-42, -145);
        ctx.lineTo(42, -145);
        ctx.lineTo(11, -26);
        ctx.fill();
      }

      if (s.shield) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = carPalette.body;
      ctx.strokeStyle = carPalette.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -28, 32, 56, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = carPalette.stripe;
      ctx.fillRect(-3, -25, 6, 50);
      ctx.fillStyle = '#181716';
      ctx.beginPath();
      ctx.roundRect(-11, -12, 22, 24, 5);
      ctx.fill();
      ctx.restore();

      // Storm fog & lightning flash overlay
      if (!liteModeRef.current && track.fogAlpha > 0) {
        ctx.fillStyle = `rgba(30, 41, 59, ${track.fogAlpha})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      if (!liteModeRef.current && s.lightningAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${s.lightningAlpha.toFixed(2)})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Crash Flash
      if (s.hitFlash > 0 && !reducedMotionRef.current) {
        ctx.fillStyle = `rgba(244, 81, 22, ${(s.hitFlash * 0.35).toFixed(2)})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const isPausedNow = pausedRef.current || !inViewRef.current;

      if (!isPausedNow && !liteModeRef.current) {
        if (rawDt > 0.026) {
          simRef.current.lowFpsStreak += 1;
          if (simRef.current.lowFpsStreak > 22) onAutoLiteRef.current();
        } else {
          simRef.current.lowFpsStreak = Math.max(0, simRef.current.lowFpsStreak - 1);
        }
      }

      if (!isPausedNow && !endedRef.current) {
        accumulator += rawDt;
        while (accumulator >= FIXED_DT) {
          stepPhysics(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      } else {
        audioEngine.updateEngine(0, false, true);
      }

      drawScene();

      if (now - hudSync > 80) {
        hudSync = now;
        const s = simRef.current;
        setHud({
          speedKmh: Math.round(s.speedKmh),
          distanceM: Math.round(s.dist),
          score: Math.round(s.score),
          combo: s.combo,
          health: Math.round(s.health),
          maxHealth: effectiveMaxHealth,
          nitro: Math.round(s.nitro),
          maxNitro: Math.round(maxNitro),
          coins: s.coins,
          timeLeft: Number(s.timeLeft.toFixed(1)),
          draftCharge: s.draftCharge,
          shield: s.shield,
          magnetSec: Number(s.magnetTimer.toFixed(1)),
          slowmoSec: Number(s.slowmoTimer.toFixed(1)),
        });
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      audioEngine.updateEngine(0, false, true);
    };
  }, [car, carPalette, flameSpec, track, mode, stats, effectiveMaxHealth, maxNitro, audioEngine, spawnParticle, showRadio, showBanner]);

  const handlePointerSteer = (clientX: number) => {
    if (!canvasRef.current || paused || trackPickerOpen) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerDragXRef.current = Math.max(-0.95, Math.min(0.95, norm * 1.4));
  };

  const milestoneProgress = (hud.distanceM % 1000) / 1000;

  return (
    <div className="relative w-full h-full flex flex-col justify-between bg-[#111111] text-[#F5F1EA] rounded-[28px] overflow-hidden">
      {/* Top HUD Bar */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#111111]/92 border-b border-white/10 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
          <span className="font-bold text-[#F45116]">{hud.speedKmh} km/h</span>
          <span className="text-white">{hud.distanceM} m</span>
          <span className="text-white font-bold">
            {hud.score.toLocaleString()} <span className="text-[#F45116]">x{hud.combo}</span>
          </span>
          <span className="text-[#F5F1EA]/80">{hud.coins}c</span>

          {/* Quick In-Game Track Switcher Button */}
          <button
            type="button"
            onClick={() => setTrackPickerOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-sans font-semibold cursor-pointer transition-colors ${
              trackPickerOpen
                ? 'bg-[#F45116] border-[#F45116] text-white'
                : 'border-white/20 text-white hover:border-[#F45116]'
            }`}
          >
            <MapPin className="w-3 h-3 text-current" aria-hidden="true" />
            <span>{track.name}</span>
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>

        {/* Minimap progress strip toward next 1000m milestone */}
        <div className="hidden xl:flex items-center gap-2 min-w-[130px]">
          <span className="font-mono-tabular text-[10px] text-[#F5F1EA]/65">
            Next {Math.floor(hud.distanceM / 1000) + 1}km
          </span>
          <div className="w-20 h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-[#F45116] transition-all duration-100"
              style={{ width: `${(milestoneProgress * 100).toFixed(1)}%` }}
            />
          </div>
        </div>

        {/* Mode / Health, Nitro & Utility Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'blitz90' ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F45116]/20 border border-[#F45116] font-mono-tabular text-[11px] font-bold text-white">
              <Timer className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
              <span>{hud.timeLeft.toFixed(1)}s</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
              <div className="w-16 h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#F45116]"
                  style={{ width: `${Math.max(0, (hud.health / hud.maxHealth) * 100)}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#FF8A3D]" aria-hidden="true" />
            <div className="w-14 h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#FF8A3D]"
                style={{ width: `${Math.max(0, (hud.nitro / hud.maxNitro) * 100)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleGhost}
            className="hidden sm:inline-flex px-2.5 py-1 rounded-full border border-white/15 text-[11px] font-semibold text-white/85 hover:border-[#F45116] cursor-pointer"
          >
            {showGhost ? 'Ghost: On' : 'Ghost: Off'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="p-1.5 rounded-full border border-white/15 text-white hover:border-[#F45116] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#F45116]" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleLite}
            aria-label="Toggle Lite mode"
            className={`px-2 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
              liteMode ? 'bg-[#F45116] border-[#F45116] text-white' : 'border-white/15 text-white/80'
            }`}
          >
            Lite
          </button>

          <button
            type="button"
            onClick={() => {
              setTrackPickerOpen(false);
              setPaused((p) => !p);
              setAutoPauseReason(null);
            }}
            aria-label={paused ? 'Resume' : 'Pause'}
            className="p-1.5 rounded-full border border-white/15 text-white hover:border-[#F45116] cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5 fill-current text-[#F45116]" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Game Canvas Container */}
      <div className="relative flex-1 min-h-[340px] sm:min-h-[390px]">
        <canvas
          ref={canvasRef}
          onTouchStart={(e) => handlePointerSteer(e.touches[0].clientX)}
          onTouchMove={(e) => handlePointerSteer(e.touches[0].clientX)}
          onTouchEnd={() => (pointerDragXRef.current = null)}
          className="w-full h-full block touch-none"
        />

        {/* Active Power-Up & Slipstream Badges */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          {hud.draftCharge > 0.12 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111111]/85 border border-[#F45116] text-white text-[11px] font-mono-tabular font-bold">
              Draft {Math.round(hud.draftCharge * 100)}%
            </span>
          )}
          {hud.shield && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111111]/85 border border-[#38BDF8] text-[#38BDF8] text-[11px] font-bold">
              <Shield className="w-3 h-3" aria-hidden="true" />
              Shield Ready
            </span>
          )}
          {hud.magnetSec > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#111111]/85 border border-[#F45116] text-[#F45116] text-[11px] font-mono-tabular font-bold">
              Magnet {hud.magnetSec}s
            </span>
          )}
          {hud.slowmoSec > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#111111]/85 border border-[#A855F7] text-[#C084FC] text-[11px] font-mono-tabular font-bold">
              Slow-Mo {hud.slowmoSec}s
            </span>
          )}
        </div>

        {/* Non-blocking Driver Radio Bubble */}
        {driverRadio && (
          <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 rounded-full bg-[#F5F1EA]/95 text-[#111111] pr-3.5 pl-1.5 py-1 shadow-lg border border-[#F45116]">
            <DriverAvatarSvg carId={car.id as CarId} size={28} />
            <span className="text-xs font-semibold">
              <strong className="text-[#F45116]">{car.driverName}:</strong> {driverRadio}
            </span>
          </div>
        )}

        {/* Milestone / Rival / Slipstream Banner */}
        {milestoneBanner && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full bg-[#F45116] text-white font-display font-bold text-xs sm:text-sm shadow-xl whitespace-nowrap">
            {milestoneBanner}
          </div>
        )}

        {/* Instant In-Game Track Switcher Modal */}
        {trackPickerOpen && (
          <div className="absolute inset-0 bg-[#111111]/90 flex flex-col items-center justify-center p-5 z-40">
            <span className="font-mono-tabular text-[11px] font-bold text-[#F45116] uppercase tracking-widest">
              Instant Circuit Swap
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1 mb-4">
              Change Track Mid-Session
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 w-full max-w-3xl">
              {ENDLESS_TRACKS.map((t) => {
                const isCurrent = t.id === track.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTrackPickerOpen(false);
                      onSwitchTrack(t.id);
                    }}
                    className={`rounded-2xl p-3 border text-left transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-[#F45116] border-[#F45116] text-white'
                        : 'bg-[#1D1B18] border-white/15 text-white hover:border-[#F45116]'
                    }`}
                  >
                    <div
                      className="h-8 w-full rounded-lg mb-2"
                      style={{
                        background: `linear-gradient(135deg, ${t.skyTop}, ${t.skyBottom})`,
                      }}
                    />
                    <div className="font-display text-xs font-bold leading-tight">{t.name}</div>
                    <div className="text-[10px] opacity-80 mt-0.5">
                      {isCurrent ? 'Current' : `Diff ${t.difficulty}/5`}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTrackPickerOpen(false)}
              className="mt-5 px-6 py-2.5 rounded-full border border-white/25 hover:border-[#F45116] text-white text-xs font-semibold cursor-pointer"
            >
              Resume {track.name}
            </button>
          </div>
        )}

        {/* Pause Modal Overlay (also includes quick Switch Track buttons) */}
        {paused && !trackPickerOpen && (
          <div className="absolute inset-0 bg-[#111111]/88 flex flex-col items-center justify-center p-6 text-center z-30">
            <span className="font-mono-tabular text-xs font-bold text-[#F45116] uppercase tracking-widest">
              {autoPauseReason || 'Game Paused'}
            </span>
            <h3 className="font-display text-2xl font-extrabold text-white mt-1">
              {track.name} · {car.name}
            </h3>

            {/* Quick Track Switch Strip inside Pause */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 max-w-xl">
              {ENDLESS_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSwitchTrack(t.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                    t.id === track.id
                      ? 'bg-[#F45116] border-[#F45116] text-white'
                      : 'bg-white/8 border-white/15 text-white/80 hover:border-[#F45116]'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  setAutoPauseReason(null);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F45116] text-white text-sm font-semibold cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={onExitToSelect}
                className="px-5 py-3 rounded-full border border-white/25 text-white text-sm font-semibold hover:border-[#F45116] cursor-pointer"
              >
                Full Select Menu
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Controls (Mobile / Tablet) & Desktop Control Legend */}
      <div className="px-4 py-2.5 bg-[#111111]/92 border-t border-white/10 flex items-center justify-between gap-2">
        <span className="hidden md:inline font-mono-tabular text-[11px] text-[#F5F1EA]/65">
          {car.name} · {track.name} ({mode === 'blitz90' ? '90s Blitz' : mode === 'hardcore' ? 'Hardcore 2x' : 'Endless'}) — A/D or Arrows Steer · Space Nitro · Draft cars & hit orange boost pads · P Pause
        </span>
        <div className="flex md:hidden items-center gap-2 w-full">
          <button
            type="button"
            onTouchStart={() => (keysRef.current.left = true)}
            onTouchEnd={() => (keysRef.current.left = false)}
            onMouseDown={() => (keysRef.current.left = true)}
            onMouseUp={() => (keysRef.current.left = false)}
            className="flex-1 py-3 rounded-full bg-white/12 text-white font-semibold text-xs flex items-center justify-center gap-1 select-none"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Left</span>
          </button>
          <button
            type="button"
            onTouchStart={() => (keysRef.current.nitro = true)}
            onTouchEnd={() => (keysRef.current.nitro = false)}
            onMouseDown={() => (keysRef.current.nitro = true)}
            onMouseUp={() => (keysRef.current.nitro = false)}
            className="flex-1 py-3 rounded-full bg-[#F45116] text-white font-bold text-xs flex items-center justify-center gap-1 select-none"
          >
            <Zap className="w-4 h-4" aria-hidden="true" />
            <span>Nitro</span>
          </button>
          <button
            type="button"
            onTouchStart={() => (keysRef.current.right = true)}
            onTouchEnd={() => (keysRef.current.right = false)}
            onMouseDown={() => (keysRef.current.right = true)}
            onMouseUp={() => (keysRef.current.right = false)}
            className="flex-1 py-3 rounded-full bg-white/12 text-white font-semibold text-xs flex items-center justify-center gap-1 select-none"
          >
            <span>Right</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
