import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Preloader } from './components/Preloader';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CinematicCarScenes } from './components/fleet/CinematicCarScenes';
import { BookingModal } from './components/fleet/BookingModal';
import { MyRequestsView } from './components/fleet/MyRequestsView';
import { AdminPanelView } from './components/fleet/AdminPanelView';
import { AboutSection } from './components/AboutSection';
import { ServicesSection, type ServiceItem } from './components/ServicesSection';
import { CollectionSection, type VehicleModel } from './components/CollectionSection';
import { EngineeringSection } from './components/EngineeringSection';
import { PlayZoneSection } from './components/PlayZoneSection';
import { TheJourney } from './components/TheJourney';
import { Machine3DSection } from './components/Machine3DSection';
import { CinematicSection } from './components/CinematicSection';
import { ProcessSection } from './components/ProcessSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { Footer } from './components/Footer';
import { GlobalOverlays } from './components/GlobalOverlays';
import { LapHud } from './components/LapHud';
import { ContactModal, DetailModal } from './components/Modals';
import {
  PageTransitionCurtain,
  type PageTransitionHandle,
} from './components/PageTransitionCurtain';
import { CarSilhouetteMarquee } from './components/ui/CarSilhouetteMarquee';
import { EngineAudioEngine } from './utils/engineAudio';
import { AuthFleetProvider, useAuthFleet } from './context/AuthFleetContext';
import type { BookingType, CarRecord } from './types/fleet';

gsap.registerPlugin(ScrollTrigger);

type AppRoute = '/' | '/my-requests' | '/admin';

function readRouteFromPath(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin') return '/admin';
  if (path === '/my-requests') return '/my-requests';
  return '/';
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F1EA] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-red-300 bg-white p-6 space-y-3 text-center shadow-sm">
            <h1 className="font-display text-xl font-bold">Something went wrong</h1>
            <p className="text-xs text-[#5C5852]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#F45116] text-white text-xs font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const {
    user,
    isAdmin,
    visibleCars,
    carsLoading,
    carsError,
  } = useAuthFleet();

  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => readRouteFromPath());
  const [preloaderDone, setPreloaderDone] = useState(() => readRouteFromPath() !== '/');
  const [activeSectionId, setActiveSectionId] = useState('hero');
  const [activeSectionNumber, setActiveSectionNumber] = useState('01');
  const [experienceDark, setExperienceDark] = useState(false);

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [blueprintMode, setBlueprintMode] = useState(false);
  const [spaceTurbo, setSpaceTurbo] = useState(false);
  const [typedTurbo, setTypedTurbo] = useState(false);
  const [journeySkipped, setJourneySkipped] = useState(false);
  const [liteMode, setLiteMode] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);
  const [driveTrigger, setDriveTrigger] = useState(0);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleModel | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [showAllServices, setShowAllServices] = useState(false);

  // Booking modal state
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingCar, setBookingCar] = useState<CarRecord | null>(null);
  const [bookingType, setBookingType] = useState<BookingType>('ride');

  useEffect(() => {
    const onPop = () => setCurrentRoute(readRouteFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateRoute = useCallback((route: AppRoute) => {
    const targetPath = route === '/' ? '/' : route;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentRoute(route);
    setPreloaderDone(true);
    if (lenisRef.current) {
      lenisRef.current.start();
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  // Lap HUD state synced cleanly at ~20fps from refs
  const [lapStats, setLapStats] = useState({
    started: false,
    finished: false,
    timeMs: 0,
    gForce: 0,
    peakG: 0,
    topSpeed: 0,
    progress: 0,
  });
  const [showFinishBanner, setShowFinishBanner] = useState(false);

  const lenisRef = useRef<Lenis | null>(null);
  const curtainRef = useRef<PageTransitionHandle | null>(null);
  const audioEngineRef = useRef<EngineAudioEngine | null>(null);
  const topShockwaveRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);

  // Lap telemetry refs
  const lapStartedRef = useRef(false);
  const lapFinishedRef = useRef(false);
  const lapStartTimeRef = useRef(0);
  const lapFinalMsRef = useRef(0);
  const peakGRef = useRef(0);
  const topSpeedRef = useRef(0);
  const finishTriggeredOnceRef = useRef(false);

  const turboActive = spaceTurbo || typedTurbo;
  const turboActiveRef = useRef(turboActive);
  useEffect(() => {
    turboActiveRef.current = turboActive;
  }, [turboActive]);

  const anyModalOpen = Boolean(
    contactOpen || bookingOpen || selectedVehicle || selectedService || showAllServices
  );
  const anyModalOpenRef = useRef(anyModalOpen);
  const playZoneActiveRef = useRef(false);
  useEffect(() => {
    anyModalOpenRef.current = anyModalOpen;
  }, [anyModalOpen]);

  const isDarkTheme = experienceDark;

  // Sync body class for dark theme inversion around Cinematic Experience
  useEffect(() => {
    if (isDarkTheme) {
      document.body.classList.add('aoa-dark-theme');
    } else {
      document.body.classList.remove('aoa-dark-theme');
    }
    return () => document.body.classList.remove('aoa-dark-theme');
  }, [isDarkTheme]);

  // Sync body class for Blueprint X-Ray Mode
  useEffect(() => {
    if (blueprintMode) {
      document.body.classList.add('aoa-blueprint-mode');
    } else {
      document.body.classList.remove('aoa-blueprint-mode');
    }
    return () => document.body.classList.remove('aoa-blueprint-mode');
  }, [blueprintMode]);

  // Sync body class for Lite Mode
  useEffect(() => {
    if (liteMode) {
      document.body.classList.add('aoa-lite-mode');
    } else {
      document.body.classList.remove('aoa-lite-mode');
    }
    return () => document.body.classList.remove('aoa-lite-mode');
  }, [liteMode]);

  const preloaderDoneRef = useRef(preloaderDone);
  useEffect(() => {
    preloaderDoneRef.current = preloaderDone;
  }, [preloaderDone]);

  // Lock Lenis smooth scrolling while Opening Assembly Intro is running
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (!preloaderDone) {
      lenis.stop();
    } else {
      lenis.start();
      window.requestAnimationFrame(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });
    }
  }, [preloaderDone]);

  // Clean up Web Audio Engine on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current?.stop();
      audioEngineRef.current = null;
    };
  }, []);

  const handleToggleAudio = useCallback(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new EngineAudioEngine();
    }
    if (audioEngineRef.current.isRunning()) {
      audioEngineRef.current.stop();
      setAudioEnabled(false);
    } else {
      audioEngineRef.current.start();
      setAudioEnabled(true);
    }
  }, []);

  const handleToggleBlueprint = useCallback(() => {
    setBlueprintMode((prev) => !prev);
  }, []);

  const handleToggleJourney = useCallback(() => {
    setJourneySkipped((prev) => !prev);
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const handleToggleLiteMode = useCallback(() => {
    setLiteMode((prev) => !prev);
  }, []);

  const handleAutoEnableLiteMode = useCallback(() => {
    setLiteMode(true);
  }, []);

  const handlePlayZoneActiveChange = useCallback((active: boolean) => {
    playZoneActiveRef.current = active;
    if (active) setSpaceTurbo(false);
  }, []);

  // Turbo Mode keyboard listeners: hold SPACE or type "TURBO"
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let keyBuffer = '';
    let typedTimer = 0;

    const isEditable = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpenRef.current || playZoneActiveRef.current || isEditable(e.target)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceTurbo(true);
        return;
      }

      if (e.key.length === 1) {
        keyBuffer = (keyBuffer + e.key.toUpperCase()).slice(-5);
        if (keyBuffer === 'TURBO') {
          setTypedTurbo(true);
          window.clearTimeout(typedTimer);
          typedTimer = window.setTimeout(() => {
            setTypedTurbo(false);
          }, 3600);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceTurbo(false);
      }
    };

    const handleBlur = () => {
      setSpaceTurbo(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.clearTimeout(typedTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Initialize Lenis smooth scroll synced with GSAP ScrollTrigger + telemetry + turbo boost
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = new Lenis({
      duration: prefersReduced ? 0.01 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !prefersReduced,
    });
    lenisRef.current = lenis;
    if (!preloaderDoneRef.current) {
      lenis.stop();
    }

    lenis.on('scroll', (e: { progress: number; velocity: number }) => {
      const progress = e.progress || 0;
      const velocity = e.velocity || 0;
      scrollProgressRef.current = progress;
      scrollVelocityRef.current = velocity;

      if (!lapStartedRef.current && (progress > 0.006 || Math.abs(velocity) > 0.35)) {
        lapStartedRef.current = true;
        lapStartTimeRef.current = performance.now();
      }

      ScrollTrigger.update();
    });

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);

      // Apply forward nitro scroll boost when Turbo is engaged
      if (turboActiveRef.current && !prefersReduced) {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (window.scrollY < maxScroll - 4) {
          window.scrollBy({ top: 15, behavior: 'auto' });
          scrollVelocityRef.current = Math.max(scrollVelocityRef.current, 54);
        }
      }

      // Feed live scroll velocity & turbo state into Web Audio engine synthesizer
      audioEngineRef.current?.update(scrollVelocityRef.current, turboActiveRef.current);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    // Telemetry RAF sampler (~20Hz React update for timer, G-force, mini-map)
    let hudRaf = 0;
    let prevVel = 0;
    let prevTime = performance.now();
    let lastUiSync = 0;
    let smoothedG = 0;
    let lastUiG = 0;
    let lastUiFinished = false;
    let lastUiStarted = false;

    const sampleTelemetry = (now: number) => {
      const dt = Math.max(0.016, (now - prevTime) / 1000);
      const vel = scrollVelocityRef.current;
      const rawAccelG = ((vel - prevVel) / dt) * 0.012;
      const clampedG = Math.max(-2.6, Math.min(2.6, rawAccelG + (turboActiveRef.current ? 1.45 : 0)));
      smoothedG += (clampedG - smoothedG) * 0.18;

      if (Math.abs(smoothedG) > peakGRef.current) {
        peakGRef.current = Math.abs(smoothedG);
      }

      const speedKmh = turboActiveRef.current
        ? 300
        : Math.min(300, scrollProgressRef.current * 255 + Math.min(45, Math.abs(vel) * 1.65));
      if (speedKmh > topSpeedRef.current) {
        topSpeedRef.current = speedKmh;
      }

      prevVel = vel;
      prevTime = now;

      const isActiveLap = lapStartedRef.current && !lapFinishedRef.current;
      const stateChanged =
        lapStartedRef.current !== lastUiStarted ||
        lapFinishedRef.current !== lastUiFinished ||
        Math.abs(smoothedG - lastUiG) > 0.025;

      if (now - lastUiSync > 55 && (isActiveLap || stateChanged)) {
        lastUiSync = now;
        lastUiG = smoothedG;
        lastUiStarted = lapStartedRef.current;
        lastUiFinished = lapFinishedRef.current;
        const elapsed = lapStartedRef.current
          ? lapFinishedRef.current
            ? lapFinalMsRef.current
            : now - lapStartTimeRef.current
          : 0;

        setLapStats({
          started: lapStartedRef.current,
          finished: lapFinishedRef.current,
          timeMs: elapsed,
          gForce: Math.abs(smoothedG) < 0.01 ? 0 : smoothedG,
          peakG: peakGRef.current,
          topSpeed: topSpeedRef.current,
          progress: scrollProgressRef.current,
        });
      }

      hudRaf = requestAnimationFrame(sampleTelemetry);
    };
    hudRaf = requestAnimationFrame(sampleTelemetry);

    // Track active section & global counter (01 / 13) + rounded clip-path section transitions
    const ctx = gsap.context(() => {
      const sections = document.querySelectorAll<HTMLElement>('section[data-section-index], footer[data-section-index]');
      sections.forEach((sec, domIdx) => {
        const idxStr = String(domIdx + 1).padStart(2, '0');
        const secId = sec.getAttribute('id') || 'hero';

        ScrollTrigger.create({
          trigger: sec,
          start: 'top 52%',
          end: 'bottom 52%',
          onEnter: () => {
            setActiveSectionNumber(idxStr);
            setActiveSectionId(secId);
          },
          onEnterBack: () => {
            setActiveSectionNumber(idxStr);
            setActiveSectionId(secId);
          },
        });
      });

      // Desktop rounded clip-path wipe transitions on non-pinned sections
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (prefersReduced) return;
        const wipeSections = document.querySelectorAll<HTMLElement>('.section-wipe-surface');
        wipeSections.forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: 'inset(3% 3% 3% 3% round 32px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                end: 'top 40%',
                scrub: 0.6,
              },
            }
          );
        });
      });
    });

    // Debounced resize + refresh after images settle
    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 180);
    };
    window.addEventListener('resize', handleResize);

    const handleImagesLoaded = () => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };
    window.addEventListener('load', handleImagesLoaded);

    const refreshTimeout = window.setTimeout(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }, 500);

    return () => {
      cancelAnimationFrame(hudRaf);
      window.clearTimeout(resizeTimer);
      window.clearTimeout(refreshTimeout);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('load', handleImagesLoaded);
      ctx.revert();
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleReachFooter = useCallback(() => {
    if (!lapStartedRef.current) {
      lapStartedRef.current = true;
      lapStartTimeRef.current = performance.now() - 8400;
    }
    if (!lapFinishedRef.current) {
      lapFinishedRef.current = true;
      lapFinalMsRef.current = performance.now() - lapStartTimeRef.current;
    }
    if (!finishTriggeredOnceRef.current) {
      finishTriggeredOnceRef.current = true;
      setShowFinishBanner(true);
    }
  }, []);

  const handleResetLap = useCallback(() => {
    lapStartedRef.current = false;
    lapFinishedRef.current = false;
    lapStartTimeRef.current = 0;
    lapFinalMsRef.current = 0;
    peakGRef.current = 0;
    topSpeedRef.current = 0;
    finishTriggeredOnceRef.current = false;
    setShowFinishBanner(false);
    setLapStats({
      started: false,
      finished: false,
      timeMs: 0,
      gForce: 0,
      peakG: 0,
      topSpeed: 0,
      progress: 0,
    });
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 0.9 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.15 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleScrollToY = useCallback((top: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(top, { duration: 1.0 });
    } else {
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  const handleWatchExperience = useCallback(() => {
    scrollToSection('experience');
    setDriveTrigger((n) => n + 1);
  }, [scrollToSection]);

  const handleNavCurtainNavigate = useCallback((sectionId: string) => {
    if (currentRoute !== '/') {
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
      setCurrentRoute('/');
      setPreloaderDone(true);
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(el, { duration: 0.9 });
          } else {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }
        ScrollTrigger.refresh();
      }, 120);
      return;
    }
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (curtainRef.current) {
      curtainRef.current.playTransition(() => {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { immediate: true });
        } else {
          target.scrollIntoView({ behavior: 'auto' });
        }
        ScrollTrigger.refresh();
      });
    } else {
      scrollToSection(sectionId);
    }
  }, [currentRoute, scrollToSection]);

  const fireTopShockwave = useCallback(() => {
    if (liteMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!topShockwaveRef.current) return;
    gsap.killTweensOf(topShockwaveRef.current);
    gsap.fromTo(
      topShockwaveRef.current,
      { scale: 0.2, opacity: 0.9 },
      { scale: 4.5, opacity: 0, duration: 0.72, ease: 'power3.out' }
    );
  }, [liteMode]);

  const handleRocketBackToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, {
        duration: 0.72,
        easing: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
        onComplete: () => {
          fireTopShockwave();
        },
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(fireTopShockwave, 520);
    }
  }, [fireTopShockwave]);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  return (
    <div className="min-h-screen relative">
      {/* Soft Shockwave Ring at top of page when Rocket Back-to-Top arrives */}
      <div
        ref={topShockwaveRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-6 left-1/2 -translate-x-1/2 z-[75] w-24 h-24 rounded-full border-2 border-[#F45116] shadow-[0_0_28px_rgba(244,81,22,0.65)] will-change-transform"
      />
      <Preloader onComplete={handlePreloaderComplete} />
      <PageTransitionCurtain ref={curtainRef} liteMode={liteMode} />

      {currentRoute === '/' && (
        <>
          <GlobalOverlays
            scrollProgressRef={scrollProgressRef}
            scrollVelocityRef={scrollVelocityRef}
            activeSectionNumber={activeSectionNumber}
            isDarkTheme={isDarkTheme}
            turboActive={turboActive}
            blueprintMode={blueprintMode}
            liteMode={liteMode}
          />

          <LapHud
            lapStarted={lapStats.started}
            lapFinished={lapStats.finished}
            lapTimeMs={lapStats.timeMs}
            gForce={lapStats.gForce}
            peakG={lapStats.peakG}
            topSpeedKmh={lapStats.topSpeed}
            scrollProgress={lapStats.progress}
            isDarkTheme={isDarkTheme}
            blueprintMode={blueprintMode}
            turboActive={turboActive}
            showFinishBanner={showFinishBanner}
            onDismissFinish={() => setShowFinishBanner(false)}
            onResetLap={handleResetLap}
          />
        </>
      )}

      <Navbar
        activeSectionId={activeSectionId}
        currentRoute={currentRoute}
        isAdmin={isAdmin}
        userEmail={user?.email || null}
        isDarkTheme={isDarkTheme}
        audioEnabled={audioEnabled}
        blueprintMode={blueprintMode}
        journeySkipped={journeySkipped}
        onToggleAudio={handleToggleAudio}
        onToggleBlueprint={handleToggleBlueprint}
        onToggleJourney={handleToggleJourney}
        onNavigate={handleNavCurtainNavigate}
        onNavigateRoute={navigateRoute}
        onOpenContact={() => setContactOpen(true)}
      />

      {currentRoute === '/admin' ? (
        <AdminPanelView onBackHome={() => navigateRoute('/')} />
      ) : currentRoute === '/my-requests' ? (
        <MyRequestsView onBackHome={() => navigateRoute('/')} />
      ) : (
        <>
          <TheJourney
            ready={preloaderDone}
            skipped={journeySkipped}
            scrollVelocityRef={scrollVelocityRef}
            turboActive={turboActive}
            onReplayScrollTop={handleRocketBackToTop}
          />

          <main className="relative z-10">
            <HeroSection
              ready={preloaderDone}
              scrollVelocityRef={scrollVelocityRef}
              turboActive={turboActive}
              liteMode={liteMode}
              onExploreClick={() => scrollToSection('fleet-showcase')}
              onWatchExperience={handleWatchExperience}
            />

            <CarSilhouetteMarquee
              direction="left"
              scrollVelocityRef={scrollVelocityRef}
              liteMode={liteMode}
            />

            <CinematicCarScenes
              cars={visibleCars}
              loading={carsLoading}
              error={carsError}
              liteMode={liteMode}
              onRequestBooking={(car, type) => {
                setBookingCar(car);
                setBookingType(type);
                setBookingOpen(true);
              }}
            />

            <AboutSection liteMode={liteMode} />

        <ServicesSection
          liteMode={liteMode}
          onSelectService={(svc) => {
            setShowAllServices(false);
            setSelectedService(svc);
          }}
          onViewAllServices={() => {
            setSelectedService(null);
            setSelectedVehicle(null);
            setShowAllServices(true);
          }}
        />

        <CarSilhouetteMarquee
          direction="right"
          scrollVelocityRef={scrollVelocityRef}
          liteMode={liteMode}
        />

        <CollectionSection
          scrollVelocityRef={scrollVelocityRef}
          liteMode={liteMode}
          onSelectVehicle={(car) => {
            setShowAllServices(false);
            setSelectedService(null);
            setSelectedVehicle(car);
          }}
        />

        <EngineeringSection
          blueprintMode={blueprintMode}
          liteMode={liteMode}
          onToggleLiteMode={handleToggleLiteMode}
          onAutoEnableLiteMode={handleAutoEnableLiteMode}
        />

        <CarSilhouetteMarquee
          direction="left"
          scrollVelocityRef={scrollVelocityRef}
          liteMode={liteMode}
        />

        <PlayZoneSection
          liteMode={liteMode}
          onToggleLiteMode={handleToggleLiteMode}
          onGameActiveChange={handlePlayZoneActiveChange}
        />

        <CarSilhouetteMarquee
          direction="right"
          scrollVelocityRef={scrollVelocityRef}
          liteMode={liteMode}
          dark
        />

        <Machine3DSection
          scrollVelocityRef={scrollVelocityRef}
          turboActive={turboActive}
          blueprintMode={blueprintMode}
        />

        <CinematicSection
          scrollVelocityRef={scrollVelocityRef}
          onThemeChange={setExperienceDark}
          liteMode={liteMode}
          driveTrigger={driveTrigger}
          onReplayDrive={() => scrollToSection('experience')}
          onScrollToY={handleScrollToY}
        />

        <ProcessSection liteMode={liteMode} scrollVelocityRef={scrollVelocityRef} />

        <FinalCtaSection liteMode={liteMode} onOpenContact={() => setContactOpen(true)} />
      </main>

            <Footer
              liteMode={liteMode}
              scrollVelocityRef={scrollVelocityRef}
              onNavigate={handleNavCurtainNavigate}
              onScrollTopRocket={handleRocketBackToTop}
              onReachFooter={handleReachFooter}
            />
        </>
      )}

      {/* Interactive Modals */}
      <BookingModal
        open={bookingOpen}
        initialCar={bookingCar}
        initialType={bookingType}
        onClose={() => setBookingOpen(false)}
        onOpenMyRequests={() => navigateRoute('/my-requests')}
      />

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />

      <DetailModal
        vehicle={selectedVehicle}
        service={selectedService}
        showAllServices={showAllServices}
        onClose={() => {
          setSelectedVehicle(null);
          setSelectedService(null);
          setShowAllServices(false);
        }}
        onSelectService={(svc) => {
          setShowAllServices(false);
          setSelectedService(svc);
        }}
        onOpenContact={() => setContactOpen(true)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthFleetProvider>
        <AppContent />
      </AuthFleetProvider>
    </AppErrorBoundary>
  );
}
