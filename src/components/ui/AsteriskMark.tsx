import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Recurring 8-point orange editorial asterisk mark from the AOA visual system.
 */
export const AsteriskMark: React.FC<{
  size?: number;
  className?: string;
  color?: string;
}> = ({ size = 32, className = '', color = '#F45116' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M16 2V30M2 16H30M6.1 6.1L25.9 25.9M25.9 6.1L6.1 25.9"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Small 4-point editorial sparkle accent.
 */
export const SparkleAccent: React.FC<{
  size?: number;
  className?: string;
  color?: string;
}> = ({ size = 16, className = '', color = '#F45116' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z"
      fill={color}
    />
  </svg>
);

export type EyebrowPartKind = 'wheel' | 'piston' | 'spoiler' | 'headlight';

/**
 * Consistent section eyebrow label with a small decorative car-part icon
 * that rolls or snaps into place beside the label when scrolled into view.
 */
export const SectionEyebrow: React.FC<{
  label: string;
  dark?: boolean;
  partIcon?: EyebrowPartKind;
  className?: string;
}> = ({ label, dark = false, partIcon = 'wheel', className = '' }) => {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const el = iconRef.current;
    const trigger = rowRef.current;
    if (!el || !trigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (partIcon === 'wheel') {
        gsap.fromTo(
          el,
          { x: -18, rotation: -220, opacity: 0 },
          {
            x: 0,
            rotation: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'back.out(1.6)',
            scrollTrigger: { trigger, start: 'top 90%', once: true },
          }
        );
      } else {
        gsap.fromTo(
          el,
          { scale: 0.4, y: 8, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.56,
            ease: 'back.out(2)',
            scrollTrigger: { trigger, start: 'top 90%', once: true },
          }
        );
      }
    }, rowRef);

    return () => ctx.revert();
  }, [partIcon]);

  const strokeColor = dark ? '#F5F1EA' : '#111111';

  const renderPartSvg = () => {
    if (partIcon === 'piston') {
      return (
        <svg ref={iconRef} width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="aoa-extra-anim shrink-0">
          <rect x="5" y="3" width="10" height="7" rx="1.5" stroke={strokeColor} strokeWidth="1.6" />
          <line x1="6" y1="6" x2="14" y2="6" stroke="#F45116" strokeWidth="1.4" />
          <line x1="10" y1="10" x2="10" y2="16" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="10" cy="17" r="1.8" fill="#F45116" />
        </svg>
      );
    }
    if (partIcon === 'spoiler') {
      return (
        <svg ref={iconRef} width="18" height="16" viewBox="0 0 22 18" fill="none" aria-hidden="true" className="aoa-extra-anim shrink-0">
          <path d="M2 7 L19 4 L20 7.5 L3 9 Z" fill="#F45116" />
          <line x1="6" y1="8.5" x2="5" y2="15" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="15" y1="7.5" x2="14" y2="15" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    if (partIcon === 'headlight') {
      return (
        <svg ref={iconRef} width="18" height="16" viewBox="0 0 22 18" fill="none" aria-hidden="true" className="aoa-extra-anim shrink-0">
          <path d="M9 4 C5 4 3 7 3 9 C3 11 5 14 9 14 Z" fill={strokeColor} />
          <line x1="11" y1="6" x2="19" y2="4.5" stroke="#F45116" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="11" y1="9" x2="20" y2="9" stroke="#F45116" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="11" y1="12" x2="19" y2="13.5" stroke="#F45116" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg ref={iconRef} width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="aoa-extra-anim shrink-0">
        <circle cx="10" cy="10" r="7.5" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx="10" cy="10" r="3.5" stroke="#F45116" strokeWidth="1.5" />
        <line x1="10" y1="2.5" x2="10" y2="17.5" stroke={strokeColor} strokeWidth="1.2" />
        <line x1="2.5" y1="10" x2="17.5" y2="10" stroke={strokeColor} strokeWidth="1.2" />
      </svg>
    );
  };

  return (
    <div ref={rowRef} className={`flex items-center gap-2.5 ${className}`}>
      {renderPartSvg()}
      <span className="inline-block w-6 h-[2px] bg-[#F45116] shrink-0" aria-hidden="true" />
      <span
        className={`font-display text-[11px] font-bold tracking-[0.18em] uppercase ${
          dark ? 'text-[#F5F1EA]/75' : 'text-[#5C5852]'
        }`}
      >
        {label}
      </span>
    </div>
  );
};
