import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Employee, Task } from '../../types';
import { getInitials } from '../../services/mockStore';

const AVATAR_TONES = [
  'from-[#3B4252] to-[#1E242E]',
  'from-[#475569] to-[#27303F]',
  'from-[#3F4A5C] to-[#222832]',
  'from-[#4B5563] to-[#262B33]',
];

const AUTO_SCROLL_INTERVAL_MS = 4000;

function formatShortDueDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getTaskProgress(task: Task): number {
  if (typeof task.progress === 'number') {
    return Math.min(100, Math.max(0, Math.round(task.progress)));
  }
  return task.status === 'Completed' ? 100 : task.status === 'In Progress' ? 50 : 0;
}

const CARD_SURFACE_STYLE: React.CSSProperties = {
  background:
    'radial-gradient(110% 95% at 10% 0%, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0) 48%), radial-gradient(90% 80% at 95% 100%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 52%), linear-gradient(160deg, #343638 0%, #222325 46%, #1A1B1D 80%, #242628 100%)',
  boxShadow:
    'inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(255, 255, 255, 0.05)',
};

const StarburstIcon: React.FC = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className="w-5 h-5 text-white/95 flex-shrink-0"
  >
    <path
      d="M12 2.5V6.8M12 17.2V21.5M2.5 12H6.8M17.2 12H21.5M5.28 5.28L8.32 8.32M15.68 15.68L18.72 18.72M18.72 5.28L15.68 8.32M8.32 15.68L5.28 18.72"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

interface EmployeeTaskOverviewCarouselProps {
  tasks: Task[];
  employee: Employee;
  selectedDateLabel?: string;
}

export const EmployeeTaskOverviewCarousel: React.FC<EmployeeTaskOverviewCarouselProps> = ({
  tasks,
  employee,
  selectedDateLabel,
}) => {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const totalSlides = tasks.length;

  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [totalSlides]);

  const scrollToSlide = (index: number) => {
    const container = trackRef.current;
    if (!container) return;
    const child = container.children[index] as HTMLElement | undefined;
    if (!child) return;
    container.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
  };

  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        scrollToSlide(next);
        return next;
      });
    }, AUTO_SCROLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [totalSlides, isPaused]);

  const handleScroll = () => {
    const container = trackRef.current;
    if (!container || container.children.length === 0) return;
    const scrollLeft = container.scrollLeft;
    let closestIndex = 0;
    let closestDist = Infinity;
    for (let i = 0; i < container.children.length; i += 1) {
      const child = container.children[i] as HTMLElement;
      const dist = Math.abs(child.offsetLeft - scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIndex = i;
      }
    }
    if (closestIndex !== activeIndex) setActiveIndex(closestIndex);
  };

  const handleStep = (direction: -1 | 1) => {
    if (totalSlides <= 1) return;
    const next = (activeIndex + direction + totalSlides) % totalSlides;
    setActiveIndex(next);
    scrollToSlide(next);
  };

  const empInitials = employee.initials || getInitials(employee.name || 'EM');

  return (
    <section
      aria-label="Task Overview"
      className="w-full mb-7"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Header Row with Controls */}
      <div className="flex items-center justify-between gap-3 mb-3 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[17px] font-bold tracking-tight text-slate-900 truncate">
            Task Overview
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold tabular-nums flex-shrink-0">
            {tasks.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous task"
                className="w-7 h-7 rounded-full border bg-white border-slate-200 text-slate-600 hover:text-black hover:border-slate-300 flex items-center justify-center transition-all active:scale-95 shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next task"
                className="w-7 h-7 rounded-full border bg-white border-slate-200 text-slate-600 hover:text-black hover:border-slate-300 flex items-center justify-center transition-all active:scale-95 shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => navigate('/employee/tasks')}
            className="ml-1 text-xs font-semibold text-black hover:text-slate-600 whitespace-nowrap"
          >
            View All
          </button>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div
          onClick={() => navigate('/employee/tasks')}
          role="button"
          tabIndex={0}
          className="group relative w-full overflow-hidden rounded-[28px] px-5 py-4 sm:px-7 sm:py-5 text-white cursor-pointer select-none border border-white/10"
          style={CARD_SURFACE_STYLE}
        >
          <div className="flex items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <StarburstIcon />
              <h3 className="text-base sm:text-lg font-medium tracking-tight text-white truncate">
                {selectedDateLabel ? `No tasks on ${selectedDateLabel}` : 'Task Progress'}
              </h3>
            </div>
            <div className="flex items-baseline gap-0.5 flex-shrink-0">
              <span className="text-[28px] sm:text-[34px] font-medium leading-none text-white tabular-nums">0</span>
              <span className="text-[20px] sm:text-[24px] leading-none text-white/35">%</span>
            </div>
          </div>

          <div className="relative h-9 sm:h-10 w-full rounded-full bg-white/[0.2] flex items-center mb-3.5">
            <span className="ml-auto pr-4 text-[11px] sm:text-xs font-medium text-white/80">
              All caught up
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-white/50 truncate">
              Open Tasks to review your full schedule
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/employee/tasks');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-white whitespace-nowrap border border-white/25 flex-shrink-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 48%, rgba(255,255,255,0.09) 100%)',
              }}
            >
              <span>More details</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2]" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 no-scrollbar"
          >
            {tasks.map((task, idx) => {
              const progress = getTaskProgress(task);
              const targetId = task.taskId || task.id;
              const dueLabel = task.dueDate
                ? `Due ${formatShortDueDate(task.dueDate)}`
                : task.status === 'Completed'
                ? 'Completed'
                : 'No due date';

              return (
                <article
                  key={targetId || idx}
                  onClick={() => navigate(`/employee/tasks/${targetId}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/employee/tasks/${targetId}`);
                    }
                  }}
                  className={`group relative overflow-hidden rounded-[28px] px-5 py-4 sm:px-7 sm:py-5 text-white cursor-pointer select-none border border-white/10 snap-start flex-shrink-0 transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.995] ${
                    totalSlides === 1
                      ? 'w-full'
                      : 'w-[92%] sm:w-[82%] md:w-[68%] lg:w-[58%] xl:w-[52%]'
                  }`}
                  style={CARD_SURFACE_STYLE}
                >
                  {/* Top Row */}
                  <div className="flex items-center justify-between gap-3 mb-3.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <StarburstIcon />
                      <h3 className="text-[15px] sm:text-lg font-medium tracking-tight text-white truncate">
                        {task.taskName}
                      </h3>
                      <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full border border-white/15 bg-white/[0.05] text-[11px] font-medium text-white/65 whitespace-nowrap flex-shrink-0">
                        {task.taskId} • {task.status}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-0.5 flex-shrink-0">
                      <span className="text-[28px] sm:text-[34px] font-medium tracking-tight leading-none text-white tabular-nums">
                        {progress}
                      </span>
                      <span className="text-[20px] sm:text-[24px] font-normal leading-none text-white/35">
                        %
                      </span>
                    </div>
                  </div>

                  {/* Mobile status pill */}
                  <div className="flex sm:hidden items-center gap-2 -mt-2 mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-white/15 bg-white/[0.05] text-[10px] font-medium text-white/65 whitespace-nowrap">
                      {task.taskId} • {task.status}
                    </span>
                  </div>

                  {/* Glowing Gradient Pill Progress Bar */}
                  <div className="relative h-9 sm:h-10 w-full rounded-full bg-white/[0.22] flex items-center mb-4">
                    {progress > 0 && (
                      <div
                        className="absolute left-0 top-0 bottom-0 rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${Math.max(progress, 10)}%`,
                          background:
                            'linear-gradient(90deg, #C7FF5A 0%, #86FFD0 55%, #76F7EA 100%)',
                          boxShadow:
                            '0 0 20px rgba(118, 247, 234, 0.55), 0 0 8px rgba(199, 255, 90, 0.35)',
                        }}
                      />
                    )}

                    <span
                      className={`relative z-10 ml-auto pr-4 text-[11px] sm:text-xs font-medium whitespace-nowrap ${
                        progress >= 82 ? 'text-slate-900/80' : 'text-white/90'
                      }`}
                    >
                      {dueLabel}
                    </span>
                  </div>

                  {/* Bottom Row */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {employee.avatar ? (
                        <img
                          src={employee.avatar}
                          alt={employee.name}
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] object-cover border border-white/15 shadow-sm flex-shrink-0"
                        />
                      ) : (
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] bg-gradient-to-br ${
                            AVATAR_TONES[idx % AVATAR_TONES.length]
                          } border border-white/15 shadow-sm flex items-center justify-center text-xs font-bold text-white/95 flex-shrink-0`}
                        >
                          {empInitials}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white/90 truncate">
                          {employee.name}
                        </p>
                        <p className="text-[10px] sm:text-[11px] font-medium text-white/50 truncate">
                          {task.projectName || (task.isIndependent ? 'Independent Task' : 'General')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/employee/tasks/${targetId}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-[11px] sm:text-xs font-medium text-white whitespace-nowrap border border-white/25 transition-all duration-200 hover:border-white/45 group-hover:scale-[1.02] active:scale-95 flex-shrink-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 48%, rgba(255,255,255,0.09) 100%)',
                        boxShadow:
                          'inset 0 1px 1px rgba(255,255,255,0.28), 0 6px 16px rgba(0,0,0,0.35)',
                      }}
                    >
                      <span>More details</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2] transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {totalSlides > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-2" role="tablist" aria-label="Task slides">
              {tasks.map((task, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={task.id || task.taskId || idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`View task ${idx + 1}: ${task.taskName}`}
                    onClick={() => {
                      setActiveIndex(idx);
                      scrollToSlide(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive ? 'w-6 bg-slate-900' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
};
