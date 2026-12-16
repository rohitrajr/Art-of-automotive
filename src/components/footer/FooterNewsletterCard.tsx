import React, { useRef, useState } from 'react';
import { CheckCircle2, Fuel, RotateCcw, Send } from 'lucide-react';
import gsap from 'gsap';

interface FooterNewsletterCardProps {
  liteMode: boolean;
  reducedMotion: boolean;
}

const SPARKS = [
  { x: -38, y: -32, color: '#F45116' },
  { x: 36, y: -34, color: '#22C55E' },
  { x: -46, y: 6, color: '#F5F1EA' },
  { x: 48, y: 8, color: '#F45116' },
  { x: -24, y: -44, color: '#22C55E' },
  { x: 22, y: -44, color: '#F5F1EA' },
  { x: -30, y: 26, color: '#F45116' },
  { x: 32, y: 24, color: '#22C55E' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function computeFuelLevel(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0.08;
  let score = 0.16;
  if (trimmed.length >= 3) score += 0.14;
  if (trimmed.includes('@')) score += 0.28;
  const parts = trimmed.split('@');
  if (parts[1] && parts[1].includes('.')) score += 0.22;
  if (EMAIL_RE.test(trimmed)) score = 1;
  return Math.min(1, score);
}

/**
 * REFUEL NEWSLETTER ("Refuel your inbox"):
 * - Animated fuel-pump nozzle plugs in when input focuses
 * - Live fuel gauge bar fills as the user types a valid email
 * - Client-side validation + local tank-full success animation + confetti sparks
 */
export const FooterNewsletterCard: React.FC<FooterNewsletterCardProps> = ({
  liteMode,
  reducedMotion,
}) => {
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const sparkRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const badgeRef = useRef<HTMLDivElement | null>(null);

  const fuelLevel = submitted ? 1 : computeFuelLevel(email);
  const isValid = EMAIL_RE.test(email.trim());

  const playSuccessBurst = () => {
    if (reducedMotion || liteMode) return;
    if (badgeRef.current) {
      gsap.fromTo(
        badgeRef.current,
        { scale: 0.85, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.9)' }
      );
    }
    sparkRefs.current.forEach((el, idx) => {
      if (!el) return;
      const target = SPARKS[idx];
      gsap.fromTo(
        el,
        { x: 0, y: 0, scale: 0.4, opacity: 1 },
        {
          x: target.x,
          y: target.y,
          scale: 1.15,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
        }
      );
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!EMAIL_RE.test(cleaned)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setErrorMsg('');
    // TODO: Connect email newsletter provider (e.g., Formspree or EmailJS) here.
    setSubmitted(true);
    window.requestAnimationFrame(playSuccessBurst);
  };

  const handleReset = () => {
    setSubmitted(false);
    setEmail('');
    setErrorMsg('');
  };

  return (
    <div className="relative rounded-[24px] bg-[#161513] border border-white/12 p-5 sm:p-6 overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#F45116] block">
            Pit Lane Dispatch
          </span>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#F5F1EA]">
            Refuel your inbox
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#F5F1EA]/70">
            Track builds, wind-tunnel notes, and chassis releases.
          </p>
        </div>

        {/* Fuel-Pump Nozzle Icon that plugs in when email input is focused or submitted */}
        <div
          aria-hidden="true"
          className={`shrink-0 w-11 h-11 rounded-2xl border flex items-center justify-center transition-all duration-300 ${
            focused || submitted
              ? 'bg-[#F45116]/20 border-[#F45116] text-[#F45116] translate-x-0 rotate-0 shadow-[0_0_20px_rgba(244,81,22,0.35)]'
              : 'bg-[#1D1B18] border-white/12 text-[#F5F1EA]/65 translate-x-1 -rotate-12'
          }`}
        >
          <Fuel className="w-5 h-5" />
        </div>
      </div>

      {/* Fuel Gauge Meter */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-[#F5F1EA]/60 mb-1.5">
          <span>E</span>
          <span className={submitted ? 'text-[#22C55E] font-bold' : isValid ? 'text-[#F45116] font-bold' : ''}>
            {submitted ? 'Tank Full' : isValid ? 'Ready to Ignite' : 'Fuel Level'}
          </span>
          <span>F</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full w-full origin-left rounded-full transition-transform duration-300 ease-out"
            style={{
              transform: `scaleX(${fuelLevel.toFixed(2)})`,
              background: submitted
                ? 'linear-gradient(90deg, #F45116 0%, #22C55E 100%)'
                : isValid
                ? 'linear-gradient(90deg, #F45116 0%, #FB923C 100%)'
                : '#F45116',
            }}
          />
        </div>
      </div>

      {submitted ? (
        <div
          ref={badgeRef}
          className="relative mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#22C55E]/40 bg-[#1B1D19] px-4 py-3"
        >
          <div className="flex items-center gap-2.5">
            <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-[#22C55E] to-[#F45116] text-white shrink-0">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {/* Confetti Sparks */}
              {!liteMode &&
                !reducedMotion &&
                SPARKS.map((sp, idx) => (
                  <span
                    key={idx}
                    ref={(el) => {
                      sparkRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    style={{ backgroundColor: sp.color, opacity: 0 }}
                    className="pointer-events-none absolute w-1.5 h-1.5 rounded-full"
                  />
                ))}
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#F5F1EA]">
                Tank Full — You&apos;re on the grid.
              </p>
              <p className="text-[11px] text-[#F5F1EA]/65">
                Saved locally ({email.trim()})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            data-cursor="interactive"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 text-[11px] font-semibold text-[#F5F1EA]/85 hover:text-white hover:border-[#F45116] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Another</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="aoa-footer-email" className="sr-only">
              Email address
            </label>
            <input
              id="aoa-footer-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="driver@aoa-atelier.com"
              className={`flex-1 min-w-0 rounded-full bg-[#111111] border px-4 py-2.5 text-sm text-[#F5F1EA] placeholder:text-[#F5F1EA]/40 transition-colors focus:outline-none ${
                errorMsg
                  ? 'border-[#F45116]'
                  : focused
                  ? 'border-[#F45116]'
                  : 'border-white/15'
              }`}
            />
            <button
              type="submit"
              data-cursor="interactive"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Refuel</span>
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {errorMsg && (
            <p role="alert" className="mt-2 text-xs text-[#FF8A5C] font-medium">
              {errorMsg}
            </p>
          )}
        </form>
      )}
    </div>
  );
};
