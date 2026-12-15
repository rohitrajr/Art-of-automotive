import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface SplitToken {
  text: string;
  accent?: boolean;
}

export interface SplitLine {
  tokens: SplitToken[];
}

/**
 * Renders text split into masked lines and word spans for staggered GSAP reveals.
 * Supports optional scrubbed outline-to-fill reveal as the heading crosses viewport center.
 */
export const SplitHeading: React.FC<{
  lines: SplitLine[];
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  wordClassName?: string;
  outlineToFill?: boolean;
  dark?: boolean;
  'data-split-root'?: string;
}> = ({
  lines,
  className = '',
  as: Tag = 'h2',
  wordClassName = 'split-word-inner',
  outlineToFill = false,
  dark = false,
  ...rest
}) => {
  const rootRef = useRef<HTMLHeadingElement | null>(null);

  const plainText = lines
    .map((line) => line.tokens.map((t) => t.text).join(' '))
    .join(' ');

  useEffect(() => {
    if (!outlineToFill || !rootRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const fills = rootRef.current?.querySelectorAll('[data-outline-fill]');
      if (!fills || fills.length === 0) return;

      gsap.fromTo(
        fills,
        { clipPath: 'inset(0% 100% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          stagger: 0.04,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top 84%',
            end: 'top 42%',
            scrub: 0.45,
          },
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [outlineToFill]);

  return (
    <Tag
      ref={rootRef}
      className={className}
      aria-label={plainText}
      style={{ textWrap: 'balance' }}
      {...rest}
    >
      {lines.map((line, lineIdx) => (
        <span key={lineIdx} className="split-line-mask" aria-hidden="true">
          {line.tokens.map((token, tokenIdx) => {
            const words = token.text.split(' ');
            const strokeColor = token.accent
              ? '#F45116'
              : dark
              ? '#F5F1EA'
              : '#111111';
            const fillClass = token.accent
              ? 'text-[#F45116]'
              : dark
              ? 'text-[#F5F1EA]'
              : 'text-[#111111]';

            return (
              <React.Fragment key={tokenIdx}>
                {words.map((word, wordIdx) => (
                  <React.Fragment key={wordIdx}>
                    <span className="split-word-mask">
                      <span
                        className={`${wordClassName} ${
                          outlineToFill ? 'relative' : token.accent ? 'text-[#F45116]' : ''
                        }`}
                      >
                        {outlineToFill ? (
                          <>
                            <span
                              style={{
                                color: 'transparent',
                                WebkitTextStroke: `1px ${strokeColor}`,
                              }}
                            >
                              {word}
                            </span>
                            <span
                              data-outline-fill
                              className={`absolute inset-0 pointer-events-none select-none ${fillClass}`}
                            >
                              {word}
                            </span>
                          </>
                        ) : (
                          word
                        )}
                      </span>
                    </span>
                    {wordIdx < words.length - 1 ? ' ' : ''}
                  </React.Fragment>
                ))}
                {tokenIdx < line.tokens.length - 1 ? ' ' : ''}
              </React.Fragment>
            );
          })}
        </span>
      ))}
    </Tag>
  );
};
