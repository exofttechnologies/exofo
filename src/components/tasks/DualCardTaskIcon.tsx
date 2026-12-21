import React from 'react';

interface DualCardTaskIconProps {
  variant: 'progress' | 'pending' | 'completed' | 'brand';
  className?: string;
}

/**
 * Overlapping twin-card task icon styled after the dual-card reference graphic.
 */
export const DualCardTaskIcon: React.FC<DualCardTaskIconProps> = ({
  variant,
  className = 'w-11 h-11',
}) => {
  const palette = {
    progress: {
      bg: '#0B0C0E1A',
      backCard: 'rgba(11, 12, 14, 0.28)',
      frontCard: '#FFFFFF',
      accent: '#4F46E5',
    },
    pending: {
      bg: '#0B0C0E16',
      backCard: 'rgba(11, 12, 14, 0.24)',
      frontCard: '#FFFFFF',
      accent: '#0B0C0E',
    },
    completed: {
      bg: '#0B0C0E16',
      backCard: 'rgba(11, 12, 14, 0.26)',
      frontCard: '#FFFFFF',
      accent: '#0B0C0E',
    },
    brand: {
      bg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
      backCard: 'rgba(255, 255, 255, 0.42)',
      frontCard: '#FFFFFF',
      accent: '#1D4ED8',
    },
  }[variant];

  return (
    <div
      className={`rounded-[14px] flex items-center justify-center flex-shrink-0 ${className}`}
      style={{ background: palette.bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" fill="none" className="w-7 h-7">
        {/* Back tilted card */}
        <g transform="rotate(-14 16 20)">
          <rect
            x="9"
            y="8.5"
            width="14.5"
            height="21"
            rx="4.5"
            fill={palette.backCard}
          />
        </g>

        {/* Front tilted card */}
        <g transform="rotate(14 24 20)">
          <rect
            x="16.5"
            y="8.5"
            width="14.5"
            height="21"
            rx="4.5"
            fill={palette.frontCard}
          />

          {variant === 'completed' || variant === 'brand' ? (
            <path
              d="M20.2 19.2L22.8 21.8L27.8 16.4"
              stroke={palette.accent}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : variant === 'progress' ? (
            <>
              <rect x="19.8" y="15.5" width="8" height="2.4" rx="1.2" fill={palette.accent} />
              <rect x="19.8" y="20" width="5.5" height="2.4" rx="1.2" fill={palette.accent} opacity="0.45" />
            </>
          ) : null}
        </g>
      </svg>
    </div>
  );
};
