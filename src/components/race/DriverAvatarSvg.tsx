import React from 'react';
import type { CarId } from './raceData';

/**
 * Shared flat-vector driver avatar SVG used across Engineering Race and Play Zone mini-games.
 */
export const DriverAvatarSvg: React.FC<{
  carId: CarId;
  size?: number;
  className?: string;
}> = ({ carId, size = 44, className = '' }) => {
  if (carId === 'aero') {
    // Kai: Aerodynamic orange helmet visor & sleek hair
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <circle cx="24" cy="24" r="23" fill="#F5F1EA" stroke="#F45116" strokeWidth="2" />
        <rect x="11" y="31" width="26" height="14" rx="7" fill="#F45116" />
        <path d="M18 31 L24 39 L30 31" fill="#111111" />
        <circle cx="24" cy="21" r="9.5" fill="#EAC3A0" stroke="#111111" strokeWidth="1.2" />
        <path d="M14 19 C14 11, 34 11, 34 19 Z" fill="#111111" />
        <path d="M15 19 H33 L31 23 H17 Z" fill="#F45116" />
      </svg>
    );
  }

  if (carId === 'power') {
    // Rex: Tough dark racing suit, backwards cap & bold sunglasses
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <circle cx="24" cy="24" r="23" fill="#111111" stroke="#F45116" strokeWidth="2" />
        <rect x="11" y="31" width="26" height="14" rx="7" fill="#2A2826" />
        <line x1="24" y1="31" x2="24" y2="44" stroke="#F45116" strokeWidth="3" />
        <circle cx="24" cy="21" r="9.5" fill="#D4A681" stroke="#F5F1EA" strokeWidth="1" />
        <path d="M14 18 C14 10, 34 10, 34 18 Z" fill="#F45116" />
        <rect x="8" y="16" width="10" height="3" rx="1.5" fill="#111111" />
        <rect x="16" y="19" width="7" height="4" rx="1" fill="#111111" />
        <rect x="25" y="19" width="7" height="4" rx="1" fill="#111111" />
      </svg>
    );
  }

  // Nova: White/ivory neural telemetry visor & orange arc headset
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#111111" strokeWidth="2" />
      <rect x="11" y="31" width="26" height="14" rx="7" fill="#111111" />
      <rect x="19" y="31" width="10" height="14" fill="#F5F1EA" />
      <circle cx="24" cy="21" r="9.5" fill="#F2D2B6" stroke="#111111" strokeWidth="1.2" />
      <path d="M14 18 C15 10, 33 10, 34 18" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="15.5" y="18" width="17" height="5" rx="2.5" fill="#111111" />
      <line x1="18" y1="20.5" x2="30" y2="20.5" stroke="#F45116" strokeWidth="2" strokeLinecap="round" />
      <circle cx="35" cy="21" r="2.5" fill="#F45116" />
    </svg>
  );
};
