import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface FloatingPartsBgProps {
  liteMode?: boolean;
  variant?: 'services' | 'process';
}

interface PartSpec {
  id: string;
  kind: 'gear' | 'piston' | 'bolt' | 'nut';
  left: string;
  top: string;
  size: number;
  depth: number;
  rot: number;
}

const SERVICES_PARTS: PartSpec[] = [
  { id: 'sp-1', kind: 'gear', left: '6%', top: '14%', size: 42, depth: 36, rot: 20 },
  { id: 'sp-2', kind: 'bolt', left: '91%', top: '18%', size: 32, depth: -42, rot: -25 },
  { id: 'sp-3', kind: 'piston', left: '12%', top: '62%', size: 40, depth: 50, rot: 12 },
  { id: 'sp-4', kind: 'nut', left: '87%', top: '76%', size: 34, depth: -34, rot: 38 },
];

const PROCESS_PARTS: PartSpec[] = [
  { id: 'pp-1', kind: 'nut', left: '8%', top: '18%', size: 34, depth: 32, rot: 15 },
  { id: 'pp-2', kind: 'gear', left: '90%', top: '14%', size: 44, depth: -46, rot: -18 },
  { id: 'pp-3', kind: 'bolt', left: '14%', top: '82%', size: 34, depth: 40, rot: 28 },
  { id: 'pp-4', kind: 'piston', left: '89%', top: '78%', size: 38, depth: -32, rot: -14 },
];

/**
 * Subtle desktop-only parallax floating mechanical parts (gears, pistons, bolts, nuts)
 * reacting to scroll depth and gentle mouse movement.
 */
export const FloatingPartsBg: React.FC<FloatingPartsBgProps> = ({
  liteMode = false,
  variant = 'services',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [disabled, setDisabled] = useState(true);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 1024;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setDisabled(mobile || reduced || liteMode);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, [liteMode]);

  useEffect(() => {
    if (disabled || !containerRef.current) return;
    const specs = variant === 'services' ? SERVICES_PARTS : PROCESS_PARTS;

    const ctx = gsap.context(() => {
      itemRefs.current.forEach((el, idx) => {
        if (!el) return;
        const spec = specs[idx];
        gsap.fromTo(
          el,
          { y: -spec.depth * 0.5, rotation: spec.rot - 14 },
          {
            y: spec.depth,
            rotation: spec.rot + 24,
            ease: 'none',
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      });
    }, containerRef);

    const handleMouse = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      itemRefs.current.forEach((el, idx) => {
        if (!el) return;
        const factor = (idx % 2 === 0 ? 1 : -1) * 14;
        el.style.marginLeft = `${(nx * factor).toFixed(1)}px`;
        el.style.marginTop = `${(ny * factor * 0.6).toFixed(1)}px`;
      });
    };

    window.addEventListener('mousemove', handleMouse, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouse);
      ctx.revert();
    };
  }, [disabled, variant]);

  if (disabled) return null;

  const parts = variant === 'services' ? SERVICES_PARTS : PROCESS_PARTS;

  const renderShape = (kind: PartSpec['kind'], size: number) => {
    if (kind === 'gear') {
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="20" r="10" stroke="#111111" strokeWidth="2.2" />
          <circle cx="20" cy="20" r="4" stroke="#F45116" strokeWidth="2" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <rect
              key={deg}
              x="18"
              y="4"
              width="4"
              height="6"
              rx="1"
              fill="#111111"
              transform={`rotate(${deg} 20 20)`}
            />
          ))}
        </svg>
      );
    }
    if (kind === 'piston') {
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <rect x="11" y="6" width="18" height="14" rx="3" stroke="#111111" strokeWidth="2" />
          <line x1="12" y1="11" x2="28" y2="11" stroke="#F45116" strokeWidth="1.6" />
          <line x1="20" y1="20" x2="20" y2="33" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="20" cy="34" r="3" stroke="#F45116" strokeWidth="1.8" />
        </svg>
      );
    }
    if (kind === 'bolt') {
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <polygon points="10,7 26,7 28,13 8,13" stroke="#111111" strokeWidth="2" fill="none" />
          <rect x="14" y="13" width="8" height="17" rx="2" stroke="#111111" strokeWidth="2" />
          <line x1="14" y1="19" x2="22" y2="19" stroke="#F45116" strokeWidth="1.6" />
          <line x1="14" y1="24" x2="22" y2="24" stroke="#F45116" strokeWidth="1.6" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <polygon
          points="18,4 30,11 30,25 18,32 6,25 6,11"
          stroke="#111111"
          strokeWidth="2"
          fill="none"
        />
        <circle cx="18" cy="18" r="5" stroke="#F45116" strokeWidth="2" />
      </svg>
    );
  };

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="aoa-extra-anim pointer-events-none absolute inset-0 overflow-hidden z-[1]"
    >
      {parts.map((part, idx) => (
        <div
          key={part.id}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          style={{ left: part.left, top: part.top }}
          className="absolute opacity-[0.14] will-change-transform"
        >
          {renderShape(part.kind, part.size)}
        </div>
      ))}
    </div>
  );
};
