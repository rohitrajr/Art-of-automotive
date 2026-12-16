import React from 'react';
import type { CarId } from '../race/raceData';

export interface AssemblyCarPartRefs {
  root?: SVGGElement | null;
  chassis?: SVGGElement | null;
  engine?: SVGGElement | null;
  bodyPanels?: SVGGElement | null;
  doors?: SVGGElement | null;
  hood?: SVGGElement | null;
  roof?: SVGGElement | null;
  spoiler?: SVGGElement | null;
  wheels?: SVGGElement | null;
  headlights?: SVGGElement | null;
  taillights?: SVGGElement | null;
  mirrors?: SVGGElement | null;
  blueprintOutline?: SVGPathElement | null;
  scanLine?: SVGRectElement | null;
  spark?: SVGCircleElement | null;
  shockwave?: SVGCircleElement | null;
  labelsGroup?: SVGGElement | null;
}

interface AssemblyCarSvgProps {
  carId: CarId;
  className?: string;
  showLabels?: boolean;
  onAssignRef?: (part: keyof AssemblyCarPartRefs, el: SVGElement | null) => void;
}

const CAR_THEMES: Record<
  CarId,
  {
    body: string;
    panelAccent: string;
    chassis: string;
    glass: string;
    stripe: string;
    rim: string;
    badge: string;
  }
> = {
  aero: {
    body: '#F45116',
    panelAccent: '#111111',
    chassis: '#262422',
    glass: '#141414',
    stripe: '#F5F1EA',
    rim: '#F45116',
    badge: '01 · AERO',
  },
  power: {
    body: '#111111',
    panelAccent: '#F45116',
    chassis: '#2B2825',
    glass: '#222120',
    stripe: '#F45116',
    rim: '#F45116',
    badge: '02 · POWER',
  },
  ai: {
    body: '#F5F1EA',
    panelAccent: '#F45116',
    chassis: '#1B1A18',
    glass: '#111111',
    stripe: '#F45116',
    rim: '#111111',
    badge: '03 · AI',
  },
};

/**
 * Layered flat-vector sports car SVG (< 22 core primitives) with separate named part groups
 * for exploded assembly, staggered snap-back, scan sweeps, and blueprint drawing.
 */
export const AssemblyCarSvg: React.FC<AssemblyCarSvgProps> = ({
  carId,
  className = '',
  showLabels = false,
  onAssignRef,
}) => {
  const t = CAR_THEMES[carId];
  const bind = (part: keyof AssemblyCarPartRefs) => (el: SVGElement | null) => {
    onAssignRef?.(part, el);
  };

  return (
    <svg
      viewBox="0 0 360 170"
      fill="none"
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      {/* Shockwave ring on merge finish */}
      <circle
        ref={bind('shockwave')}
        cx="180"
        cy="98"
        r="58"
        stroke="#F45116"
        strokeWidth="3"
        opacity="0"
      />

      {/* Car Root Group */}
      <g ref={bind('root')}>
        {/* 1. Blueprint Outline (Stage 1) */}
        <path
          ref={bind('blueprintOutline')}
          d="M36 112 L52 84 L112 76 L152 54 L232 54 L274 78 L324 88 L328 112 L292 118 L64 118 Z"
          stroke="#F45116"
          strokeWidth="1.75"
          strokeLinejoin="round"
          fill="none"
        />

        {/* 2. Chassis Underbody */}
        <g ref={bind('chassis')} data-part="chassis">
          <rect x="46" y="106" width="270" height="14" rx="5" fill={t.chassis} />
          <path d="M56 120 H304 L292 125 H68 Z" fill="#111111" opacity="0.7" />
        </g>

        {/* 3. Engine Block */}
        <g ref={bind('engine')} data-part="engine">
          <rect x="206" y="79" width="44" height="22" rx="4" fill="#3A3835" stroke="#F45116" strokeWidth="1.5" />
          <line x1="214" y1="84" x2="242" y2="84" stroke="#F5F1EA" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="214" y1="92" x2="242" y2="92" stroke="#F45116" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* 4. Sculpted Body Panels */}
        <g ref={bind('bodyPanels')} data-part="bodyPanels">
          <path
            d="M40 109 L52 84 L120 77 L244 77 L320 88 L326 109 Z"
            fill={t.body}
            stroke="#111111"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <line x1="60" y1="95" x2="312" y2="95" stroke={t.stripe} strokeWidth="2.2" />
        </g>

        {/* 5. Roof & Glass Greenhouse */}
        <g ref={bind('roof')} data-part="roof">
          <path
            d="M118 78 L154 53 L230 53 L268 78 Z"
            fill={t.glass}
            stroke={t.panelAccent}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>

        {/* 6. Hood */}
        <g ref={bind('hood')} data-part="hood" style={{ transformOrigin: '116px 79px' }}>
          <path d="M54 84 L118 77 L118 88 L49 91 Z" fill={t.body} stroke="#111111" strokeWidth="1.4" />
        </g>

        {/* 7. Door */}
        <g ref={bind('doors')} data-part="doors" style={{ transformOrigin: '146px 88px' }}>
          <rect
            x="146"
            y="81"
            width="62"
            height="24"
            rx="4"
            fill={t.body}
            stroke={t.panelAccent}
            strokeWidth="1.6"
          />
          <line x1="160" y1="91" x2="176" y2="91" stroke={t.stripe} strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* 8. Rear Aero Spoiler */}
        <g ref={bind('spoiler')} data-part="spoiler">
          <line x1="305" y1="84" x2="314" y2="66" stroke="#111111" strokeWidth="3" />
          <path d="M294 64 L334 59 L336 67 L296 69 Z" fill={t.panelAccent} stroke="#111111" strokeWidth="1.2" />
        </g>

        {/* 9. Mirrors */}
        <g ref={bind('mirrors')} data-part="mirrors">
          <rect x="132" y="73" width="12" height="6" rx="2.5" fill={t.panelAccent} />
        </g>

        {/* 10. Headlights */}
        <g ref={bind('headlights')} data-part="headlights">
          <polygon points="40,92 56,87 54,95 40,98" fill="#FFF7ED" stroke="#F45116" strokeWidth="1.2" />
        </g>

        {/* 11. Taillights */}
        <g ref={bind('taillights')} data-part="taillights">
          <rect x="317" y="90" width="10" height="6" rx="2" fill="#F45116" />
        </g>

        {/* 12. Front & Rear Wheels */}
        <g ref={bind('wheels')} data-part="wheels">
          {[94, 266].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="114" r="20" fill="#111111" stroke="#F5F1EA" strokeWidth="1.5" />
              <circle cx={cx} cy="114" r="11" fill="#2A2826" stroke={t.rim} strokeWidth="2" />
              <circle cx={cx} cy="114" r="3.5" fill="#F45116" />
            </g>
          ))}
        </g>

        {/* Thin Orange Scan Line Sweep */}
        <rect
          ref={bind('scanLine')}
          x="32"
          y="46"
          width="4"
          height="92"
          rx="2"
          fill="#F45116"
          opacity="0"
        />

        {/* Snap Flash Spark */}
        <circle ref={bind('spark')} cx="180" cy="92" r="10" fill="#F45116" opacity="0" />
      </g>

      {/* Exploded-View Pointer Labels (Stage 3) */}
      {showLabels && (
        <g ref={bind('labelsGroup')} opacity="0" className="font-mono-tabular">
          {/* Chassis */}
          <line x1="162" y1="126" x2="148" y2="152" stroke="#111111" strokeWidth="1" strokeDasharray="3 2" />
          <text x="116" y="162" fontSize="9.5" fontWeight="700" fill="#111111">
            CHASSIS
          </text>

          {/* Engine */}
          <line x1="226" y1="74" x2="246" y2="30" stroke="#F45116" strokeWidth="1" strokeDasharray="3 2" />
          <text x="236" y="24" fontSize="9.5" fontWeight="700" fill="#F45116">
            ENGINE
          </text>

          {/* Aero Kit */}
          <line x1="316" y1="58" x2="328" y2="28" stroke="#111111" strokeWidth="1" strokeDasharray="3 2" />
          <text x="302" y="22" fontSize="9.5" fontWeight="700" fill="#111111">
            AERO KIT
          </text>

          {/* Wheels */}
          <line x1="88" y1="128" x2="66" y2="152" stroke="#F45116" strokeWidth="1" strokeDasharray="3 2" />
          <text x="24" y="162" fontSize="9.5" fontWeight="700" fill="#F45116">
            WHEELS
          </text>
        </g>
      )}
    </svg>
  );
};
