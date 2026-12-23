import React from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SummaryCounts {
  myTasks: number;
  myProjects: number;
  inProgress: number;
  completed: number;
  pending?: number;
}

interface EmployeeSummaryCardsProps {
  counts: SummaryCounts;
}

function formatPillDate(date: Date): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `${weekday}.${day}.${month}`;
}

export const EmployeeSummaryCards: React.FC<EmployeeSummaryCardsProps> = ({ counts }) => {
  const navigate = useNavigate();
  const todayPill = formatPillDate(new Date());
  const activeCount = counts.inProgress + (counts.pending ?? 0);

  // Uniform smooth circular cutout in top-right corner matching floating dark arrow button
  const notchMaskStyle: React.CSSProperties = {
    WebkitMaskImage:
      'radial-gradient(circle 31px at calc(100% - 22px) 22px, transparent 0, transparent 30.5px, #000 31px)',
    maskImage:
      'radial-gradient(circle 31px at calc(100% - 22px) 22px, transparent 0, transparent 30.5px, #000 31px)',
  };

  return (
    <section aria-label="My Work Summary" className="w-full mb-7 select-none">
      {/* Compact Header Row */}
      <div className="flex items-center justify-between gap-3 mb-3 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[17px] font-bold tracking-tight text-slate-900 truncate">
            Projects
          </h2>
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-900/5 border border-slate-200/80 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
            {counts.inProgress} In Progress • {counts.pending ?? 0} Pending
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate('/employee/projects')}
          className="text-xs font-semibold text-black hover:text-slate-600 whitespace-nowrap"
        >
          View All
        </button>
      </div>

      {/* Side-by-Side Concave-Notched Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5">
        {/* Card 1: Purple — Tasks Completed */}
        <div className="group relative cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985]">
          <button
            type="button"
            onClick={() => navigate('/employee/tasks?status=Completed')}
            aria-label="View completed tasks"
            className="absolute top-0 right-0 z-20 w-11 h-11 rounded-full bg-[#1C1D20] hover:bg-black text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
          </button>

          <div
            onClick={() => navigate('/employee/tasks?status=Completed')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/employee/tasks?status=Completed');
              }
            }}
            style={notchMaskStyle}
            className="relative overflow-hidden rounded-[28px] bg-[#A66BFF] p-5 sm:p-6 min-h-[190px] sm:min-h-[215px] flex flex-col justify-between text-white"
          >
            {/* Subtle dashed radial arc decoration (bottom-right) */}
            <svg
              className="absolute -bottom-6 -right-6 w-40 h-40 pointer-events-none opacity-35"
              viewBox="0 0 160 160"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="110" cy="110" r="48" stroke="#1C1D20" strokeWidth="1.5" strokeDasharray="4 6" />
              <circle cx="110" cy="110" r="76" stroke="#1C1D20" strokeWidth="1.5" strokeDasharray="4 6" />
              <path d="M110 110L34 86M110 110L60 40M110 110L98 20" stroke="#1C1D20" strokeWidth="1.2" strokeDasharray="3 6" />
            </svg>

            <div className="relative z-10 pr-10">
              <span className="text-[44px] sm:text-[54px] font-bold tracking-tight leading-none text-white tabular-nums block">
                {counts.completed}
              </span>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-2 mt-4">
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-semibold leading-tight text-white/95">
                  Tasks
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

        {/* Card 2: Acid Lime — Active Projects + Live Date Pill */}
        <div className="group relative cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985]">
          <button
            type="button"
            onClick={() => navigate('/employee/projects')}
            aria-label="View active projects"
            className="absolute top-0 right-0 z-20 w-11 h-11 rounded-full bg-[#1C1D20] hover:bg-black text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
          </button>

          <div
            onClick={() => navigate('/employee/projects')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/employee/projects');
              }
            }}
            style={notchMaskStyle}
            className="relative overflow-hidden rounded-[28px] bg-[#E6FF63] p-5 sm:p-6 min-h-[190px] sm:min-h-[215px] flex flex-col justify-between text-[#111214]"
          >
            <div className="relative z-10 pr-10">
              <span className="text-[44px] sm:text-[54px] font-bold tracking-tight leading-none text-[#111214] tabular-nums block">
                {counts.myProjects}
              </span>
            </div>

            <div className="relative z-10 space-y-2.5 mt-4">
              <p className="text-sm sm:text-base font-semibold leading-tight text-[#111214]">
                Active projects
                <span className="block text-[11px] font-medium text-[#111214]/65 sm:hidden mt-0.5">
                  {activeCount} active task{activeCount === 1 ? '' : 's'}
                </span>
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
