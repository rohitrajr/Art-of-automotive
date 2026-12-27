import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Compass, Menu, Volume2, VolumeX, X } from 'lucide-react';
import gsap from 'gsap';
import { scrambleElementText } from '../utils/scrambleText';
import { MagneticButton } from './ui/MagneticButton';

export interface NavItem {
  id: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'fleet-showcase', label: 'Fleet' },
  { id: 'about', label: 'About' },
  { id: 'collection', label: 'Collection' },
  { id: 'play-zone', label: 'Play Zone' },
  { id: 'experience', label: 'Experience' },
];

interface NavbarProps {
  activeSectionId: string;
  currentRoute: '/' | '/my-requests' | '/admin';
  isAdmin: boolean;
  userEmail: string | null;
  isDarkTheme: boolean;
  audioEnabled: boolean;
  blueprintMode: boolean;
  journeySkipped: boolean;
  onToggleAudio: () => void;
  onToggleBlueprint: () => void;
  onToggleJourney: () => void;
  onNavigate: (sectionId: string) => void;
  onNavigateRoute: (route: '/' | '/my-requests' | '/admin') => void;
  onOpenContact: () => void;
}

/**
 * Sticky 3-zone editorial header with scramble-on-hover links, Sound/Blueprint/Skip journey toggles,
 * and full-screen animated mobile overlay menu.
 */
export const Navbar: React.FC<NavbarProps> = ({
  activeSectionId,
  currentRoute,
  isAdmin,
  userEmail,
  isDarkTheme,
  audioEnabled,
  blueprintMode,
  journeySkipped,
  onToggleAudio,
  onToggleBlueprint,
  onToggleJourney,
  onNavigate,
  onNavigateRoute,
  onOpenContact,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const mobileLinksRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    if (!overlayRef.current) return;
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
      gsap.fromTo(
        overlayRef.current,
        { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0 },
        { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 0.45, ease: 'power3.out' }
      );
      if (mobileLinksRef.current) {
        gsap.fromTo(
          mobileLinksRef.current.children,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.4, stagger: 0.06, delay: 0.14, ease: 'power3.out' }
        );
      }
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    if (currentRoute !== '/') {
      onNavigateRoute('/');
      window.setTimeout(() => onNavigate(id), 80);
    } else {
      onNavigate(id);
    }
  };

  const darkHeader = isDarkTheme || blueprintMode;

  const navSurfaceClass = scrolled
    ? blueprintMode
      ? 'bg-[#071A38]/92 backdrop-blur-md border-b border-white/18'
      : isDarkTheme
      ? 'bg-[#111111]/88 backdrop-blur-md border-b border-[#F5F1EA]/12'
      : 'bg-[#F5F1EA]/88 backdrop-blur-md border-b border-[#111111]/10'
    : 'bg-transparent border-b border-transparent';

  const textColor = darkHeader ? 'text-[#F5F1EA]' : 'text-[#111111]';
  const mutedColor = darkHeader ? 'text-[#F5F1EA]/72' : 'text-[#5C5852]';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${navSurfaceClass}`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-16 md:h-20 flex items-center justify-between gap-6 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('hero');
            }}
            className={`flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F45116] rounded-md ${textColor}`}
          >
            <svg
              width="30"
              height="20"
              viewBox="0 0 42 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M2 26L11 2H17L24 26H18.5L14 10L8.5 26H2Z"
                fill="currentColor"
              />
              <path
                d="M20 26L28 2H34L41 26H35.5L31 10L25.5 26H20Z"
                fill="#F45116"
              />
            </svg>
            <span className="font-display text-sm sm:text-base font-bold tracking-[-0.03em]">
              AOA <span className="font-medium opacity-70 hidden xl:inline">· The Art of Automotive</span>
            </span>
          </a>

          {/* Zone 2: Center Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-6 xl:gap-8"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                currentRoute === '/' &&
                (activeSectionId === item.id ||
                  (item.id === 'about' && ['about', 'services'].includes(activeSectionId)) ||
                  (item.id === 'experience' &&
                    ['machine', 'experience', 'process'].includes(activeSectionId)));
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  onMouseEnter={(e) => {
                    const span = e.currentTarget.querySelector('[data-scramble]') as HTMLElement | null;
                    scrambleElementText(span, item.label);
                  }}
                  className={`relative py-1.5 text-[13px] font-medium tracking-tight transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? textColor : `${mutedColor} hover:${textColor}`
                  }`}
                >
                  <span data-scramble>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#F45116] rounded-full transition-transform duration-300 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateRoute('/my-requests');
              }}
              className={`relative py-1.5 text-[13px] font-medium tracking-tight transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentRoute === '/my-requests' ? textColor : `${mutedColor} hover:${textColor}`
              }`}
            >
              <span>My Requests</span>
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#F45116] rounded-full transition-transform duration-300 origin-left ${
                  currentRoute === '/my-requests' ? 'scale-x-100' : 'scale-x-0'
                }`}
              />
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateRoute('/admin');
                }}
                className={`relative py-1.5 text-[13px] font-semibold tracking-tight transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === '/admin' ? 'text-[#F45116]' : 'text-[#F45116]/90 hover:text-[#F45116]'
                }`}
              >
                <span>Admin</span>
              </button>
            )}
          </nav>

          {/* Zone 3: Sound, Blueprint & Contact Action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute engine audio' : 'Enable live engine audio'}
              data-cursor="interactive"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioEnabled
                  ? 'bg-[#F45116] border-[#F45116] text-white'
                  : darkHeader
                  ? 'border-[#F5F1EA]/25 text-[#F5F1EA] hover:border-[#F45116]'
                  : 'border-[#111111]/20 text-[#111111] hover:border-[#F45116]'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{audioEnabled ? 'Engine On' : 'Sound'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleBlueprint}
              aria-pressed={blueprintMode}
              data-cursor="interactive"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                blueprintMode
                  ? 'bg-white text-[#071A38] border-white'
                  : darkHeader
                  ? 'border-[#F5F1EA]/25 text-[#F5F1EA] hover:border-white'
                  : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Blueprint</span>
            </button>

            <button
              type="button"
              onClick={onToggleJourney}
              aria-pressed={journeySkipped}
              data-cursor="interactive"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                journeySkipped
                  ? 'bg-[#111111] text-[#F5F1EA] border-[#111111]'
                  : darkHeader
                  ? 'border-[#F5F1EA]/25 text-[#F5F1EA] hover:border-[#F45116]'
                  : 'border-[#111111]/20 text-[#111111] hover:border-[#F45116]'
              }`}
            >
              <span>{journeySkipped ? 'Show Journey' : 'Skip Journey'}</span>
            </button>

            <MagneticButton
              type="button"
              onClick={onOpenContact}
              className={`hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full border text-[13px] font-semibold transition-all duration-200 ${
                darkHeader
                  ? 'border-[#F5F1EA]/30 text-[#F5F1EA] hover:bg-[#F45116] hover:border-[#F45116] hover:text-white'
                  : 'border-[#111111]/25 text-[#111111] hover:bg-[#F45116] hover:border-[#F45116] hover:text-white'
              }`}
            >
              <span>Contact Us</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </MagneticButton>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className={`lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors ${
                darkHeader
                  ? 'border-[#F5F1EA]/25 text-[#F5F1EA]'
                  : 'border-[#111111]/20 text-[#111111]'
              }`}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Menu Overlay */}
      {mobileOpen && (
        <div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-[60] bg-[#111111] text-[#F5F1EA] flex flex-col justify-between px-6 py-8 lg:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-bold tracking-tight">
              AOA <span className="text-[#F45116]">·</span> Studio
            </span>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="w-11 h-11 rounded-full border border-[#F5F1EA]/25 flex items-center justify-center text-[#F5F1EA]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div ref={mobileLinksRef} className="flex flex-col gap-4 my-auto">
            {NAV_ITEMS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className="flex items-baseline gap-4 text-left py-2 group"
              >
                <span className="font-mono-tabular text-xs text-[#F45116]">
                  0{index + 1}
                </span>
                <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight group-hover:text-[#F45116] transition-colors">
                  {item.label}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateRoute('/my-requests');
              }}
              className="flex items-baseline gap-4 text-left py-2 group"
            >
              <span className="font-mono-tabular text-xs text-[#F45116]">06</span>
              <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight group-hover:text-[#F45116] transition-colors">
                My Requests
              </span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateRoute('/admin');
                }}
                className="flex items-baseline gap-4 text-left py-2 group"
              >
                <span className="font-mono-tabular text-xs text-[#F45116]">07</span>
                <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F45116]">
                  Admin Panel
                </span>
              </button>
            )}
            {userEmail && (
              <p className="text-xs text-[#F5F1EA]/55 pt-2 font-mono-tabular">
                Signed in as {userEmail}
              </p>
            )}
          </div>

          <div className="pt-6 border-t border-[#F5F1EA]/15 flex items-center justify-between gap-4">
            <span className="text-xs text-[#F5F1EA]/60">
              Where engineering meets emotion.
            </span>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenContact();
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#F45116] text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>Contact Us</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
