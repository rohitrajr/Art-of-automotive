import React, { useState } from 'react';

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackTitle?: string;
  containerClassName?: string;
}

/**
 * Resilient image component with graceful fallback and editorial styling.
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  fallbackTitle,
  className = '',
  containerClassName = '',
  onError,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1b1a18] via-[#272420] to-[#3a2117] text-[#F5F1EA] p-6 select-none ${containerClassName} ${className}`}
      >
        <svg
          width="48"
          height="24"
          viewBox="0 0 48 24"
          fill="none"
          aria-hidden="true"
          className="mb-3 opacity-80"
        >
          <path
            d="M3 17H45M7 17L12 9H30L39 14L44 17"
            stroke="#F45116"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="17" r="3" stroke="#F5F1EA" strokeWidth="1.5" />
          <circle cx="35" cy="17" r="3" stroke="#F5F1EA" strokeWidth="1.5" />
        </svg>
        <span className="font-display text-sm font-semibold tracking-tight text-center">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={(e) => {
        setFailed(true);
        onError?.(e);
      }}
      className={className}
      {...rest}
    />
  );
};
