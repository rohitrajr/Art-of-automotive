import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MagneticButton } from './ui/MagneticButton';
import { PresentedByBadge } from './ui/PresentedByBadge';

gsap.registerPlugin(ScrollTrigger);

interface FooterProps {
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

/**
 * Editorial Footer with giant clip-path AOA reveal, rocket-eased Back to Top button,
 * and a one-time Easter egg car driving across the bottom when reaching the end.
 */
export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onScrollTopRocket,
  onReachFooter,
}) => {
  const footerRef = useRef<HTMLElement | null>(null);
  const giantLogoRef = useRef<HTMLDivElement | null>(null);
  const easterCarRef = useRef<HTMLDivElement | null>(null);
  const onReachFooterRef = useRef(onReachFooter);
  const [carTriggered, setCarTriggered] = useState(false);

  useEffect(() => {
    onReachFooterRef.current = onReachFooter;
  }, [onReachFooter]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Trigger checkered-flag lap finish when reaching footer
      ScrollTrigger.create({
        trigger: footerRef.current,
        start: 'top 86%',
        onEnter: () => {
          onReachFooterRef.current?.();
        },
      });

      if (prefersReduced) return;

      // Giant AOA wordmark clip-path reveal on scroll
      gsap.fromTo(
        giantLogoRef.current,
        { clipPath: 'inset(100% 0% 0% 0%)', y: 40 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
          duration: 1,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: giantLogoRef.current,
            start: 'top 92%',
            once: true,
          },
        }
      );

      // Easter egg car drives across once when reaching bottom of page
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
    }, footerRef);

    return () => ctx.revert();
  }, []);

  return (
    <footer
      id="footer"
      ref={footerRef}
      data-section-index="11"
      className="relative pt-44 sm:pt-48 pb-8 overflow-hidden bg-gradient-to-b from-transparent via-[#F5F1EA]/45 to-[#F5F1EA]/75"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 border-t border-[#111111]/10 pt-10">
        {/* Top Row: Brand & Nav Links */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-[#111111]/10">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('hero');
            }}
            className="flex items-center gap-2.5 text-[#111111] whitespace-nowrap shrink-0"
          >
            <svg width="32" height="22" viewBox="0 0 42 28" fill="none" aria-hidden="true">
              <path d="M2 26L11 2H17L24 26H18.5L14 10L8.5 26H2Z" fill="#111111" />
              <path d="M20 26L28 2H34L41 26H35.5L31 10L25.5 26H20Z" fill="#F45116" />
            </svg>
            <span className="font-display text-base font-bold tracking-tight">
              The Art of Automotive
            </span>
          </a>

          <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-6">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(link.id);
                }}
                className="text-sm font-medium text-[#5C5852] hover:text-[#111111] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Centered Bold Presentation Credit */}
        <div className="py-7 border-b border-[#111111]/10 flex justify-center">
          <PresentedByBadge variant="footer" />
        </div>

        {/* Middle Copyright + Back to Top Rocket Button */}
        <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs text-[#5C5852]">
            © {new Date().getFullYear()} THE ART OF AUTOMOTIVE (AOA) · Presented by{' '}
            <strong className="font-bold text-[#111111]">ROHIT RAJ</strong>. Crafted for speed &amp; design precision.
          </p>

          <MagneticButton
            type="button"
            onClick={onScrollTopRocket}
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-[#111111]/20 text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5 text-[#F45116]" aria-hidden="true" />
          </MagneticButton>
        </div>

        {/* Giant Clip-Path Wordmark */}
        <div
          ref={giantLogoRef}
          aria-hidden="true"
          className="mt-10 select-none overflow-hidden"
        >
          <div className="font-display font-extrabold text-[22vw] lg:text-[230px] leading-[0.8] tracking-[-0.06em] text-[#111111] text-center">
            AO<span className="text-[#F45116]">A</span>
          </div>
        </div>
      </div>

      {/* Easter Egg Car driving across the bottom once */}
      <div
        ref={easterCarRef}
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-3 left-0 z-40 transition-opacity duration-200 ${
          carTriggered ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transform: 'translateX(-12vw)' }}
      >
        <svg width="76" height="28" viewBox="0 0 76 28" fill="none">
          {/* Orange light trail behind the car */}
          <line x1="-38" y1="16" x2="8" y2="16" stroke="#F45116" strokeWidth="3" strokeLinecap="round" />
          {/* Sleek Side Silhouette */}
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
    </footer>
  );
};
