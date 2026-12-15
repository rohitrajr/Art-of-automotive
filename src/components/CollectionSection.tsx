import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AOA_IMAGES } from '../config/images';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { SmartImage } from './ui/SmartImage';

gsap.registerPlugin(ScrollTrigger);

export interface VehicleModel {
  id: string;
  num: string;
  title: string;
  category: string;
  image: string;
  alt: string;
  power: string;
  acceleration: string;
  topSpeed: string;
  summary: string;
}

export const COLLECTION_MODELS: VehicleModel[] = [
  {
    id: 'supercar',
    num: '01',
    title: 'The Supercar',
    category: 'Mid-Engine Carbon Track',
    image: AOA_IMAGES.collection.supercar.src,
    alt: AOA_IMAGES.collection.supercar.alt,
    power: '980 HP',
    acceleration: '2.3s',
    topSpeed: '355 km/h',
    summary:
      'Built around a featherweight autoclaved carbon tub with active ground-effect diffusers and naturally aspirated high-revving acoustics.',
  },
  {
    id: 'grand-tourer',
    num: '02',
    title: 'The Grand Tourer',
    category: 'Continental V12 Coupe',
    image: AOA_IMAGES.collection.grandTourer.src,
    alt: AOA_IMAGES.collection.grandTourer.alt,
    power: '780 HP',
    acceleration: '2.9s',
    topSpeed: '332 km/h',
    summary:
      'Long-hood sculpted grand touring poise balancing transcontinental refinement with surgical mountain-pass composure.',
  },
  {
    id: 'electric-icon',
    num: '03',
    title: 'The Electric Icon',
    category: '800V Hyper-GT Prototype',
    image: AOA_IMAGES.collection.electricIcon.src,
    alt: AOA_IMAGES.collection.electricIcon.alt,
    power: '1,240 HP',
    acceleration: '1.9s',
    topSpeed: '340 km/h',
    summary:
      'Quad-axle torque vectoring wrapped in seamless monolithic bodywork with a full-width burnt-orange horizon signature.',
  },
];

export interface CarColorOption {
  id: string;
  name: string;
  swatchHex: string;
  tintHex: string;
  blendMode: React.CSSProperties['mixBlendMode'];
  overlayOpacity: number;
  imageFilter: string;
}

const CAR_COLORS: CarColorOption[] = [
  {
    id: 'racing-orange',
    name: 'Racing Orange',
    swatchHex: '#F45116',
    tintHex: '#F45116',
    blendMode: 'color',
    overlayOpacity: 0.42,
    imageFilter: 'contrast(1.08) saturate(1.15)',
  },
  {
    id: 'pearl-white',
    name: 'Pearl White',
    swatchHex: '#F2EFE9',
    tintHex: '#F5F1EA',
    blendMode: 'soft-light',
    overlayOpacity: 0.55,
    imageFilter: 'grayscale(0.82) brightness(1.18) contrast(1.06)',
  },
  {
    id: 'obsidian-black',
    name: 'Obsidian Black',
    swatchHex: '#151515',
    tintHex: '#0A0A0A',
    blendMode: 'multiply',
    overlayOpacity: 0.45,
    imageFilter: 'grayscale(0.95) brightness(0.86) contrast(1.26)',
  },
  {
    id: 'silver',
    name: 'Silver',
    swatchHex: '#B6B9BE',
    tintHex: '#C8CDD4',
    blendMode: 'saturation',
    overlayOpacity: 0.65,
    imageFilter: 'grayscale(0.75) brightness(1.08) contrast(1.12)',
  },
];

interface CollectionSectionProps {
  scrollVelocityRef: React.MutableRefObject<number>;
  onSelectVehicle: (vehicle: VehicleModel) => void;
}

/**
 * Pinned horizontal scroll showcase with outlined parallax numerals,
 * 3D perspective card tilt, "Drag to explore" cursor pill, orange progress bar,
 * and interactive car finish configurator swatches.
 */
export const CollectionSection: React.FC<CollectionSectionProps> = ({
  scrollVelocityRef,
  onSelectVehicle,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const mobileRowRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const bgNumRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const cardInnerRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeColorId, setActiveColorId] = useState<string>('racing-orange');
  const [hoverDrag, setHoverDrag] = useState(false);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const scrollTweenRef = useRef<gsap.core.Tween | null>(null);

  const activeColor =
    CAR_COLORS.find((c) => c.id === activeColorId) || CAR_COLORS[0];

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const applyVelocitySkew = () => {
      const skewVal = Math.max(-3.5, Math.min(3.5, scrollVelocityRef.current * -0.06));
      cardInnerRefs.current.forEach((el) => {
        if (el) {
          el.style.setProperty('--aoa-skew-y', `${skewVal.toFixed(2)}deg`);
        }
      });
      rafId = requestAnimationFrame(applyVelocitySkew);
    };
    rafId = requestAnimationFrame(applyVelocitySkew);

    const ctx = gsap.context(() => {
      const words = sectionRef.current?.querySelectorAll('.collection-word-anim');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.045,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 76%',
              once: true,
            },
          }
        );
      }

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const track = trackRef.current;
        if (!track) return;

        const getScrollAmount = () => Math.max(320, track.scrollWidth - track.parentElement!.clientWidth + 40);

        const tween = gsap.to(track, {
          x: () => -getScrollAmount(),
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: () => `+=${getScrollAmount() + 280}`,
            pin: true,
            scrub: 0.85,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressFillRef.current) {
                progressFillRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
              }
              const idx = Math.min(
                COLLECTION_MODELS.length - 1,
                Math.floor(self.progress * COLLECTION_MODELS.length)
              );
              setActiveIndex(idx);
            },
          },
        });
        scrollTweenRef.current = tween;

        // Parallax outlined background numerals
        bgNumRefs.current.forEach((numEl) => {
          if (!numEl) return;
          gsap.fromTo(
            numEl,
            { x: 48 },
            {
              x: -48,
              ease: 'none',
              scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top top',
                end: () => `+=${getScrollAmount() + 280}`,
                scrub: true,
              },
            }
          );
        });
      });
    }, sectionRef);

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, [scrollVelocityRef]);

  const handleStepNav = (dir: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(COLLECTION_MODELS.length - 1, activeIndex + dir));
    setActiveIndex(nextIdx);

    if (window.innerWidth >= 1024 && scrollTweenRef.current?.scrollTrigger) {
      const st = scrollTweenRef.current.scrollTrigger;
      const targetScroll =
        st.start + ((st.end - st.start) * nextIdx) / Math.max(1, COLLECTION_MODELS.length - 1);
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    } else if (mobileRowRef.current) {
      const cardWidth = mobileRowRef.current.clientWidth * 0.86;
      mobileRowRef.current.scrollBy({ left: dir * cardWidth, behavior: 'smooth' });
    }
  };

  const handleCardMove = (e: React.MouseEvent<HTMLElement>, idx: number) => {
    if (
      window.innerWidth < 1024 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const card = cardInnerRefs.current[idx];
    if (card) {
      card.style.transform = `perspective(900px) rotateX(${(-ny * 6).toFixed(2)}deg) rotateY(${(nx * 7).toFixed(2)}deg) skewY(var(--aoa-skew-y, 0deg))`;
    }
  };

  const handleCardLeave = (idx: number) => {
    const card = cardInnerRefs.current[idx];
    if (card) {
      card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) skewY(var(--aoa-skew-y, 0deg))';
    }
  };

  return (
    <section
      id="collection"
      ref={sectionRef}
      data-section-index="04"
      className="relative py-24 lg:py-0 lg:min-h-screen flex items-center overflow-hidden section-wipe-surface"
    >
      <div className="max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Control & Heading Column */}
          <div className="lg:col-span-4">
            <SectionEyebrow label="FEATURED COLLECTION" className="mb-5" />

            <SplitHeading
              as="h2"
              outlineToFill
              wordClassName="split-word-inner collection-word-anim"
              className="font-display font-extrabold text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.03] tracking-[-0.035em] text-[#111111]"
              lines={[
                { tokens: [{ text: "Machines We've" }] },
                { tokens: [{ text: 'Brought' }, { text: 'to Life.', accent: true }] },
              ]}
            />

            <p className="mt-5 text-sm sm:text-base text-[#5C5852] leading-relaxed max-w-sm">
              Three signature platforms engineered from clean sheets of carbon, alloy, and light.
            </p>

            {/* Car Color Configurator */}
            <div className="mt-7">
              <div className="flex items-center justify-between max-w-[260px] mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C5852]">
                  Finish
                </span>
                <span className="text-xs font-semibold text-[#111111]">
                  {activeColor.name}
                </span>
              </div>
              <div
                role="group"
                aria-label="Vehicle exterior paint finish"
                className="flex items-center gap-3"
              >
                {CAR_COLORS.map((color) => {
                  const selected = color.id === activeColorId;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      aria-label={`Select ${color.name} finish`}
                      aria-pressed={selected}
                      onClick={() => setActiveColorId(color.id)}
                      data-cursor="interactive"
                      className={`w-10 h-10 rounded-full flex items-center justify-center border transition-transform duration-200 cursor-pointer ${
                        selected
                          ? 'border-[#F45116] scale-110 ring-2 ring-[#F45116]/30'
                          : 'border-[#111111]/20 hover:scale-105'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-black/15"
                        style={{ backgroundColor: color.swatchHex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prev / Next Arrows + Progress Bar */}
            <div className="mt-7 flex items-center gap-4">
              <button
                type="button"
                aria-label="Previous vehicle"
                onClick={() => handleStepNav(-1)}
                disabled={activeIndex === 0}
                data-cursor="interactive"
                className="w-12 h-12 rounded-full border border-[#111111]/25 flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-35 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next vehicle"
                onClick={() => handleStepNav(1)}
                disabled={activeIndex === COLLECTION_MODELS.length - 1}
                data-cursor="interactive"
                className="w-12 h-12 rounded-full border border-[#111111]/25 flex items-center justify-center text-[#111111] hover:bg-[#F45116] hover:border-[#F45116] hover:text-white disabled:opacity-35 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <span className="ml-2 font-mono-tabular text-xs font-medium text-[#5C5852]">
                0{activeIndex + 1} / 0{COLLECTION_MODELS.length}
              </span>
            </div>

            <div className="mt-6 w-full max-w-[240px] h-[3px] bg-[#111111]/12 rounded-full overflow-hidden">
              <div
                ref={progressFillRef}
                className="h-full w-full bg-[#F45116] origin-left transition-transform duration-150"
                style={{
                  transform: `scaleX(${((activeIndex + 1) / COLLECTION_MODELS.length).toFixed(2)})`,
                }}
              />
            </div>
          </div>

          {/* Right Horizontal Track */}
          <div
            className="lg:col-span-8 relative overflow-hidden lg:overflow-visible"
            onMouseEnter={() => setHoverDrag(true)}
            onMouseLeave={() => setHoverDrag(false)}
            onMouseMove={(e) => setDragPos({ x: e.clientX, y: e.clientY })}
          >
            {/* Floating "Drag to explore" cursor badge (desktop only) */}
            {hoverDrag && (
              <div
                aria-hidden="true"
                className="hidden lg:flex fixed z-40 pointer-events-none -translate-x-1/2 -translate-y-1/2 items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F45116] text-white text-[11px] font-semibold tracking-wide shadow-lg"
                style={{ left: `${dragPos.x}px`, top: `${dragPos.y - 28}px` }}
              >
                <span>Drag to explore</span>
              </div>
            )}

            <div
              ref={(el) => {
                trackRef.current = el;
                mobileRowRef.current = el;
              }}
              className="flex gap-6 lg:gap-8 overflow-x-auto lg:overflow-visible pb-4 lg:pb-0 snap-x snap-mandatory lg:snap-none no-scrollbar"
            >
              {COLLECTION_MODELS.map((car, idx) => (
                <article
                  key={car.id}
                  ref={(el) => {
                    cardInnerRefs.current[idx] = el;
                  }}
                  onMouseMove={(e) => handleCardMove(e, idx)}
                  onMouseLeave={() => handleCardLeave(idx)}
                  className="relative shrink-0 w-[86vw] sm:w-[420px] lg:w-[440px] snap-start transition-transform duration-200 ease-out"
                >
                  {/* Large Outlined Background Numeral with Parallax */}
                  <span
                    ref={(el) => {
                      bgNumRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none select-none font-display font-extrabold text-[110px] lg:text-[148px] leading-none text-outline-ink absolute -top-12 -left-3 z-0"
                  >
                    {car.num}
                  </span>

                  {/* Card Surface */}
                  <div className="relative z-10 mt-6 rounded-[30px] bg-[#F5F1EA]/86 backdrop-blur-md border border-[#111111]/8 overflow-hidden shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] group">
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#141312]">
                      <SmartImage
                        src={car.image}
                        alt={car.alt}
                        loading="lazy"
                        fallbackTitle={car.title}
                        style={{ filter: activeColor.imageFilter }}
                        className="w-full h-full object-cover transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      />
                      {/* Smooth Layered Paint Finish Overlay */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 transition-all duration-500"
                        style={{
                          backgroundColor: activeColor.tintHex,
                          mixBlendMode: activeColor.blendMode,
                          opacity: activeColor.overlayOpacity,
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
                      />
                      <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4">
                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#F5F1EA]/75">
                            {car.category} · {activeColor.name}
                          </span>
                          <h3 className="font-display text-2xl font-bold text-white tracking-tight mt-0.5">
                            {car.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          aria-label={`Inspect ${car.title} specifications`}
                          onClick={() => onSelectVehicle(car)}
                          data-cursor="interactive"
                          className="w-11 h-11 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-colors duration-200 group-hover:bg-[#F45116] group-hover:text-white cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* 3 Precision Specs */}
                    <div className="p-6 grid grid-cols-3 gap-4 border-t border-[#111111]/8">
                      <div>
                        <span className="block text-[11px] text-[#5C5852]">Power</span>
                        <span className="font-mono-tabular text-sm sm:text-base font-bold text-[#111111]">
                          {car.power}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#5C5852]">0–100 km/h</span>
                        <span className="font-mono-tabular text-sm sm:text-base font-bold text-[#F45116]">
                          {car.acceleration}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#5C5852]">Top Speed</span>
                        <span className="font-mono-tabular text-sm sm:text-base font-bold text-[#111111]">
                          {car.topSpeed}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
