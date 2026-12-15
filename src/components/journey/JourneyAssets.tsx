import React from 'react';
import type { RoadPropItem } from './roadGeometry';

/**
 * Layered flat-vector Sports Car SVG (faces +X so GSAP MotionPath autoRotate aligns forward).
 * Separate refs exposed for body, rotating wheels, hinged door, headlights, taillights, and exhaust puffs.
 */
export interface JourneyCarRefs {
  carGroupRef: React.RefObject<SVGGElement | null>;
  bodyRef: React.RefObject<SVGGElement | null>;
  doorRef: React.RefObject<SVGGElement | null>;
  headlightsRef: React.RefObject<SVGGElement | null>;
  taillightsRef: React.RefObject<SVGGElement | null>;
  exhaustGroupRef: React.RefObject<SVGGElement | null>;
  wheelsRef: React.MutableRefObject<(SVGGElement | null)[]>;
  speedLinesRef: React.RefObject<SVGGElement | null>;
}

export const JourneyCarSvg: React.FC<{ refs: JourneyCarRefs }> = ({ refs }) => {
  const wheelPositions: [number, number][] = [
    [-20, -17],
    [20, -17],
    [-20, 17],
    [20, 17],
  ];

  return (
    <g ref={refs.carGroupRef} id="journey-car">
      {/* Velocity-reactive speed lines trailing the rear */}
      <g ref={refs.speedLinesRef} opacity="0">
        <line x1="-42" y1="-12" x2="-78" y2="-12" stroke="#F45116" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="-46" y1="0" x2="-92" y2="0" stroke="#F45116" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="-42" y1="12" x2="-74" y2="12" stroke="#111111" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Exhaust Puffs behind tailpipes */}
      <g ref={refs.exhaustGroupRef} opacity="0">
        <circle cx="-42" cy="-7" r="6" fill="#D6CFC4" />
        <circle cx="-48" cy="7" r="7.5" fill="#C7BEB0" />
        <circle cx="-55" cy="-2" r="5" fill="#E6DFD3" />
      </g>

      {/* Headlight Glow Cones */}
      <g ref={refs.headlightsRef} opacity="0">
        <polygon points="34,-12 108,-32 108,-2 34,-6" fill="rgba(255, 224, 150, 0.42)" />
        <polygon points="34,6 108,2 108,32 34,12" fill="rgba(255, 224, 150, 0.42)" />
        <circle cx="34" cy="-9" r="3" fill="#FFF7D6" />
        <circle cx="34" cy="9" r="3" fill="#FFF7D6" />
      </g>

      <g ref={refs.bodyRef}>
        {/* Ground Shadow */}
        <rect x="-36" y="-17" width="72" height="36" rx="14" fill="rgba(17,17,17,0.22)" transform="translate(-2, 4)" />

        {/* 4 Independent Rotating Wheels */}
        {wheelPositions.map(([wx, wy], idx) => (
          <g
            key={idx}
            transform={`translate(${wx}, ${wy})`}
          >
            <g
              ref={(el) => {
                refs.wheelsRef.current[idx] = el;
              }}
            >
              <rect x="-8" y="-4" width="16" height="8" rx="2.5" fill="#111111" />
              <line x1="-4" y1="-3" x2="-4" y2="3" stroke="#F45116" strokeWidth="1.5" />
              <line x1="4" y1="-3" x2="4" y2="3" stroke="#F5F1EA" strokeWidth="1.5" />
            </g>
          </g>
        ))}

        {/* Main Orange & Black Coupe Body Shell */}
        <path
          d="M-36 -12 C-36 -16, -12 -18, 12 -16 C28 -14, 37 -8, 37 0 C37 8, 28 14, 12 16 C-12 18, -36 16, -36 12 Z"
          fill="#F45116"
          stroke="#111111"
          strokeWidth="1.8"
        />

        {/* Black Hood Vent & Center Racing Stripe */}
        <path d="M10 -8 L31 -5 L31 5 L10 8 Z" fill="#111111" />
        <line x1="-33" y1="0" x2="34" y2="0" stroke="#111111" strokeWidth="3" />

        {/* Dark Glass Canopy */}
        <path
          d="M-18 -10 C-8 -12, 8 -10, 14 -6 L14 6 C8 10, -8 12, -18 10 Z"
          fill="#1B1A18"
          stroke="#F5F1EA"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Hinged Left Side Door (rotates open around front pillar hinge [8, -16]) */}
        <g ref={refs.doorRef} style={{ transformOrigin: '8px -15px' }}>
          <rect x="-12" y="-17.5" width="22" height="4" rx="2" fill="#111111" stroke="#F5F1EA" strokeWidth="0.9" />
          <circle cx="-8" cy="-15.5" r="1.4" fill="#F45116" />
        </g>

        {/* Twin Exhaust Pipes */}
        <rect x="-39" y="-9" width="4" height="4" rx="1" fill="#5C5852" />
        <rect x="-39" y="5" width="4" height="4" rx="1" fill="#5C5852" />

        {/* Taillights */}
        <g ref={refs.taillightsRef}>
          <rect x="-36" y="-12" width="3" height="7" rx="1" fill="#FF3B1D" />
          <rect x="-36" y="5" width="3" height="7" rx="1" fill="#FF3B1D" />
        </g>
      </g>
    </g>
  );
};

/**
 * Layered flat-vector Driver Character SVG (cap, sunglasses, separate arms, legs, torso, head,
 * plus AOA Fuel glass juice bottle with straw, condensation, shrinking liquid, bubbles, cool mist & "Ahh").
 */
export interface JourneyDriverRefs {
  driverGroupRef: React.RefObject<SVGGElement | null>;
  headRef: React.RefObject<SVGGElement | null>;
  torsoRef: React.RefObject<SVGGElement | null>;
  leftArmRef: React.RefObject<SVGGElement | null>;
  rightArmRef: React.RefObject<SVGGElement | null>;
  leftLegRef: React.RefObject<SVGGElement | null>;
  rightLegRef: React.RefObject<SVGGElement | null>;
  bottleGroupRef: React.RefObject<SVGGElement | null>;
  liquidLevelRef: React.RefObject<SVGRectElement | null>;
  bubblesGroupRef: React.RefObject<SVGGElement | null>;
  mistGroupRef: React.RefObject<SVGGElement | null>;
  ahhBubbleRef: React.RefObject<SVGGElement | null>;
}

export const JourneyDriverSvg: React.FC<{ refs: JourneyDriverRefs }> = ({ refs }) => {
  return (
    <g ref={refs.driverGroupRef} id="journey-driver" opacity="0">
      {/* Ground shadow */}
      <ellipse cx="0" cy="24" rx="13" ry="4" fill="rgba(17,17,17,0.2)" />

      {/* Left & Right Legs (stride animation) */}
      <g ref={refs.leftLegRef} style={{ transformOrigin: '-3px 8px' }}>
        <rect x="-6.5" y="6" width="6" height="16" rx="3" fill="#111111" />
        <rect x="-7.5" y="19" width="8" height="4" rx="2" fill="#F45116" />
      </g>
      <g ref={refs.rightLegRef} style={{ transformOrigin: '3px 8px' }}>
        <rect x="0.5" y="6" width="6" height="16" rx="3" fill="#2A2826" />
        <rect x="0" y="19" width="8" height="4" rx="2" fill="#F5F1EA" stroke="#111111" strokeWidth="0.9" />
      </g>

      {/* Left Arm (behind/free arm) */}
      <g ref={refs.leftArmRef} style={{ transformOrigin: '-7px -8px' }}>
        <rect x="-12" y="-9" width="5.5" height="15" rx="2.7" fill="#111111" />
        <circle cx="-9.5" cy="6" r="2.6" fill="#E6C3A1" />
      </g>

      {/* Torso (Racing Jacket + Ivory Strip) */}
      <g ref={refs.torsoRef}>
        <rect x="-8" y="-12" width="16" height="20" rx="5" fill="#111111" />
        <line x1="0" y1="-12" x2="0" y2="8" stroke="#F45116" strokeWidth="2.4" />
      </g>

      {/* Head (Cap + Sunglasses) */}
      <g ref={refs.headRef}>
        <circle cx="0" cy="-19" r="7.5" fill="#E6C3A1" stroke="#111111" strokeWidth="1" />
        {/* Racing Cap */}
        <path d="M-8 -21 C-8 -27, 8 -27, 8 -21 Z" fill="#F45116" />
        <rect x="2" y="-22" width="9" height="2.4" rx="1.2" fill="#111111" />
        {/* Sunglasses */}
        <rect x="-5" y="-19.5" width="4.5" height="3" rx="0.8" fill="#111111" />
        <rect x="1" y="-19.5" width="4.5" height="3" rx="0.8" fill="#111111" />
        <line x1="-0.5" y1="-18" x2="1" y2="-18" stroke="#111111" strokeWidth="1" />
      </g>

      {/* Right Arm + Aesthetic "AOA Fuel" Glass Juice Bottle */}
      <g ref={refs.rightArmRef} style={{ transformOrigin: '7px -8px' }}>
        <rect x="6.5" y="-9" width="5.5" height="15" rx="2.7" fill="#1E1D1B" />
        <circle cx="9.2" cy="6" r="2.6" fill="#E6C3A1" />

        {/* AOA Fuel Glass Bottle (hidden until Scene 3 pickup) */}
        <g ref={refs.bottleGroupRef} transform="translate(13, -10)" opacity="0">
          {/* Bent Ivory-Orange Straw */}
          <path d="M4 -12 L4 -20 L10 -23" fill="none" stroke="#F45116" strokeWidth="2" strokeLinecap="round" />

          {/* Glass Body */}
          <rect
            x="-2"
            y="-12"
            width="13"
            height="24"
            rx="4"
            fill="rgba(255,255,255,0.48)"
            stroke="#111111"
            strokeWidth="1.2"
          />

          {/* Mango / Orange Juice Liquid (shrinks from top downward using scaleY anchored at bottom) */}
          <defs>
            <clipPath id="aoa-bottle-clip">
              <rect x="-1" y="-10" width="11" height="21" rx="3" />
            </clipPath>
          </defs>
          <g clipPath="url(#aoa-bottle-clip)">
            <rect
              ref={refs.liquidLevelRef}
              x="-1"
              y="-9"
              width="11"
              height="20"
              fill="#FF7A21"
              style={{ transformOrigin: '4.5px 11px' }}
            />
          </g>

          {/* Label Reading "AOA Fuel" */}
          <rect x="-2" y="-2" width="13" height="7.5" fill="#F5F1EA" stroke="#111111" strokeWidth="0.6" />
          <text x="4.5" y="3.2" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#111111">
            AOA Fuel
          </text>

          {/* Condensation Droplets */}
          <circle cx="0.5" cy="-7" r="0.8" fill="#FFFFFF" />
          <circle cx="9.2" cy="-5" r="0.9" fill="#FFFFFF" />
          <circle cx="8.8" cy="8" r="0.8" fill="#FFFFFF" />

          {/* Rising Juice Bubbles */}
          <g ref={refs.bubblesGroupRef} opacity="0">
            <circle cx="2.5" cy="4" r="1.2" fill="#FFF3E0" />
            <circle cx="6.2" cy="-1" r="1" fill="#FFF3E0" />
            <circle cx="4" cy="-6" r="1.1" fill="#FFFFFF" />
          </g>

          {/* Cool Mist Shimmer */}
          <g ref={refs.mistGroupRef} opacity="0">
            <path d="M-4 -15 Q-6 -19 -3 -22" stroke="#93C5FD" strokeWidth="1" fill="none" strokeLinecap="round" />
            <path d="M13 -14 Q15 -18 12 -22" stroke="#FFFFFF" strokeWidth="1" fill="none" strokeLinecap="round" />
          </g>
        </g>
      </g>

      {/* "Ahh" Speech Bubble */}
      <g ref={refs.ahhBubbleRef} transform="translate(18, -42)" opacity="0">
        <rect x="-18" y="-12" width="38" height="20" rx="10" fill="#FFFFFF" stroke="#111111" strokeWidth="1.4" />
        <polygon points="-6,7 -10,14 0,8" fill="#FFFFFF" stroke="#111111" strokeWidth="1.2" />
        <text x="1" y="1.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#F45116">
          Ahh!
        </text>
      </g>
    </g>
  );
};

export const RoadSceneryProp: React.FC<{ item: RoadPropItem }> = ({ item }) => {
  if (item.type === 'tree') {
    return (
      <g transform={`translate(${item.x}, ${item.y}) scale(${item.scale})`}>
        <ellipse cx="0" cy="18" rx="14" ry="5" fill="rgba(17,17,17,0.12)" />
        <rect x="-3" y="4" width="6" height="15" rx="2" fill="#4A3B31" />
        <polygon points="0,-24 -16,6 16,6" fill="#2F4F3E" />
        <polygon points="0,-34 -12,-10 12,-10" fill="#3B634E" />
      </g>
    );
  }

  if (item.type === 'rock') {
    return (
      <g transform={`translate(${item.x}, ${item.y}) scale(${item.scale})`}>
        <ellipse cx="2" cy="8" rx="16" ry="5" fill="rgba(17,17,17,0.12)" />
        <path d="M-15 8 L-9 -7 L4 -10 L15 2 L12 9 Z" fill="#C4B9A9" stroke="#111111" strokeOpacity="0.2" strokeWidth="1" />
      </g>
    );
  }

  if (item.type === 'sign-speed') {
    return (
      <g transform={`translate(${item.x}, ${item.y}) scale(${item.scale})`}>
        <rect x="-1.5" y="0" width="3" height="22" fill="#111111" />
        <circle cx="0" cy="-6" r="12" fill="#F5F1EA" stroke="#F45116" strokeWidth="3" />
        <text x="0" y="-3" textAnchor="middle" fontSize="8" fontWeight="800" fill="#111111">
          300
        </text>
      </g>
    );
  }

  return (
    <g transform={`translate(${item.x}, ${item.y}) scale(${item.scale})`}>
      <rect x="-1.5" y="0" width="3" height="22" fill="#111111" />
      <polygon points="0,-19 13,-6 0,7 -13,-6" fill="#F45116" stroke="#111111" strokeWidth="1.4" />
      <path d="M-4 -3 C-4 -9, 4 -9, 4 -3" stroke="#FFFFFF" strokeWidth="1.8" fill="none" />
    </g>
  );
};
