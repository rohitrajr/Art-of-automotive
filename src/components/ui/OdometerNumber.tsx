import React, { useEffect, useRef, useState } from 'react';

interface OdometerNumberProps {
  value: string; // e.g. "120+", "35", "100%", "1,240 HP"
  triggerOnView?: boolean;
  liteMode?: boolean;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Rolling-digit odometer readout using transform-only vertical column strips.
 * Respects prefers-reduced-motion and liteMode by displaying digits immediately.
 */
export const OdometerNumber: React.FC<OdometerNumberProps> = ({
  value,
  triggerOnView = true,
  liteMode = false,
  className = '',
}) => {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const [activated, setActivated] = useState(!triggerOnView);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (!triggerOnView || liteMode || reduced) {
      setActivated(true);
      return;
    }
    const el = rootRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActivated(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [triggerOnView, liteMode, reduced]);

  const chars = value.split('');

  return (
    <span
      ref={rootRef}
      aria-label={value}
      className={`inline-flex items-baseline tabular-nums leading-none ${className}`}
    >
      {chars.map((ch, idx) => {
        const isDigit = ch >= '0' && ch <= '9';
        if (!isDigit) {
          return (
            <span key={`sep-${idx}`} aria-hidden="true" className="inline-block">
              {ch}
            </span>
          );
        }

        const num = Number(ch);
        if (liteMode || reduced) {
          return (
            <span key={`d-${idx}`} aria-hidden="true" className="inline-block">
              {ch}
            </span>
          );
        }

        const targetShift = activated ? -(num * 10) : 0;
        const delayMs = idx * 55;

        return (
          <span
            key={`col-${idx}`}
            aria-hidden="true"
            className="inline-block overflow-hidden h-[1.06em] align-baseline"
          >
            <span
              className="flex flex-col transition-transform duration-[950ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
              style={{
                transform: `translate3d(0, ${targetShift}%, 0)`,
                transitionDelay: `${delayMs}ms`,
              }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="block h-[1.06em] leading-[1.06em]">
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
};
