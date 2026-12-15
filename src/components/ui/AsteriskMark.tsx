import React from 'react';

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

/**
 * Consistent section eyebrow label: short orange rule + uppercase micro label.
 */
export const SectionEyebrow: React.FC<{
  label: string;
  dark?: boolean;
  className?: string;
}> = ({ label, dark = false, className = '' }) => (
  <div className={`flex items-center gap-3 ${className}`}>
    <span className="inline-block w-7 h-[2px] bg-[#F45116] shrink-0" aria-hidden="true" />
    <span
      className={`font-display text-[11px] font-bold tracking-[0.18em] uppercase ${
        dark ? 'text-[#F5F1EA]/75' : 'text-[#5C5852]'
      }`}
    >
      {label}
    </span>
  </div>
);
