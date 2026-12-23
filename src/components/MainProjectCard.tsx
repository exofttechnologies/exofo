import React, { useState, useEffect } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { projectService } from '../services/projectService';
import { Project } from '../types';

interface MainProjectCardProps {
  onFilterStatus?: (status: string) => void;
  onSelectAll?: () => void;
  showHeader?: boolean;
  activeFilter?: string;
  projects?: Project[];
}

function formatPillDate(date: Date): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `${weekday}.${day}.${month}`;
}

export const MainProjectCard: React.FC<MainProjectCardProps> = ({
  onFilterStatus,
  onSelectAll,
  showHeader = true,
  activeFilter,
  projects: providedProjects,
}) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalActive: 0,
    inProgress: 0,
    completed: 0,
    onHold: 0,
  });

  useEffect(() => {
    const compute = (projects: Project[]) => {
      const inProgress = projects.filter((p) => p.status === 'In Progress').length;
      const completed = projects.filter((p) => p.status === 'Completed').length;
      const onHold = projects.filter((p) => p.status === 'On Hold').length;
      const totalActive = projects.filter((p) => p.status !== 'Archived').length;
      setStats({
        totalActive,
        inProgress,
        completed,
        onHold,
      });
    };

    if (providedProjects) {
      compute(providedProjects);
      return;
    }

    projectService
      .getAllProjects()
      .then(compute)
      .catch(() => {});
  }, [providedProjects]);

  const handleNavigate = (status?: string) => {
    if (status && onFilterStatus) {
      onFilterStatus(status);
    } else if (status) {
      navigate(`/projects?status=${encodeURIComponent(status)}`);
    } else if (onSelectAll) {
      onSelectAll();
    } else {
      navigate('/projects');
    }
  };

  const todayPill = formatPillDate(new Date());

  // Uniform smooth circular cutout in top-right corner matching floating dark arrow button
  const notchMaskStyle: React.CSSProperties = {
    WebkitMaskImage:
      'radial-gradient(circle 31px at calc(100% - 22px) 22px, transparent 0, transparent 30.5px, #000 31px)',
    maskImage:
      'radial-gradient(circle 31px at calc(100% - 22px) 22px, transparent 0, transparent 30.5px, #000 31px)',
  };

  return (
    <section aria-label="Projects Summary" className="w-full select-none">
      {/* Compact Header Row */}
      {showHeader && (
        <div className="flex items-center justify-between gap-3 mb-3 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-[17px] font-bold tracking-tight text-slate-900 truncate">
              Projects
            </h3>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-900/5 border border-slate-200/80 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
              {stats.inProgress} In Progress • {stats.onHold} On Hold
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate()}
            className="text-xs font-semibold text-slate-900 hover:text-slate-600 whitespace-nowrap"
          >
            View All
          </button>
        </div>
      )}

      {/* Side-by-Side Concave-Notched Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5">
        {/* ------------------------------------------------------------------
            Card 1: Purple — Projects Completed
            ------------------------------------------------------------------ */}
        <div className="group relative cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985]">
          {/* Floating Dark Arrow Button nestled in top-right notch */}
          <button
            type="button"
            onClick={() => handleNavigate('Completed')}
            aria-label="View completed projects"
            className="absolute top-0 right-0 z-20 w-11 h-11 rounded-full bg-[#1C1D20] hover:bg-black text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
          </button>

          {/* Notched Purple Card Body */}
          <div
            onClick={() => handleNavigate('Completed')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNavigate('Completed');
              }
            }}
            style={notchMaskStyle}
            className={`relative overflow-hidden rounded-[28px] bg-[#A66BFF] p-5 sm:p-6 min-h-[190px] sm:min-h-[215px] flex flex-col justify-between text-white ${
              activeFilter === 'Completed' ? 'ring-2 ring-slate-900' : ''
            }`}
          >
            {/* Subtle dashed radial arc decoration (bottom-right) */}
            <svg
              className="absolute -bottom-6 -right-6 w-40 h-40 pointer-events-none opacity-35"
              viewBox="0 0 160 160"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="110"
                cy="110"
                r="48"
                stroke="#1C1D20"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
              <circle
                cx="110"
                cy="110"
                r="76"
                stroke="#1C1D20"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
              <path
                d="M110 110L34 86M110 110L60 40M110 110L98 20"
                stroke="#1C1D20"
                strokeWidth="1.2"
                strokeDasharray="3 6"
              />
            </svg>

            {/* Big Metric */}
            <div className="relative z-10 pr-10">
              <span className="text-[44px] sm:text-[54px] font-bold tracking-tight leading-none text-white tabular-nums block">
                {stats.completed}
              </span>
            </div>

            {/* Label + Checkmark Badge */}
            <div className="relative z-10 flex items-end justify-between gap-2 mt-4">
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-semibold leading-tight text-white/95">
                  Projects
                  <br />
                  Completed
                </p>
              </div>

              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1C1D20] text-white flex items-center justify-center flex-shrink-0">
                <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8]" />
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
            Card 2: Acid Lime — Active Projects + Live Date Pill
            ------------------------------------------------------------------ */}
        <div className="group relative cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985]">
          {/* Floating Dark Arrow Button nestled in top-right notch */}
          <button
            type="button"
            onClick={() => handleNavigate()}
            aria-label="View active projects"
            className="absolute top-0 right-0 z-20 w-11 h-11 rounded-full bg-[#1C1D20] hover:bg-black text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
          </button>

          {/* Notched Acid-Lime Card Body */}
          <div
            onClick={() => handleNavigate()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNavigate();
              }
            }}
            style={notchMaskStyle}
            className={`relative overflow-hidden rounded-[28px] bg-[#E6FF63] p-5 sm:p-6 min-h-[190px] sm:min-h-[215px] flex flex-col justify-between text-[#111214] ${
              activeFilter === 'All' ? 'ring-2 ring-slate-900' : ''
            }`}
          >
            {/* Big Metric */}
            <div className="relative z-10 pr-10">
              <span className="text-[44px] sm:text-[54px] font-bold tracking-tight leading-none text-[#111214] tabular-nums block">
                {stats.totalActive}
              </span>
            </div>

            {/* Label + Black Date Pill */}
            <div className="relative z-10 space-y-2.5 mt-4">
              <p className="text-sm sm:text-base font-semibold leading-tight text-[#111214]">
                Active projects
              </p>

              <div className="w-full py-2.5 px-3 rounded-full bg-[#1C1D20] text-white text-center text-[11px] sm:text-xs font-extrabold tracking-wider whitespace-nowrap truncate">
                {todayPill}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
