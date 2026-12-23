import React from 'react';
import { X } from 'lucide-react';

export type PopupVariant = 'success' | 'danger' | 'warning' | 'info';
export type PopupIllustration = 'starburst' | 'trash' | 'warning' | 'logout' | 'check';

interface AppPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  variant?: PopupVariant;
  illustration?: PopupIllustration;
  title: string;
  description: React.ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  secondaryDisabled?: boolean;
  error?: string | null;
  ariaLabelledBy?: string;
}

const CenterIconSvg: React.FC<{ illustration: PopupIllustration }> = ({ illustration }) => {
  const dropShadowStyle = { filter: 'drop-shadow(0 12px 18px rgba(0, 0, 0, 0.22))' };

  switch (illustration) {
    case 'check':
      return (
        <svg viewBox="0 0 80 80" className="w-[74px] h-[74px]" style={dropShadowStyle} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#09090B" />
          <path
            d="M27 41.5 L36.2 50.5 L54 31"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'trash':
      return (
        <svg viewBox="0 0 80 80" className="w-[72px] h-[72px]" style={dropShadowStyle} aria-hidden="true">
          <path
            d="M31 15 C31 12.2 33.2 10 36 10 H44 C46.8 10 49 12.2 49 15 V19 H63 C65.2 19 67 20.8 67 23 C67 25.2 65.2 27 63 27 H17 C14.8 27 13 25.2 13 23 C13 20.8 14.8 19 17 19 H31 V15 Z"
            fill="#09090B"
          />
          <path
            d="M20 31 H60 L56.8 63.5 C56.4 67.2 53.3 70 49.6 70 H30.4 C26.7 70 23.6 67.2 23.2 63.5 L20 31 Z"
            fill="#09090B"
          />
          <path d="M33 41 V59 M40 41 V59 M47 41 V59" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" />
        </svg>
      );
    case 'warning':
      return (
        <svg viewBox="0 0 80 80" className="w-[76px] h-[76px]" style={dropShadowStyle} aria-hidden="true">
          <path
            d="M44.5 9 L19 44 H38 L34 71 L61 35 H42 L44.5 9 Z"
            fill="#09090B"
            stroke="#09090B"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'logout':
      return (
        <svg viewBox="0 0 80 80" className="w-[72px] h-[72px]" style={dropShadowStyle} aria-hidden="true">
          <path
            d="M36 14 H20 C15.6 14 12 17.6 12 22 V58 C12 62.4 15.6 66 20 66 H36 C38.8 66 41 63.8 41 61 C41 58.2 38.8 56 36 56 H22 V24 H36 C38.8 24 41 21.8 41 19 C41 16.2 38.8 14 36 14 Z"
            fill="#09090B"
          />
          <path
            d="M54 25 C52 23 48.8 23 46.9 25 C45 27 45 30.1 46.9 32.1 L49.9 35 H33 C30.2 35 28 37.2 28 40 C28 42.8 30.2 45 33 45 H49.9 L46.9 47.9 C45 49.9 45 53 46.9 55 C48.8 57 52 57 54 55 L65.5 43.5 C67.4 41.6 67.4 38.4 65.5 36.5 L54 25 Z"
            fill="#09090B"
          />
        </svg>
      );
    case 'starburst':
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-[72px] h-[72px]" style={dropShadowStyle} aria-hidden="true">
          <path
            d="M40 12 C28.5 12 20 20.5 20 31.5 V43 L14 52 C12.8 53.8 14.1 56.2 16.3 56.2 H63.7 C65.9 56.2 67.2 53.8 66 52 L60 43 V31.5 C60 20.5 51.5 12 40 12 Z"
            fill="#09090B"
          />
          <path
            d="M32 60 C33.2 64.6 36.3 68 40 68 C43.7 68 46.8 64.6 48 60 H32 Z"
            fill="#09090B"
          />
        </svg>
      );
  }
};

export const AppPopupModal: React.FC<AppPopupModalProps> = ({
  isOpen,
  onClose,
  variant = 'success',
  illustration,
  title,
  description,
  primaryLabel,
  onPrimary,
  primaryDisabled = false,
  primaryLoading = false,
  secondaryLabel,
  onSecondary,
  secondaryDisabled = false,
  error,
  ariaLabelledBy = 'app-popup-title',
}) => {
  if (!isOpen) return null;

  const resolvedIllustration: PopupIllustration =
    illustration ||
    (variant === 'danger' ? 'trash' : variant === 'warning' ? 'warning' : variant === 'info' ? 'starburst' : 'check');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 animate-fade-in"
      onClick={() => !primaryLoading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[380px] rounded-[30px] bg-[#FAFAFA] border border-black/[0.06] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.2)] overflow-hidden"
      >
        {/* Inset Hatched & Curved-Line Illustration Panel */}
        <div
          className="relative h-[196px] rounded-[22px] border border-black/[0.05] overflow-hidden flex items-center justify-center bg-[#FFFFFF]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(9,9,11,0.035) 0px, rgba(9,9,11,0.035) 1px, transparent 1px, transparent 6px)',
          }}
        >
          {/* Symmetrical sweeping arcs radiating around the center icon */}
          <svg
            viewBox="0 0 360 200"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Inner boldest sweeping arcs */}
            <path d="M164 0 C158 92 126 150 68 200" fill="none" stroke="rgba(9,9,11,0.55)" strokeWidth="1.25" />
            <path d="M196 0 C202 92 234 150 292 200" fill="none" stroke="rgba(9,9,11,0.55)" strokeWidth="1.25" />

            {/* Middle subtle arcs */}
            <path d="M138 0 C128 84 82 126 0 132" fill="none" stroke="rgba(9,9,11,0.16)" strokeWidth="1" />
            <path d="M222 0 C232 84 278 126 360 132" fill="none" stroke="rgba(9,9,11,0.16)" strokeWidth="1" />

            {/* Outer whisper arcs */}
            <path d="M104 0 C90 66 50 96 0 100" fill="none" stroke="rgba(9,9,11,0.08)" strokeWidth="1" />
            <path d="M256 0 C270 66 310 96 360 100" fill="none" stroke="rgba(9,9,11,0.08)" strokeWidth="1" />
            <path d="M0 166 C48 164 94 148 134 120" fill="none" stroke="rgba(9,9,11,0.08)" strokeWidth="1" />
            <path d="M360 166 C312 164 266 148 226 120" fill="none" stroke="rgba(9,9,11,0.08)" strokeWidth="1" />
          </svg>

          {/* Subtle Close Button */}
          <button
            type="button"
            onClick={onClose}
            disabled={primaryLoading}
            aria-label="Close popup"
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-black/[0.08] text-slate-600 hover:text-black flex items-center justify-center shadow-sm transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4 stroke-[2.2]" />
          </button>

          {/* Centered Solid Black Sculptural Icon */}
          <div className="relative z-10">
            <CenterIconSvg illustration={resolvedIllustration} />
          </div>
        </div>

        {/* Text & Full-Width Black Pill CTA */}
        <div className="px-3.5 pt-4 pb-2.5">
          <h3
            id={ariaLabelledBy}
            className="text-[19px] font-bold text-[#09090B] tracking-tight leading-snug"
          >
            {title}
          </h3>
          <div className="text-[13.5px] text-[#52525B] leading-relaxed mt-1.5">
            {description}
          </div>

          {error && (
            <div className="mt-3.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={onPrimary}
            disabled={primaryDisabled || primaryLoading}
            className="w-full mt-5 py-3.5 px-5 rounded-full bg-[#09090B] hover:bg-[#1E1E22] active:scale-[0.99] text-white text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
          >
            {primaryLabel}
          </button>

          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              disabled={secondaryDisabled || primaryLoading}
              className="w-full mt-2 py-2.5 px-5 rounded-full text-slate-500 hover:text-black hover:bg-black/[0.04] text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
