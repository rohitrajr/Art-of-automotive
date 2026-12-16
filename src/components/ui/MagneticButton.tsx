import React, { useRef } from 'react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  liquid?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Button with subtle desktop magnetic cursor attraction and optional liquid-fill hover wave
 * featuring a mini spinning wheel icon inside primary orange CTAs.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  strength = 0.28,
  liquid = false,
  children,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...props
}) => {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    if (
      !btnRef.current ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = btnRef.current.getBoundingClientRect();
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * strength;
    btnRef.current.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    if (btnRef.current) {
      btnRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  return (
    <button
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${
        liquid ? 'aoa-liquid-btn' : ''
      } transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      data-cursor="interactive"
      {...props}
    >
      {liquid && <span aria-hidden="true" className="aoa-liquid-wave" />}
      <span className="relative z-10 inline-flex items-center gap-2.5">
        {liquid && (
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="aoa-extra-anim aoa-liquid-wheel opacity-85 shrink-0"
          >
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="10" cy="10" r="2.2" fill="currentColor" />
            <line x1="10" y1="3" x2="10" y2="17" stroke="currentColor" strokeWidth="1.3" />
            <line x1="3" y1="10" x2="17" y2="10" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        )}
        {children}
      </span>
    </button>
  );
};
