import React from 'react';

interface SocialBayItem {
  id: string;
  label: string;
  plate: string;
  bay: string;
  href: string;
  icon: React.ReactNode;
}

const SOCIAL_BAYS: SocialBayItem[] = [
  {
    id: 'x',
    label: 'X',
    plate: 'AOA-X01',
    bay: '01',
    href: 'https://x.com',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    label: 'YouTube',
    plate: 'AOA-YT2',
    bay: '02',
    href: 'https://youtube.com',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
        <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    plate: 'AOA-IG3',
    bay: '03',
    href: 'https://instagram.com',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    plate: 'AOA-IN4',
    bay: '04',
    href: 'https://linkedin.com',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
];

interface FooterSocialBaysProps {
  reducedMotion: boolean;
}

/**
 * PARKING-SPOT SOCIAL LINKS:
 * Four marked parking bays (X, YouTube, Instagram, LinkedIn) with license plates.
 * Hover or keyboard focus drives a tiny SVG car into the bay, flashes headlights,
 * and illuminates the license plate in racing orange.
 */
export const FooterSocialBays: React.FC<FooterSocialBaysProps> = ({ reducedMotion }) => {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5F1EA]/65">
          Garage Social Bays
        </span>
        <span className="font-mono-tabular text-[11px] text-[#F45116]">
          Bays 01 – 04
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SOCIAL_BAYS.map((bay) => (
          <a
            key={bay.id}
            href={bay.href}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="interactive"
            aria-label={`AOA on ${bay.label} (Parking Bay ${bay.bay})`}
            className="footer-lit-target group relative rounded-2xl bg-[#161513] border border-dashed border-white/20 hover:border-[#F45116] focus-visible:border-[#F45116] p-3.5 overflow-hidden transition-colors duration-200 flex flex-col justify-between min-h-[118px]"
          >
            {/* Top Bay Number + Social Icon */}
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-[10px] font-bold text-[#F5F1EA]/45">
                P{bay.bay}
              </span>
              <span className="text-[#F5F1EA]/85 group-hover:text-[#F45116] group-focus-visible:text-[#F45116] transition-colors">
                {bay.icon}
              </span>
            </div>

            {/* Tiny Car driving into the Parking Bay on Hover/Focus */}
            <div className="relative h-8 my-1 flex items-center justify-center overflow-hidden">
              <svg
                width="62"
                height="24"
                viewBox="0 0 62 24"
                fill="none"
                aria-hidden="true"
                className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  reducedMotion
                    ? 'translate-x-0 opacity-85'
                    : '-translate-x-8 opacity-40 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100'
                }`}
              >
                {/* Headlight cone */}
                <polygon
                  points="52,10 62,5 62,19 52,15"
                  fill="#F45116"
                  className="opacity-0 group-hover:opacity-65 group-focus-visible:opacity-65 transition-opacity duration-200"
                />
                {/* Mini coupe silhouette */}
                <path
                  d="M4 16 L8 10 L21 5 H37 L49 10 L54 13 L53 17 H5 Z"
                  fill="#23211E"
                  stroke="#F5F1EA"
                  strokeOpacity="0.55"
                  strokeWidth="1"
                />
                <circle cx="15" cy="17.5" r="3.2" fill="#111111" stroke="#F45116" strokeWidth="1.2" />
                <circle cx="42" cy="17.5" r="3.2" fill="#111111" stroke="#F45116" strokeWidth="1.2" />
                {/* Twin front headlight dots */}
                <circle
                  cx="52"
                  cy="12.5"
                  r="1.8"
                  className="fill-[#F5F1EA]/50 group-hover:fill-[#F45116] group-focus-visible:fill-[#F45116] transition-colors"
                />
              </svg>
            </div>

            {/* License Plate */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <span className="text-xs font-semibold text-[#F5F1EA] whitespace-nowrap">
                {bay.label}
              </span>
              <span className="font-mono-tabular text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#1E1D1B] text-[#F5F1EA]/75 border border-white/15 group-hover:bg-[#F45116] group-hover:text-white group-hover:border-[#F45116] group-focus-visible:bg-[#F45116] group-focus-visible:text-white transition-colors whitespace-nowrap">
                {bay.plate}
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};
