import React, { useEffect, useRef, useState } from 'react';
import { Calendar, CarFront, CheckCircle2, KeyRound, XCircle } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  formatCurrency,
  isSafeImageUrl,
  SCENE_META,
  type BookingType,
  type CarRecord,
} from '../../types/fleet';

gsap.registerPlugin(ScrollTrigger);

interface CinematicCarSceneProps {
  car: CarRecord;
  index: number;
  total: number;
  reducedMotion: boolean;
  liteMode: boolean;
  onRequestBooking: (car: CarRecord, type: BookingType) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/**
 * Full-screen pinned scroll-driven racing car scene.
 * Scrubs forward when scrolling down and reverses seamlessly when scrolling up.
 * Never stretches, distorts, recolors, or morphs the car photography.
 */
const CinematicCarScene: React.FC<CinematicCarSceneProps> = ({
  car,
  index,
  total,
  reducedMotion,
  liteMode,
  onRequestBooking,
}) => {
  const sceneRef = useRef<HTMLElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const midLayerRef = useRef<HTMLDivElement | null>(null);
  const carRigRef = useRef<HTMLDivElement | null>(null);
  const smokeRef = useRef<HTMLDivElement | null>(null);
  const speedLinesRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const dustRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const preset = car.scenePreset || 'standard';
  const meta = SCENE_META[preset] ?? SCENE_META.standard;
  const isYellowJump = preset === 'yellow-jump';

  useEffect(() => {
    const el = sceneRef.current;
    if (!el || reducedMotion) return;

    const applyProgress = (pRaw: number) => {
      const p = clamp01(pRaw);
      let carX = 0;
      let carY = 0;
      let carRot = 0;
      let carScale = 1;
      let bgX = 0;
      let bgY = 0;
      let midX = 0;
      let smokeOpacity = 0;
      let smokeScale = 0.85;
      let speedOpacity = 0.12;
      let shadowX = 0;
      let shadowScaleX = 1;
      let shadowOpacity = 0.55;
      let dustOpacity = 0;

      if (preset === 'graffiti-drift') {
        // 1. Controlled urban drift, tire smoke, graffiti parallax
        if (p < 0.55) {
          const t = p / 0.55;
          carX = lerp(34, -26, t);
          carY = lerp(8, -4, t);
          carRot = lerp(0.8, -3.2, t);
          carScale = lerp(0.96, 1.05, t);
          smokeOpacity = lerp(0.08, 0.85, t);
          smokeScale = lerp(0.75, 1.32, t);
        } else {
          const t = (p - 0.55) / 0.45;
          carX = lerp(-26, 6, t);
          carY = lerp(-4, 0, t);
          carRot = lerp(-3.2, 0, t);
          carScale = lerp(1.05, 1.01, t);
          smokeOpacity = lerp(0.85, 0.18, t);
          smokeScale = lerp(1.32, 0.96, t);
        }
        bgX = lerp(52, -52, p);
        midX = lerp(-86, 86, p);
        speedOpacity = p > 0.1 && p < 0.9 ? 0.5 : 0.14;
      } else if (preset === 'mountain-hairpin') {
        // 2. Sweeping hairpin drift, layered camera movement, speed lines
        if (p < 0.5) {
          const t = p / 0.5;
          carX = lerp(-40, 28, t);
          carY = lerp(10, -8, t);
          carRot = lerp(-2.4, 2.2, t);
          carScale = lerp(0.96, 1.06, t);
          smokeOpacity = lerp(0.1, 0.55, t);
          smokeScale = lerp(0.8, 1.18, t);
        } else {
          const t = (p - 0.5) / 0.5;
          carX = lerp(28, -6, t);
          carY = lerp(-8, 0, t);
          carRot = lerp(2.2, -0.4, t);
          carScale = lerp(1.06, 1.01, t);
          smokeOpacity = lerp(0.55, 0.12, t);
          smokeScale = lerp(1.18, 0.9, t);
        }
        bgX = lerp(-62, 62, p);
        bgY = lerp(-12, 12, p);
        midX = lerp(94, -94, p);
        speedOpacity = lerp(0.18, 0.85, Math.sin(p * Math.PI));
      } else if (preset === 'illustrated-turn') {
        // 3. Stylized racing turn preserving exact original illustration style
        if (p < 0.5) {
          const t = p / 0.5;
          carX = lerp(-30, 26, t);
          carY = lerp(8, -10, t);
          carRot = lerp(-2.8, 2.4, t);
          carScale = lerp(0.97, 1.055, t);
        } else {
          const t = (p - 0.5) / 0.5;
          carX = lerp(26, 0, t);
          carY = lerp(-10, 0, t);
          carRot = lerp(2.4, 0, t);
          carScale = lerp(1.055, 1.01, t);
        }
        bgX = lerp(48, -48, p);
        midX = lerp(-76, 76, p);
        speedOpacity = lerp(0.24, 0.9, Math.sin(p * Math.PI));
      } else if (preset === 'yellow-jump') {
        // 4. Launch, short jump, bouncy landing, moving shadow
        carX = lerp(-24, 24, p);
        if (p < 0.2) {
          const t = p / 0.2;
          carY = lerp(0, 10, t);
          carRot = lerp(0, -1.2, t);
          carScale = lerp(0.98, 1.0, t);
          shadowScaleX = lerp(0.96, 1.08, t);
          shadowOpacity = lerp(0.55, 0.72, t);
        } else if (p < 0.56) {
          const t = (p - 0.2) / 0.36;
          const arc = Math.sin(t * Math.PI);
          carY = lerp(10, -4, t) - arc * 58;
          carRot = lerp(-1.2, -4.0, arc) + t * 2.5;
          carScale = 1 + arc * 0.045;
          shadowX = carX - arc * 22;
          shadowScaleX = 1 - arc * 0.28;
          shadowOpacity = 0.68 - arc * 0.38;
        } else if (p < 0.74) {
          const t = (p - 0.56) / 0.18;
          const impact = Math.sin(t * Math.PI);
          carY = impact * 14;
          carRot = lerp(1.4, 0.3, t);
          carScale = 1 + impact * 0.02;
          shadowScaleX = 1 + impact * 0.18;
          shadowOpacity = 0.64 + impact * 0.26;
          dustOpacity = impact * 0.85;
        } else {
          const t = (p - 0.74) / 0.26;
          const bounce = Math.sin(t * Math.PI * 1.5) * (1 - t);
          carY = -bounce * 13;
          carRot = bounce * 1.1;
          shadowScaleX = 1 - Math.abs(bounce) * 0.06;
          dustOpacity = lerp(0.32, 0.04, t);
        }
        bgX = lerp(32, -32, p);
        midX = lerp(-60, 60, p);
        speedOpacity = p > 0.16 && p < 0.64 ? 0.55 : 0.12;
      } else {
        // Newly added cars: smooth scroll zoom and parallax
        carScale = lerp(0.95, 1.07, p);
        carY = lerp(18, -14, p);
        carX = lerp(-12, 12, p);
        bgX = lerp(36, -36, p);
        bgY = lerp(14, -14, p);
        midX = lerp(-54, 54, p);
        speedOpacity = 0.25;
      }

      if (carRigRef.current) {
        carRigRef.current.style.transform = `translate3d(${carX.toFixed(1)}px, ${carY.toFixed(
          1
        )}px, 0) rotate(${carRot.toFixed(2)}deg) scale(${carScale.toFixed(4)})`;
      }
      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = `translate3d(${bgX.toFixed(1)}px, ${bgY.toFixed(
          1
        )}px, 0)`;
      }
      if (midLayerRef.current) {
        midLayerRef.current.style.transform = `translate3d(${midX.toFixed(1)}px, 0, 0)`;
      }
      if (smokeRef.current) {
        smokeRef.current.style.opacity = smokeOpacity.toFixed(3);
        smokeRef.current.style.transform = `scale(${smokeScale.toFixed(3)})`;
      }
      if (speedLinesRef.current) {
        speedLinesRef.current.style.opacity = speedOpacity.toFixed(3);
      }
      if (shadowRef.current) {
        shadowRef.current.style.opacity = shadowOpacity.toFixed(3);
        shadowRef.current.style.transform = `translate3d(calc(-50% + ${shadowX.toFixed(
          1
        )}px), 0, 0) scaleX(${shadowScaleX.toFixed(3)})`;
      }
      if (dustRef.current) {
        dustRef.current.style.opacity = dustOpacity.toFixed(3);
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, p).toFixed(4)})`;
      }
    };

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const createPin = (endDist: string) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: endDist,
          pin: true,
          scrub: 0.45,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyProgress(self.progress),
        });
      };

      mm.add('(min-width: 1024px)', () => createPin('+=145%'));
      mm.add('(max-width: 1023px)', () => createPin('+=105%'));
      applyProgress(0.08);
    }, sceneRef);

    return () => ctx.revert();
  }, [preset, reducedMotion]);

  const safeImg = isSafeImageUrl(car.image) && !imgFailed ? car.image : '';
  const rideUnset = car.ridePrice === null || car.ridePrice <= 0;
  const rentUnset = car.rentPrice === null || car.rentPrice <= 0;

  return (
    <section
      id={`fleet-scene-${car.id}`}
      ref={sceneRef}
      aria-label={`${car.name} — ${meta.chapterLabel}`}
      className="relative min-h-[100svh] lg:h-[100svh] flex flex-col justify-between overflow-hidden bg-[#F5F1EA] text-[#111111] border-t border-[#111111]/10"
    >
      {/* Layered Background Parallax */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          ref={bgLayerRef}
          className="absolute -inset-x-24 -inset-y-8 will-change-transform"
        >
          {preset === 'graffiti-drift' && (
            <>
              <div
                className="absolute inset-0 opacity-75"
                style={{
                  background:
                    'radial-gradient(ellipse 70% 55% at 50% 48%, rgba(244,81,22,0.12), rgba(245,241,234,0.96) 76%)',
                }}
              />
              {/* Abstract urban wall panels behind car */}
              <div className="absolute inset-x-0 top-[14%] bottom-[20%] flex justify-around opacity-40">
                <div className="w-[22%] border-x border-[#111111]/10 bg-gradient-to-b from-[#F45116]/12 via-transparent to-[#111111]/5 -skew-x-6" />
                <div className="w-[26%] border-x border-[#111111]/10 bg-gradient-to-b from-white/70 via-transparent to-[#111111]/5 skew-x-3" />
                <div className="w-[20%] border-x border-[#F45116]/20 bg-gradient-to-b from-[#F45116]/10 via-transparent to-[#111111]/5 -skew-x-4" />
              </div>
            </>
          )}

          {preset === 'mountain-hairpin' && (
            <>
              <div
                className="absolute inset-0 opacity-85"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(186,214,238,0.45) 0%, rgba(245,241,234,0.88) 58%, rgba(245,241,234,1) 96%)',
                }}
              />
              <svg
                viewBox="0 0 1440 280"
                preserveAspectRatio="none"
                className="absolute bottom-[24%] left-0 w-full h-56 opacity-40"
              >
                <path
                  d="M0 280 L220 135 L430 190 L720 42 L980 175 L1210 112 L1440 280 Z"
                  fill="#B9C9D8"
                />
              </svg>
            </>
          )}

          {preset === 'illustrated-turn' && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 68% 58% at 50% 48%, rgba(220,38,38,0.12) 0%, rgba(245,241,234,0.96) 76%)',
              }}
            />
          )}

          {preset === 'yellow-jump' && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 50% at 50% 35%, rgba(234,179,8,0.14) 0%, rgba(235,230,220,0.65) 52%, rgba(245,241,234,0.98) 92%)',
              }}
            />
          )}

          {preset === 'standard' && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 70% 56% at 50% 46%, rgba(244,81,22,0.1) 0%, rgba(245,241,234,0.96) 78%)',
              }}
            />
          )}
        </div>

        {/* Speed Lines Overlay */}
        {!liteMode && !reducedMotion && (
          <div
            ref={speedLinesRef}
            className="absolute inset-0 opacity-25 will-change-transform transition-opacity duration-150"
          >
            <div className="absolute left-0 top-[24%] w-[20%] h-[2px] bg-gradient-to-r from-[#F45116] to-transparent" />
            <div className="absolute left-0 top-[56%] w-[15%] h-[1.5px] bg-gradient-to-r from-[#111111]/40 to-transparent" />
            <div className="absolute left-0 top-[74%] w-[24%] h-[1.5px] bg-gradient-to-r from-[#F45116]/75 to-transparent" />
            <div className="absolute right-0 top-[28%] w-[22%] h-[2px] bg-gradient-to-l from-[#F45116] to-transparent" />
            <div className="absolute right-0 top-[62%] w-[16%] h-[1.5px] bg-gradient-to-l from-[#111111]/40 to-transparent" />
            <div className="absolute right-0 top-[78%] w-[20%] h-[1.5px] bg-gradient-to-l from-[#F45116]/75 to-transparent" />
          </div>
        )}

        {/* Faster Foreground Track Curb Parallax */}
        <div
          ref={midLayerRef}
          className="absolute bottom-[16%] sm:bottom-[14%] -inset-x-28 h-2 flex items-center justify-around opacity-45 will-change-transform"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <span
              key={i}
              className={`h-1 w-12 rounded-full ${
                i % 2 === 0 ? 'bg-[#F45116]' : 'bg-[#111111]/25'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main Layout: Clean top heading | Uncropped car stage | Bottom details & booking bar */}
      <div className="relative z-10 max-w-[1440px] mx-auto w-full flex-1 flex flex-col justify-between gap-3 sm:gap-4 px-4 sm:px-8 lg:px-12 pt-20 pb-5 sm:pt-24 sm:pb-7">
        {/* TOP HEADER (Separated from car artwork) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852] mb-1.5 font-mono-tabular">
              <span className="text-[#F45116] font-semibold">
                {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{meta.chapterLabel}</span>
              {car.hidden && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-semibold">Hidden from visitors</span>
                </>
              )}
            </div>
            <h2
              className="font-display font-extrabold text-[clamp(1.75rem,3.6vw,3.1rem)] leading-[1.04] tracking-[-0.03em] text-[#111111]"
              style={{ textWrap: 'balance' }}
            >
              {car.name}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5C5852] max-w-xl leading-relaxed">
              {meta.description}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm shrink-0">
            {car.available ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Available for booking
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                Currently unavailable
              </span>
            )}
          </div>
        </div>

        {/* CENTER UNCROPPED CAR STAGE (Never stretched, distorted, or recolored) */}
        <div className="relative flex-1 min-h-[240px] sm:min-h-[320px] max-h-[54svh] flex items-center justify-center my-auto">
          {/* Dynamic Moving Ground Shadow */}
          <div
            ref={shadowRef}
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 rounded-full blur-xl will-change-transform ${
              isYellowJump
                ? 'bottom-[3%] w-[46%] max-w-[340px] h-7 bg-[#111111]/40'
                : 'bottom-[2%] w-[64%] max-w-[680px] h-6 bg-[#111111]/35'
            }`}
            style={{ transform: 'translate3d(-50%, 0, 0)', opacity: 0.45 }}
          />

          {/* Car Rig */}
          <div
            ref={carRigRef}
            className="relative z-10 w-full h-full flex items-center justify-center will-change-transform"
          >
            {safeImg ? (
              <img
                src={safeImg}
                alt={car.name}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="max-w-full max-h-full w-auto h-auto object-contain rounded-2xl shadow-[0_24px_54px_-18px_rgba(17,17,17,0.32)] border border-[#111111]/8 select-none"
              />
            ) : (
              <div className="w-full max-w-2xl aspect-[16/9] rounded-2xl bg-white border border-[#111111]/12 flex flex-col items-center justify-center gap-2 text-[#5C5852]">
                <CarFront className="w-10 h-10 text-[#F45116]" aria-hidden="true" />
                <p className="text-sm font-medium text-[#111111]">{car.name}</p>
                <p className="text-xs opacity-75">Image unavailable</p>
              </div>
            )}
          </div>

          {/* Tire Smoke Overlay (Drift Scenes) */}
          {(preset === 'graffiti-drift' || preset === 'mountain-hairpin') &&
            !liteMode &&
            !reducedMotion && (
              <div
                ref={smokeRef}
                aria-hidden="true"
                className="pointer-events-none absolute z-10 bottom-[4%] left-[8%] sm:left-[18%] flex items-end gap-2 will-change-transform"
                style={{ opacity: 0.14 }}
              >
                <span className="w-28 h-14 sm:w-44 sm:h-20 rounded-full bg-white/85 blur-2xl" />
                <span className="w-20 h-12 sm:w-32 sm:h-16 rounded-full bg-[#D8D3C9]/70 blur-xl -ml-10" />
              </div>
            )}

          {/* Landing Dust Puffs (Yellow Car Jump Scene) */}
          {preset === 'yellow-jump' && !liteMode && !reducedMotion && (
            <div
              ref={dustRef}
              aria-hidden="true"
              className="pointer-events-none absolute z-10 inset-x-0 bottom-[3%] flex justify-center gap-36 sm:gap-60"
              style={{ opacity: 0 }}
            >
              <span className="w-24 h-8 rounded-full bg-[#C8C0B2]/65 blur-md" />
              <span className="w-24 h-8 rounded-full bg-[#C8C0B2]/65 blur-md" />
            </div>
          )}
        </div>

        {/* BOTTOM INFO, PRICING & BOOKING BAR (Separated from car image) */}
        <div className="border-t border-[#111111]/12 pt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm text-[#3F3B36] leading-relaxed line-clamp-2 sm:line-clamp-none">
              {car.details}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 shrink-0">
            <div className="flex items-center gap-5 tabular-nums">
              <div>
                <p className="text-[11px] text-[#5C5852]">Ride price</p>
                <p className="text-base sm:text-lg font-display font-bold text-[#111111]">
                  {rideUnset ? 'Price pending' : formatCurrency(car.ridePrice)}
                </p>
              </div>
              <div className="w-px h-8 bg-[#111111]/12" aria-hidden="true" />
              <div>
                <p className="text-[11px] text-[#5C5852]">Rent per day</p>
                <p className="text-base sm:text-lg font-display font-bold text-[#111111]">
                  {rentUnset ? 'Price pending' : formatCurrency(car.rentPrice)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!car.available}
                onClick={() => onRequestBooking(car, 'ride')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] disabled:bg-[#111111]/10 disabled:text-[#111111]/40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Request a Ride</span>
              </button>
              <button
                type="button"
                disabled={!car.available}
                onClick={() => onRequestBooking(car, 'rent')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full border border-[#111111]/25 hover:border-[#F45116] hover:text-[#F45116] disabled:border-[#111111]/10 disabled:text-[#111111]/35 disabled:cursor-not-allowed text-[#111111] bg-white/70 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Rent This Car</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scroll scrub indicator bar */}
        <div className="h-[2px] w-full bg-[#111111]/10 overflow-hidden rounded-full" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[#F45116]"
            style={{ transform: reducedMotion ? 'scaleX(1)' : 'scaleX(0.08)' }}
          />
        </div>
      </div>
    </section>
  );
};

interface CinematicCarScenesProps {
  cars: CarRecord[];
  loading: boolean;
  error: string | null;
  liteMode?: boolean;
  onRequestBooking: (car: CarRecord, type: BookingType) => void;
}

export const CinematicCarScenes: React.FC<CinematicCarScenesProps> = ({
  cars,
  loading,
  error,
  liteMode = false,
  onRequestBooking,
}) => {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  if (loading) {
    return (
      <section
        id="fleet-showcase"
        data-section-index="02"
        className="min-h-[60svh] bg-[#F5F1EA] text-[#111111] flex items-center justify-center px-6 py-24"
      >
        <div className="max-w-md w-full text-center space-y-3">
          <div className="h-2 w-32 mx-auto rounded bg-[#111111]/12 animate-pulse" />
          <p className="text-sm text-[#5C5852]">Loading live fleet showcase...</p>
        </div>
      </section>
    );
  }

  return (
    <div id="fleet-showcase" data-section-index="02" className="bg-[#F5F1EA] text-[#111111]">
      {error && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-8">
          <div
            role="alert"
            className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {error}
          </div>
        </div>
      )}

      {cars.length === 0 ? (
        <section className="min-h-[50svh] flex items-center justify-center px-6 py-24 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-2xl font-bold text-[#111111]">No cars visible yet</h2>
            <p className="text-sm text-[#5C5852]">
              Cars added and unhidden in the admin panel will appear here immediately.
            </p>
          </div>
        </section>
      ) : (
        cars.map((car, index) => (
          <CinematicCarScene
            key={car.id}
            car={car}
            index={index}
            total={cars.length}
            reducedMotion={reducedMotion}
            liteMode={liteMode}
            onRequestBooking={onRequestBooking}
          />
        ))
      )}
    </div>
  );
};
