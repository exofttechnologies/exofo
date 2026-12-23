import React, { useEffect, useState } from 'react';
import { Bell, Search, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Employee } from '../../types';

const HERO_THEME_COLOR = '#2B2D30';
const DEFAULT_THEME_COLOR = '#F5F8FF';

interface EmployeeHeroSectionProps {
  employee: Employee | null;
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onOpenProfile?: () => void;
}

export const EmployeeHeroSection: React.FC<EmployeeHeroSectionProps> = ({
  employee,
  unreadCount = 0,
  onOpenNotifications,
  onOpenProfile,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    const previousColor = meta.content;
    meta.content = HERO_THEME_COLOR;

    return () => {
      if (meta) {
        meta.content = previousColor && previousColor !== HERO_THEME_COLOR
          ? previousColor
          : DEFAULT_THEME_COLOR;
      }
    };
  }, []);

  const userName = employee?.name || localStorage.getItem('exofo_user_name') || 'Team Member';
  const userInitials =
    employee?.initials ||
    userName
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ||
    'EM';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/employee/tasks?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/employee/tasks');
    }
  };

  return (
    <section
      className="relative -mx-4 sm:-mx-6 lg:mx-0 mb-5 sm:mb-6 select-none"
      aria-label="Employee Welcome Header"
    >
      {/* Mobile status-bar safe-area fill so time & battery sit on hero color even while scrolling */}
      <div
        className="fixed top-0 inset-x-0 z-40 pointer-events-none lg:hidden"
        style={{
          height: 'env(safe-area-inset-top, 0px)',
          background: 'linear-gradient(90deg, #2B2D30 0%, #1F2022 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top overscroll backdrop for iOS rubber-band pull-down above hero */}
      <div
        className="absolute -top-48 inset-x-0 h-48 pointer-events-none lg:hidden"
        style={{
          background: 'linear-gradient(90deg, #2B2D30 0%, #1F2022 100%)',
        }}
        aria-hidden="true"
      />

      {/* Full-bleed Matte Black Header Container with Flowing Contour Waves */}
      <div
        className="relative overflow-hidden rounded-b-[32px] lg:rounded-[32px] px-5 pt-[calc(env(safe-area-inset-top,0px)+1.75rem)] pb-12 sm:px-7 sm:pt-[calc(env(safe-area-inset-top,0px)+2rem)] sm:pb-14 lg:pt-8 lg:mt-6 text-white border-0 border-b border-white/[0.08] lg:border"
        style={{
          background:
            'linear-gradient(155deg, #2B2D30 0%, #1C1D1F 55%, #121315 100%)',
        }}
      >
        {/* Flowing delicate silk/contour wave lines */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {[0, 10, 20, 30, 40, 50, 60].map((offset, idx) => (
            <path
              key={idx}
              d={`M ${-20 + offset * 0.4} ${210 - offset * 0.7} C ${110 + offset * 1.1} ${130 - offset * 1.3}, ${210 + offset * 0.8} ${10 + offset * 0.6}, ${330 + offset * 0.7} ${105 - offset * 0.4} C ${425 + offset * 0.6} ${178 - offset * 0.6}, ${510 + offset * 0.3} ${150 - offset * 1.1}, 640 ${45 + offset * 1.1}`}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.95"
            />
          ))}
        </svg>

        {/* Subtle ambient radial highlight */}
        <div
          className="absolute -top-16 right-8 w-56 h-56 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 70%)',
          }}
          aria-hidden="true"
        />

        {/* Content Row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-extrabold text-white tracking-tight truncate">
              Hey {userName} !
            </p>
          </div>

          {/* Right Notification Bell & Profile Avatar */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="View notifications"
                className="relative w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/90 transition-all active:scale-95"
              >
                <Bell className="w-4 h-4 stroke-[2.2]" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#E2FF5E] ring-2 ring-[#1C1D1F]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => (onOpenProfile ? onOpenProfile() : navigate('/employee/profile'))}
              aria-label="Open profile"
              className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white text-slate-900 flex items-center justify-center font-extrabold text-sm sm:text-base ring-2 ring-white/25 hover:scale-105 active:scale-95 transition-all flex-shrink-0"
            >
              {employee?.avatar ? (
                <img
                  src={employee.avatar}
                  alt={userName}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                userInitials
              )}
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#1C1D1F] border-2 border-white flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E2FF5E]" />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Overlapping Crisp White Search Pill */}
      <form
        onSubmit={handleSearchSubmit}
        className="relative z-20 -mt-7 mx-4 sm:mx-7 rounded-[20px] bg-white border border-slate-200/80 pl-4 pr-2 py-2 flex items-center gap-3 shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
      >
        <Search className="w-5 h-5 text-slate-400 stroke-[2] flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks or projects..."
          aria-label="Search tasks or projects"
          className="flex-1 min-w-0 bg-transparent text-base sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => navigate('/employee/tasks')}
          aria-label="Filter tasks"
          className="w-10 h-10 rounded-[14px] bg-[#1E1F22] hover:bg-[#303236] text-white flex items-center justify-center transition-all active:scale-95 flex-shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4 stroke-[2.2]" />
        </button>
      </form>
    </section>
  );
};
