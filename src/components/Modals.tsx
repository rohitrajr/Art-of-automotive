import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Play, X } from 'lucide-react';
import type { VehicleModel } from './CollectionSection';
import { SERVICES_DATA, type ServiceItem } from './ServicesSection';
import { SmartImage } from './ui/SmartImage';

/* ---------------- Contact Commission Modal ---------------- */

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ open, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [interest, setInterest] = useState('Bespoke Vehicle Commission');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!message.trim()) {
      setError('Please share a brief overview of your project or commission.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setName('');
    setEmail('');
    setMessage('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Contact AOA Studio"
      className="fixed inset-0 z-[80] bg-[#111111]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={resetAndClose}
    >
      <div
        className="relative w-full max-w-xl rounded-[28px] bg-[#F5F1EA] text-[#111111] p-6 sm:p-9 shadow-2xl border border-[#111111]/10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close modal"
          onClick={resetAndClose}
          className="absolute top-5 right-5 w-10 h-10 rounded-full border border-[#111111]/15 flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="py-8 text-center">
            <div className="w-14 h-14 rounded-full bg-[#F45116]/15 text-[#F45116] flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="font-display text-2xl font-bold tracking-tight">
              Commission Brief Received
            </h3>
            <p className="mt-3 text-sm text-[#5C5852] max-w-md mx-auto leading-relaxed">
              Thank you, {name}. Our Munich &amp; Milan studio directors will respond to {email} within one business day.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111111] text-white text-sm font-semibold cursor-pointer"
            >
              Return to AOA
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F45116]">
              Studio Inquiry
            </span>
            <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Start a Project with AOA
            </h3>
            <p className="mt-2 text-sm text-[#5C5852]">
              Share your vision for a flagship vehicle, concept launch, or digital showroom.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 px-4 py-2.5 rounded-xl bg-[#F45116]/12 border border-[#F45116]/35 text-xs font-medium text-[#b53204]"
              >
                {error}
              </div>
            )}

            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="aoa-name" className="block text-xs font-semibold mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="aoa-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Elena Vance"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#111111]/15 text-sm focus:border-[#F45116] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="aoa-email" className="block text-xs font-semibold mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="aoa-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="elena@studio.com"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#111111]/15 text-sm focus:border-[#F45116] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="aoa-interest" className="block text-xs font-semibold mb-1.5">
                  Discipline
                </label>
                <select
                  id="aoa-interest"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#111111]/15 text-sm focus:border-[#F45116] focus:outline-none"
                >
                  <option>Bespoke Vehicle Commission</option>
                  <option>Automotive Design &amp; Surfacing</option>
                  <option>Performance Engineering</option>
                  <option>Interactive Digital Flagship</option>
                </select>
              </div>

              <div>
                <label htmlFor="aoa-msg" className="block text-xs font-semibold mb-1.5">
                  Project Brief
                </label>
                <textarea
                  id="aoa-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Timeline, vehicle class, or digital scope..."
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#111111]/15 text-sm focus:border-[#F45116] focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Send Inquiry</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

/* ---------------- Watch Experience Reel Modal ---------------- */

interface ExperienceModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToSection: (id: string) => void;
}

const REEL_CHAPTERS = [
  {
    id: 'aero',
    title: '01 · Wind Tunnel Ballet',
    caption: 'Active aero louvers recalibrate at 280 km/h across our Monza validation run.',
    target: 'engineering',
    image: '/src/assets/images/hero_hypercar_studio_1797330727774.jpg',
  },
  {
    id: 'night',
    title: '02 · Nocturnal Velocity',
    caption: 'Carbon-ceramic thermal resonance captured under rain-slick circuit floodlights.',
    target: 'experience',
    image: '/src/assets/images/cinematic_cockpit_motion_1797330727773.jpg',
  },
  {
    id: 'horizon',
    title: '03 · Electric Horizon',
    caption: '800V quad-axle torque delivery with zero acoustic compromise.',
    target: 'collection',
    image: '/src/assets/images/collection_electric_icon_1797330727308.jpg',
  },
];

export const ExperienceModal: React.FC<ExperienceModalProps> = ({
  open,
  onClose,
  onJumpToSection,
}) => {
  const [chapterIdx, setChapterIdx] = useState(0);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;
  const active = REEL_CHAPTERS[chapterIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AOA Studio Experience Reel"
      className="fixed inset-0 z-[80] bg-[#111111]/88 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-[28px] bg-[#161514] text-[#F5F1EA] overflow-hidden border border-white/12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Play className="w-4 h-4 text-[#F45116] fill-current" />
            <span className="font-display text-sm font-bold tracking-tight">
              AOA Studio Film · Interactive Chapters
            </span>
          </div>
          <button
            type="button"
            aria-label="Close reel"
            onClick={onClose}
            className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center hover:bg-[#F45116] hover:border-[#F45116] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative aspect-[16/9] bg-black overflow-hidden">
          <SmartImage
            src={active.image}
            alt={active.title}
            className="w-full h-full object-cover opacity-90 transition-transform duration-700 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-mono-tabular text-xs text-[#F45116] font-bold">
                {active.title}
              </span>
              <p className="mt-1 text-sm text-[#F5F1EA]/85 max-w-md">{active.caption}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onJumpToSection(active.target);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F45116] text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              <span>Inspect Section</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-white/10">
          {REEL_CHAPTERS.map((chap, idx) => (
            <button
              key={chap.id}
              type="button"
              onClick={() => setChapterIdx(idx)}
              className={`p-4 text-left transition-colors border-r last:border-r-0 border-white/10 cursor-pointer ${
                chapterIdx === idx ? 'bg-[#F45116]/15 text-white' : 'text-[#F5F1EA]/60 hover:text-white'
              }`}
            >
              <span className="block font-mono-tabular text-[11px] text-[#F45116]">
                Chapter 0{idx + 1}
              </span>
              <span className="block font-display text-xs sm:text-sm font-semibold mt-0.5 truncate">
                {chap.title.replace(/^0\d · /, '')}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Detail Inspector Modal (Vehicles & Services) ---------------- */

interface DetailModalProps {
  vehicle: VehicleModel | null;
  service: ServiceItem | null;
  showAllServices: boolean;
  onClose: () => void;
  onSelectService: (s: ServiceItem) => void;
  onOpenContact: () => void;
}

export const DetailModal: React.FC<DetailModalProps> = ({
  vehicle,
  service,
  showAllServices,
  onClose,
  onSelectService,
  onOpenContact,
}) => {
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (vehicle || service || showAllServices)) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [vehicle, service, showAllServices, onClose]);

  if (!vehicle && !service && !showAllServices) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Specification Details"
      className="fixed inset-0 z-[80] bg-[#111111]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-[28px] bg-[#F5F1EA] text-[#111111] p-6 sm:p-8 shadow-2xl border border-[#111111]/10 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="absolute top-5 right-5 w-10 h-10 rounded-full border border-[#111111]/15 flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {vehicle && (
          <div>
            <div className="aspect-[16/9] rounded-[20px] overflow-hidden bg-[#141312] mb-6">
              <SmartImage
                src={vehicle.image}
                alt={vehicle.alt}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F45116]">
              {vehicle.num} · {vehicle.category}
            </span>
            <h3 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
              {vehicle.title}
            </h3>
            <p className="mt-3 text-sm sm:text-base text-[#5C5852] leading-relaxed">
              {vehicle.summary}
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 p-4 rounded-2xl bg-white border border-[#111111]/10">
              <div>
                <span className="block text-xs text-[#5C5852]">Power</span>
                <span className="font-mono-tabular text-lg font-bold">{vehicle.power}</span>
              </div>
              <div>
                <span className="block text-xs text-[#5C5852]">0–100 km/h</span>
                <span className="font-mono-tabular text-lg font-bold text-[#F45116]">
                  {vehicle.acceleration}
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#5C5852]">Top Speed</span>
                <span className="font-mono-tabular text-lg font-bold">{vehicle.topSpeed}</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenContact();
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F45116] text-white text-sm font-semibold cursor-pointer"
              >
                <span>Request Commission Brief</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {service && (
          <div>
            <span className="font-mono-tabular text-xs font-bold text-[#F45116]">
              {service.number} · {service.metric}
            </span>
            <h3 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight">
              {service.title}
            </h3>
            <p className="mt-3 text-sm sm:text-base text-[#5C5852] leading-relaxed">
              {service.description}
            </p>
            <div className="mt-6 space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-[0.14em] text-[#111111]">
                Core Deliverables
              </span>
              {service.deliverables.map((d) => (
                <div
                  key={d}
                  className="px-4 py-3 rounded-xl bg-white border border-[#111111]/10 text-sm font-medium"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenContact();
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111111] hover:bg-[#F45116] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Engage Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {showAllServices && !service && !vehicle && (
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F45116]">
              AOA Capabilities
            </span>
            <h3 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Full Studio Discipline Matrix
            </h3>
            <div className="mt-6 space-y-3">
              {SERVICES_DATA.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectService(item)}
                  className="w-full text-left p-5 rounded-2xl bg-white border border-[#111111]/10 hover:border-[#F45116] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <span className="font-mono-tabular text-xs font-bold text-[#F45116]">
                      {item.number} · {item.metric}
                    </span>
                    <h4 className="font-display text-lg font-bold mt-0.5">{item.title}</h4>
                    <p className="text-xs sm:text-sm text-[#5C5852] mt-1">{item.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#111111]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
