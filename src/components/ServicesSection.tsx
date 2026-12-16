import React, { useEffect, useRef } from 'react';
import { ArrowRight, Compass, Cpu, Gauge } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { MagneticButton } from './ui/MagneticButton';
import { FloatingPartsBg } from './ui/FloatingPartsBg';
import { TiltShineCard } from './ui/TiltShineCard';

gsap.registerPlugin(ScrollTrigger);

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  description: string;
  deliverables: string[];
  metric: string;
  tiltClass: string;
  icon: 'compass' | 'gauge' | 'cpu';
}

export const SERVICES_DATA: ServiceItem[] = [
  {
    id: 'design',
    number: '01',
    title: 'Automotive Design',
    description:
      'Sculpted exterior surfacing, wind-tunnel proportions, and bespoke carbon cabin architecture.',
    deliverables: [
      'Full-scale clay and NURBS surfacing',
      'Active aero louver integration',
      'Bespoke cockpit material curation',
    ],
    metric: '0.24 Cd Target',
    tiltClass: 'lg:-rotate-[1.5deg]',
    icon: 'compass',
  },
  {
    id: 'engineering',
    number: '02',
    title: 'Performance Engineering',
    description:
      'Chassis dynamics, titanium exhaust acoustics, and track-calibrated suspension telemetry.',
    deliverables: [
      'Carbon monocoque structural analysis',
      'Twin-turbo and hybrid powertrain tuning',
      'Carbon-ceramic braking kinematics',
    ],
    metric: '1,100+ HP Output',
    tiltClass: 'lg:rotate-[1.25deg]',
    icon: 'gauge',
  },
  {
    id: 'mobility',
    number: '03',
    title: 'Future Mobility',
    description:
      'Solid-state electric architectures, software-defined drivetrains, and intuitive cockpit displays.',
    deliverables: [
      '800V tri-motor torque vectoring',
      'Low-latency instrument interface',
      'Connected fleet digital-twin telemetry',
    ],
    metric: '1.9s 0–100 km/h',
    tiltClass: 'lg:-rotate-[1deg]',
    icon: 'cpu',
  },
];

interface ServicesSectionProps {
  liteMode?: boolean;
  onSelectService: (service: ServiceItem) => void;
  onViewAllServices: () => void;
}

/**
 * Sticky stacking service cards with floating mechanical parts background,
 * glossy 3D tilt-and-shine cards, and 3D metallic-and-orange abstract SVG visuals.
 */
export const ServicesSection: React.FC<ServicesSectionProps> = ({
  liteMode = false,
  onSelectService,
  onViewAllServices,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const words = sectionRef.current?.querySelectorAll('.services-word-anim');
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
        cardRefs.current.forEach((card, idx) => {
          const nextCard = cardRefs.current[idx + 1];
          if (!card || !nextCard) return;

          gsap.to(card, {
            scale: 0.94 + idx * 0.015,
            opacity: 0.85,
            ease: 'none',
            scrollTrigger: {
              trigger: nextCard,
              start: 'top 68%',
              end: 'top 22%',
              scrub: true,
            },
          });
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const renderIcon = (icon: ServiceItem['icon']) => {
    switch (icon) {
      case 'compass':
        return <Compass className="w-5 h-5" aria-hidden="true" />;
      case 'gauge':
        return <Gauge className="w-5 h-5" aria-hidden="true" />;
      case 'cpu':
        return <Cpu className="w-5 h-5" aria-hidden="true" />;
    }
  };

  const renderArtwork = (idx: number) => {
    if (idx === 0) {
      return (
        <svg
          viewBox="0 0 480 220"
          fill="none"
          aria-hidden="true"
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
        >
          <defs>
            <linearGradient id="svc-bg-1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B1A18" />
              <stop offset="60%" stopColor="#2A2623" />
              <stop offset="100%" stopColor="#111111" />
            </linearGradient>
            <linearGradient id="svc-orange-1" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#F45116" stopOpacity="0" />
              <stop offset="45%" stopColor="#F45116" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FF9654" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <rect width="480" height="220" fill="url(#svc-bg-1)" />
          <path
            d="M-20 175C90 150 185 88 285 95C370 101 430 140 505 110"
            stroke="url(#svc-orange-1)"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.35"
          />
          <path
            d="M15 162C125 130 225 78 320 92C395 103 442 130 495 105"
            stroke="url(#svc-orange-1)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M40 190C140 165 245 125 360 132C425 136 460 155 495 142"
            stroke="#F5F1EA"
            strokeOpacity="0.24"
            strokeWidth="1.5"
          />
        </svg>
      );
    }

    if (idx === 1) {
      return (
        <svg
          viewBox="0 0 480 220"
          fill="none"
          aria-hidden="true"
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
        >
          <defs>
            <radialGradient id="svc-radial-2" cx="62%" cy="45%" r="58%">
              <stop offset="0%" stopColor="#F45116" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#421C0D" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#101010" />
            </radialGradient>
          </defs>
          <rect width="480" height="220" fill="url(#svc-radial-2)" />
          <path
            d="M-10 150Q140 40 275 135T500 95"
            stroke="#F5F1EA"
            strokeOpacity="0.3"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M0 185Q160 95 290 150T500 130"
            stroke="#F45116"
            strokeWidth="3"
            fill="none"
          />
          <circle cx="300" cy="108" r="56" stroke="#F5F1EA" strokeOpacity="0.22" strokeWidth="1.2" />
          <circle cx="300" cy="108" r="36" stroke="#F45116" strokeWidth="2.5" strokeDasharray="16 10" />
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 480 220"
        fill="none"
        aria-hidden="true"
        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
      >
        <defs>
          <radialGradient id="svc-sphere-3" cx="42%" cy="38%" r="52%">
            <stop offset="0%" stopColor="#FF9757" />
            <stop offset="35%" stopColor="#F45116" />
            <stop offset="76%" stopColor="#2D1208" />
            <stop offset="100%" stopColor="#111111" />
          </radialGradient>
        </defs>
        <rect width="480" height="220" fill="#141312" />
        <circle cx="245" cy="112" r="76" fill="url(#svc-sphere-3)" />
        <ellipse
          cx="245"
          cy="112"
          rx="140"
          ry="34"
          transform="rotate(-14 245 112)"
          stroke="#F5F1EA"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />
        <ellipse
          cx="245"
          cy="112"
          rx="165"
          ry="42"
          transform="rotate(9 245 112)"
          stroke="#F45116"
          strokeOpacity="0.7"
          strokeWidth="1.8"
        />
      </svg>
    );
  };

  return (
    <section
      id="services"
      ref={sectionRef}
      data-section-index="03"
      className="relative py-24 lg:py-36 section-wipe-surface overflow-hidden"
    >
      <FloatingPartsBg variant="services" liteMode={liteMode} />

      <svg
        aria-hidden="true"
        viewBox="0 0 1440 320"
        fill="none"
        className="pointer-events-none absolute top-1/2 left-0 w-full opacity-25"
      >
        <path
          d="M-60 220C280 280 620 40 1500 180"
          stroke="#111111"
          strokeOpacity="0.16"
          strokeWidth="1"
        />
      </svg>

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Header Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <SectionEyebrow label="Our Services" partIcon="spoiler" className="mb-5" />

            <SplitHeading
              as="h2"
              outlineToFill
              wordClassName="split-word-inner services-word-anim"
              className="font-display font-extrabold text-[clamp(2.1rem,3.9vw,3.5rem)] leading-[1.03] tracking-[-0.035em] text-[#111111]"
              lines={[
                { tokens: [{ text: 'From concept' }] },
                { tokens: [{ text: 'to creation —' }] },
                { tokens: [{ text: 'we do it all.', accent: true }] },
              ]}
            />

            <p className="mt-5 text-base text-[#5C5852] max-w-md leading-relaxed">
              Three integrated disciplines uniting coachbuilt aerodynamics, bespoke powertrains, and interactive digital flagships.
            </p>

            <div className="mt-8">
              <MagneticButton
                type="button"
                onClick={onViewAllServices}
                className="inline-flex items-center gap-3 px-6 py-3 rounded-full border border-[#111111]/25 text-sm font-semibold text-[#111111] hover:bg-[#111111] hover:text-[#F5F1EA] hover:border-[#111111] transition-colors"
              >
                <span>View All Services</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>

          {/* Right: Sticky Stacking Floating Cards with 3D Tilt & Glossy Shine */}
          <div className="lg:col-span-7 flex flex-col gap-8 lg:gap-10">
            {SERVICES_DATA.map((service, idx) => (
              <div
                key={service.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={{
                  top: `${96 + idx * 24}px`,
                }}
                className={`lg:sticky ${service.tiltClass} transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-2 hover:rotate-0`}
              >
                <TiltShineCard
                  liteMode={liteMode}
                  className="group rounded-[30px] bg-[#F5F1EA]/85 backdrop-blur-md border border-[#111111]/8 p-6 sm:p-8 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.12)] hover:shadow-[0_32px_70px_-18px_rgba(17,17,17,0.18)]"
                >
                  <div className="relative z-10 flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <span className="w-11 h-11 rounded-2xl bg-[#111111] text-[#F5F1EA] flex items-center justify-center shrink-0 group-hover:bg-[#F45116] transition-colors duration-300">
                        {renderIcon(service.icon)}
                      </span>
                      <div>
                        <span className="font-mono-tabular text-[11px] font-medium text-[#5C5852]">
                          {service.number} · {service.metric}
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[#111111]">
                          {service.title}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Inspect ${service.title} specifications`}
                      onClick={() => onSelectService(service)}
                      data-cursor="interactive"
                      className="w-11 h-11 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0 transition-all duration-300 group-hover:bg-[#F45116] group-hover:scale-105 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="relative z-10 mt-4 text-sm sm:text-[15px] text-[#5C5852] leading-relaxed max-w-xl">
                    {service.description}
                  </p>

                  <button
                    type="button"
                    onClick={() => onSelectService(service)}
                    className="relative z-10 mt-6 w-full h-44 sm:h-52 rounded-[20px] overflow-hidden block text-left focus-visible:outline-2 focus-visible:outline-[#F45116] cursor-pointer"
                    aria-label={`Open ${service.title} details`}
                    data-cursor="interactive"
                  >
                    {renderArtwork(idx)}
                  </button>
                </TiltShineCard>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
