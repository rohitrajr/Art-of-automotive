import React from 'react';

interface NightDriveCockpitProps {
  cockpitTiltRef: React.RefObject<HTMLDivElement | null>;
  mirrorWrapRef: React.RefObject<HTMLDivElement | null>;
  mirrorCarRef: React.RefObject<SVGGElement | null>;
  dashStreakRef: React.RefObject<HTMLDivElement | null>;
  rpmNeedleRef: React.RefObject<SVGLineElement | null>;
  rpmTextRef: React.RefObject<SVGTextElement | null>;
  speedNeedleRef: React.RefObject<SVGLineElement | null>;
  speedTextRef: React.RefObject<SVGTextElement | null>;
  steeringWheelRef: React.RefObject<SVGGElement | null>;
  headlightGlowRef: React.RefObject<HTMLDivElement | null>;
  wiperLeftRef: React.RefObject<SVGLineElement | null>;
  wiperRightRef: React.RefObject<SVGLineElement | null>;
  showWipers: boolean;
}

/**
 * Interior Cockpit Framing + Top Rear-View Mirror + Layered SVG Dashboard
 * (RPM Gauge, 300 km/h Speedometer, Racing-Orange 12-o'clock Steering Wheel, and Wipers).
 * Every dynamic needle, wheel, and wiper rotates strictly via compositor transforms.
 */
export const NightDriveCockpit: React.FC<NightDriveCockpitProps> = ({
  cockpitTiltRef,
  mirrorWrapRef,
  mirrorCarRef,
  dashStreakRef,
  rpmNeedleRef,
  rpmTextRef,
  speedNeedleRef,
  speedTextRef,
  steeringWheelRef,
  headlightGlowRef,
  wiperLeftRef,
  wiperRightRef,
  showWipers,
}) => {
  return (
    <div
      ref={cockpitTiltRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 will-change-transform"
    >
      {/* Subtle Headlight Ground Spill onto Windshield Hood */}
      <div
        ref={headlightGlowRef}
        className="absolute inset-x-0 bottom-[22%] h-40 opacity-0 transition-opacity duration-200"
        style={{
          background:
            'radial-gradient(ellipse 56% 85% at 50% 95%, rgba(244,81,22,0.34) 0%, rgba(245,241,234,0.16) 45%, transparent 78%)',
        }}
      />

      {/* Windshield Wipers (Scene 4 City Night, Desktop) */}
      {showWipers && (
        <svg
          viewBox="0 0 1200 500"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-0 w-full h-full opacity-75"
        >
          <line
            ref={wiperLeftRef}
            x1="340"
            y1="435"
            x2="340"
            y2="195"
            stroke="#1A1918"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            ref={wiperRightRef}
            x1="820"
            y1="435"
            x2="820"
            y2="205"
            stroke="#1A1918"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Cockpit A-Pillars & Upper Roofline Frame */}
      <div className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#090908] to-transparent" />
      <div
        className="hidden md:block absolute top-0 bottom-0 left-0 w-10 lg:w-16 bg-gradient-to-r from-[#090908]/90 to-transparent"
        style={{ clipPath: 'polygon(0 0, 100% 0, 35% 100%, 0 100%)' }}
      />
      <div
        className="hidden md:block absolute top-0 bottom-0 right-0 w-10 lg:w-16 bg-gradient-to-l from-[#090908]/90 to-transparent"
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 65% 100%)' }}
      />

      {/* Top Rear-View Mirror (shows pursuing car headlights cleanly in Scene 3 Tunnel) */}
      <div
        ref={mirrorWrapRef}
        className="hidden sm:flex justify-center pt-16 lg:pt-20 opacity-45 transition-opacity duration-300"
      >
        <svg width="210" height="58" viewBox="0 0 210 58" fill="none">
          <rect
            x="8"
            y="6"
            width="194"
            height="46"
            rx="16"
            fill="#0D0D0C"
            stroke="#F5F1EA"
            strokeOpacity="0.28"
            strokeWidth="2.5"
          />
          <rect x="13" y="11" width="184" height="36" rx="12" fill="#151412" />
          {/* Tiny orange tunnel rings inside mirror */}
          <ellipse cx="105" cy="29" rx="68" ry="14" stroke="#F45116" strokeOpacity="0.24" strokeWidth="1.2" />
          <ellipse cx="105" cy="29" rx="44" ry="9" stroke="#F45116" strokeOpacity="0.32" strokeWidth="1.2" />
          {/* Pursuing car with glowing headlights */}
          <g ref={mirrorCarRef} opacity="0.25">
            <path d="M84 36 L90 25 H120 L126 36 Z" fill="#1E1D1B" stroke="#F5F1EA" strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="91" cy="32" r="3" fill="#F5F1EA" />
            <circle cx="91" cy="32" r="5.5" fill="#F45116" fillOpacity="0.55" />
            <circle cx="119" cy="32" r="3" fill="#F5F1EA" />
            <circle cx="119" cy="32" r="5.5" fill="#F45116" fillOpacity="0.55" />
          </g>
        </svg>
      </div>

      {/* Bottom Dashboard + Instrument Cluster + Steering Wheel */}
      <div className="absolute inset-x-0 bottom-0 flex justify-center overflow-hidden">
        <div className="relative w-full max-w-[1120px]">
          {/* Sweeping Tunnel Light Reflection Streak across Dashboard */}
          <div
            ref={dashStreakRef}
            className="absolute top-3 left-0 w-44 h-4 rounded-full opacity-0"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(244,81,22,0.75) 50%, rgba(245,241,234,0.8) 75%, transparent 100%)',
            }}
          />

          <svg
            viewBox="0 0 960 210"
            fill="none"
            className="w-full h-auto block drop-shadow-[0_-18px_40px_rgba(0,0,0,0.85)]"
          >
            {/* Sculpted Carbon Dashboard Cowl */}
            <path
              d="M-40 210 L40 94 C150 52, 320 34, 480 34 C640 34, 810 52, 920 94 L1000 210 Z"
              fill="#111111"
              stroke="#F5F1EA"
              strokeOpacity="0.16"
              strokeWidth="2"
            />
            {/* Racing Orange Ambient Dash Trim Line */}
            <path
              d="M95 104 C215 62, 350 48, 480 48 C610 48, 745 62, 865 104"
              stroke="#F45116"
              strokeOpacity="0.55"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Left Gauge: RPM Dial */}
            <g transform="translate(275, 118)">
              <circle cx="0" cy="0" r="54" fill="#171614" stroke="#F5F1EA" strokeOpacity="0.2" strokeWidth="2" />
              {/* RPM Arc + Redline */}
              <path
                d="M-38 24 A44 44 0 1 1 38 24"
                stroke="#F5F1EA"
                strokeOpacity="0.22"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M24 -36 A44 44 0 0 1 38 24"
                stroke="#F45116"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <text
                x="0"
                y="26"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#F5F1EA"
                fillOpacity="0.6"
                letterSpacing="1.5"
              >
                RPM
              </text>
              <text
                ref={rpmTextRef}
                x="0"
                y="41"
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="#F45116"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                0900
              </text>
              <line
                ref={rpmNeedleRef}
                x1="0"
                y1="0"
                x2="0"
                y2="-38"
                stroke="#F45116"
                strokeWidth="3"
                strokeLinecap="round"
                transform="rotate(-122 0 0)"
              />
              <circle cx="0" cy="0" r="6" fill="#F5F1EA" />
            </g>

            {/* Right Gauge: Speedometer Dial (0 - 300 km/h) */}
            <g transform="translate(685, 118)">
              <circle cx="0" cy="0" r="54" fill="#171614" stroke="#F5F1EA" strokeOpacity="0.2" strokeWidth="2" />
              <path
                d="M-38 24 A44 44 0 1 1 38 24"
                stroke="#F5F1EA"
                strokeOpacity="0.22"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M28 -32 A44 44 0 0 1 38 24"
                stroke="#F45116"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <text
                x="0"
                y="26"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#F5F1EA"
                fillOpacity="0.6"
                letterSpacing="1.5"
              >
                KM/H
              </text>
              <text
                ref={speedTextRef}
                x="0"
                y="41"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="#F5F1EA"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                000
              </text>
              <line
                ref={speedNeedleRef}
                x1="0"
                y1="0"
                x2="0"
                y2="-38"
                stroke="#F45116"
                strokeWidth="3"
                strokeLinecap="round"
                transform="rotate(-125 0 0)"
              />
              <circle cx="0" cy="0" r="6" fill="#F5F1EA" />
            </g>

            {/* Center Racing Steering Wheel */}
            <g transform="translate(480, 178)">
              <g ref={steeringWheelRef}>
                {/* Outer Leather Rim */}
                <circle
                  cx="0"
                  cy="0"
                  r="102"
                  fill="none"
                  stroke="#1E1D1B"
                  strokeWidth="18"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="102"
                  fill="none"
                  stroke="#F5F1EA"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                />
                {/* 12-o'clock Racing Orange Stripe */}
                <rect x="-7" y="-111" width="14" height="18" rx="3" fill="#F45116" />
                {/* 3 Wheel Spokes */}
                <path d="M-94 4 H-24 L-16 24 H-86 Z" fill="#181715" stroke="#F5F1EA" strokeOpacity="0.16" strokeWidth="1.2" />
                <path d="M94 4 H24 L16 24 H86 Z" fill="#181715" stroke="#F5F1EA" strokeOpacity="0.16" strokeWidth="1.2" />
                <path d="M-18 24 H18 L14 96 H-14 Z" fill="#181715" stroke="#F5F1EA" strokeOpacity="0.16" strokeWidth="1.2" />
                {/* Center Hub + AOA Crest */}
                <circle cx="0" cy="0" r="30" fill="#111111" stroke="#F45116" strokeWidth="2.5" />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fill="#F5F1EA"
                  letterSpacing="2"
                >
                  AOA
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
