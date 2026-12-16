import React, { useRef } from 'react';

interface TiltShineCardProps extends React.HTMLAttributes<HTMLDivElement> {
  liteMode?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable card wrapper providing desktop 3D perspective tilt + moving glossy car-paint shine
 * while keeping transform-only compositor performance and honoring liteMode / reduced motion.
 */
export const TiltShineCard: React.FC<TiltShineCardProps> = ({
  liteMode = false,
  children,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const shineRef = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseMove?.(e);
    if (
      liteMode ||
      !cardRef.current ||
      window.innerWidth < 1024 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    cardRef.current.style.transform = `perspective(950px) rotateX(${(-ny * 5.5).toFixed(
      2
    )}deg) rotateY(${(nx * 6.5).toFixed(2)}deg)`;

    if (shineRef.current) {
      shineRef.current.style.opacity = '1';
      shineRef.current.style.transform = `translate3d(${(nx * 65).toFixed(1)}%, ${(
        ny * 65
      ).toFixed(1)}%, 0)`;
    }
  };

  const handleLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseLeave?.(e);
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg)';
    }
    if (shineRef.current) {
      shineRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      data-card="tilt"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden transition-transform duration-200 ease-out will-change-transform ${className}`}
      {...rest}
    >
      <div ref={shineRef} aria-hidden="true" className="aoa-card-shine" />
      {children}
    </div>
  );
};
