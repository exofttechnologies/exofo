import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Inbox,
  Check,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { taskService, EmployeeTasksSummary } from '../../services/taskService';
import { EmployeeBottomNavigation } from '../../components/employee/EmployeeBottomNavigation';
import { EmployeeTaskOverviewCarousel } from '../../components/employee/EmployeeTaskOverviewCarousel';
import { DualCardTaskIcon } from '../../components/tasks/DualCardTaskIcon';
import { NotificationsModal } from '../../components/NotificationsModal';
import { Employee, Task } from '../../types';

export const EmployeeTasksPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'All';
  const initialSearch = searchParams.get('search') || '';

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [summary, setSummary] = useState<EmployeeTasksSummary>({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);
  const [projectOptions, setProjectOptions] = useState<{ key: string; label: string }[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const hasLoadedSummaryRef = useRef(false);

  useEffect(() => {
    const s = searchParams.get('status');
    if (s && s !== statusFilter) setStatusFilter(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchAssignedTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const activeIdentifier =
        localStorage.getItem('exofo_employee_code') ||
        localStorage.getItem('exofo_employee_id') ||
        localStorage.getItem('exofo_user_email') ||
        '';

      const hasFilter =
        statusFilter !== 'All' ||
        priorityFilter !== 'All' ||
        projectFilter !== 'All' ||
        debouncedSearch.trim() !== '';

      if (hasFilter && hasLoadedSummaryRef.current) {
        const filteredRes = await taskService.getEmployeeTasks(activeIdentifier, {
          status: statusFilter,
          priority: priorityFilter,
          project: projectFilter,
          search: debouncedSearch,
        });
        setEmployee(filteredRes.employee);
        setTasks(filteredRes.tasks);
      } else if (hasFilter) {
        const [filteredRes, fullRes] = await Promise.all([
          taskService.getEmployeeTasks(activeIdentifier, {
            status: statusFilter,
            priority: priorityFilter,
            project: projectFilter,
            search: debouncedSearch,
          }),
          taskService.getEmployeeTasks(activeIdentifier, {}),
        ]);
        hasLoadedSummaryRef.current = true;
        setEmployee(fullRes.employee);
        setSummary(fullRes.summary);
        setAllTasks(fullRes.tasks);
        setTasks(filteredRes.tasks);

        const seen = new Map<string, string>();
        fullRes.tasks.forEach((t) => {
          if (!t.isIndependent && t.projectName) {
            const key = t.projectCode || t.projectId || t.projectName;
            seen.set(key, t.projectName);
          }
        });
        setProjectOptions(Array.from(seen.entries()).map(([key, label]) => ({ key, label })));
      } else {
        const fullRes = await taskService.getEmployeeTasks(activeIdentifier, {});
        hasLoadedSummaryRef.current = true;
        setEmployee(fullRes.employee);
        setSummary(fullRes.summary);
        setAllTasks(fullRes.tasks);
        setTasks(fullRes.tasks);

        const seen = new Map<string, string>();
        fullRes.tasks.forEach((t) => {
          if (!t.isIndependent && t.projectName) {
            const key = t.projectCode || t.projectId || t.projectName;
            seen.set(key, t.projectName);
          }
        });
        setProjectOptions(Array.from(seen.entries()).map(([key, label]) => ({ key, label })));
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load your assigned tasks.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, projectFilter, debouncedSearch]);

  useEffect(() => {
    fetchAssignedTasks();
  }, [fetchAssignedTasks]);

  const handleStatusFilterChange = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    if (nextStatus === 'All') {
      searchParams.delete('status');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ status: nextStatus });
    }
  };

  const toggleStatusFilter = (status: string) => {
    handleStatusFilterChange(statusFilter === status ? 'All' : status);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setPriorityFilter('All');
    setProjectFilter('All');
    handleStatusFilterChange('All');
  };

  const hasActiveFilters =
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    projectFilter !== 'All' ||
    debouncedSearch.trim() !== '';

  const getPriorityClasses = (priority: Task['priority']) => {
    switch (priority) {
      case 'High':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Low':
      default:
        return 'bg-sky-50 text-black border-sky-200';
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F5F8FF] text-slate-900 antialiased overflow-x-clip">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] pb-[calc(env(safe-area-inset-bottom,0px)+7rem)] space-y-6 sm:space-y-7">
        {/* 1. Header + Search + Filters */}
        <header className="space-y-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              My Tasks
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
              Manage and monitor your ongoing tasks.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks by name, ID, or project..."
                className="w-full h-11 pl-11 pr-9 rounded-2xl bg-white/85 border border-white/90 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 focus:ring-2 focus:ring-slate-900/10 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFiltersExpanded((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 h-11 px-4 rounded-2xl border text-xs font-bold transition-all flex-shrink-0 ${
                isFiltersExpanded || hasActiveFilters
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white/85 text-slate-700 border-white/90 hover:bg-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
            </button>
          </div>

          {isFiltersExpanded && (
            <div className="glass-surface rounded-[22px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={statusFilter}
                onChange={(e) => handleStatusFilterChange(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white/90 border border-slate-200/80 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white/90 border border-slate-200/80 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="All">All Priorities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <div className="flex items-center gap-2 min-w-0">
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-white/90 border border-slate-200/80 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="All">All Projects</option>
                  {projectOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    title="Reset filters"
                    className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span className="break-words min-w-0">{error}</span>
            </div>
            <button
              onClick={fetchAssignedTasks}
              className="px-3 py-1 bg-white rounded-xl border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 flex items-center gap-1 flex-shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* 2. Recent Activity Bento Grid (Exact Match to Admin Tasks) */}
        <section aria-label="Task Summary">
          <div className="flex items-center justify-between mb-3.5 px-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => handleStatusFilterChange('All')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              See More
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
            {/* Left Tall Card: In Progress (Periwinkle) */}
            <div
              onClick={() => toggleStatusFilter('In Progress')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleStatusFilter('In Progress');
                }
              }}
              className={`bento-cut-corner rounded-[24px] p-4 sm:p-6 bg-[#9B9BF5] text-[#0B0C0E] flex flex-col justify-between min-h-[210px] sm:min-h-[240px] cursor-pointer select-none transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${
                statusFilter === 'In Progress' ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-[#F5F8FF]' : ''
              }`}
            >
              <DualCardTaskIcon variant="progress" className="w-11 h-11 sm:w-12 sm:h-12" />

              <div className="mt-6">
                <h3 className="text-base sm:text-xl font-extrabold leading-tight tracking-tight">
                  Task in Progress
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-[#0B0C0E]/70 mt-1 tabular-nums">
                  {summary.inProgress} {summary.inProgress === 1 ? 'Task' : 'Tasks'}
                </p>
              </div>
            </div>

            {/* Right Stacked Column: Acid Lime + Cyan */}
            <div className="flex flex-col gap-3.5 sm:gap-4">
              <div
                onClick={() => toggleStatusFilter('Pending')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleStatusFilter('Pending');
                  }
                }}
                className={`bento-cut-corner flex-1 rounded-[24px] p-4 sm:p-5 bg-[#E2FF5E] text-[#0B0C0E] flex flex-col justify-between min-h-[98px] sm:min-h-[112px] cursor-pointer select-none transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${
                  statusFilter === 'Pending' ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-[#F5F8FF]' : ''
                }`}
              >
                <DualCardTaskIcon variant="pending" className="w-10 h-10 sm:w-11 sm:h-11" />

                <div className="mt-3">
                  <h3 className="text-sm sm:text-base font-extrabold leading-tight tracking-tight">
                    Pending Tasks
                  </h3>
                  <p className="text-[11px] sm:text-xs font-semibold text-[#0B0C0E]/70 mt-0.5 tabular-nums">
                    {summary.pending} {summary.pending === 1 ? 'Task' : 'Tasks'}
                  </p>
                </div>
              </div>

              <div
                onClick={() => toggleStatusFilter('Completed')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleStatusFilter('Completed');
                  }
                }}
                className={`bento-cut-corner flex-1 rounded-[24px] p-4 sm:p-5 bg-[#47D5EE] text-[#0B0C0E] flex flex-col justify-between min-h-[98px] sm:min-h-[112px] cursor-pointer select-none transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${
                  statusFilter === 'Completed' ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-[#F5F8FF]' : ''
                }`}
              >
                <DualCardTaskIcon variant="completed" className="w-10 h-10 sm:w-11 sm:h-11" />

                <div className="mt-3">
                  <h3 className="text-sm sm:text-base font-extrabold leading-tight tracking-tight">
                    Completed Tasks
                  </h3>
                  <p className="text-[11px] sm:text-xs font-semibold text-[#0B0C0E]/70 mt-0.5 tabular-nums">
                    {summary.completed} {summary.completed === 1 ? 'Task' : 'Tasks'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Landscape Task Overview Dark Auto-Scroll Carousel */}
        {employee && (
          <EmployeeTaskOverviewCarousel tasks={allTasks} employee={employee} />
        )}

        {/* 4. Frosted Glass Task List */}
        <section aria-label="Task List">
          <div className="flex items-center justify-between mb-3.5 px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                {statusFilter === 'All' ? 'Task List' : `${statusFilter} Tasks`}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-bold tabular-nums">
                {tasks.length}
              </span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-slate-900 hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[...Array(3)].map((_, idx) => (
                <div key={idx} className="h-20 rounded-[22px] bg-white/60 border border-white/80" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="glass-surface rounded-[24px] border border-dashed border-slate-300/80 p-10 sm:p-12 text-center">
              <Inbox className="w-11 h-11 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 mb-1">No Tasks Found</h3>
              <p className="text-xs text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting your search or filter selection.'
                  : 'Tasks assigned to you will appear here.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => {
                const isCompleted = task.status === 'Completed';
                const targetId = task.id || task.taskId;
                const progress = Math.min(100, Math.max(0, Math.round(task.progress ?? 0)));

                return (
                  <article
                    key={targetId}
                    onClick={() => navigate(`/employee/tasks/${targetId}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/employee/tasks/${targetId}`);
                      }
                    }}
                    className="group rounded-[22px] bg-white/80 hover:bg-white border border-white/90 hover:border-slate-300/80 px-4 py-4 sm:px-6 transition-all cursor-pointer select-none flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={`text-sm sm:text-base font-bold tracking-tight truncate ${
                            isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.taskName}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${getPriorityClasses(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium flex-wrap">
                        <span className="truncate">
                          {task.projectName || (task.isIndependent ? 'Independent Task' : 'General')}
                        </span>
                        {task.dueDate && (
                          <>
                            <span>•</span>
                            <span className="whitespace-nowrap">Due {task.dueDate}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 max-w-xs pt-0.5">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${progress}%`,
                              background: isCompleted
                                ? '#10B981'
                                : 'linear-gradient(90deg, #9B9BF5 0%, #47D5EE 100%)',
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-600 tabular-nums w-8 text-right">
                          {progress}%
                        </span>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-[7px] flex items-center justify-center flex-shrink-0 border ${
                        isCompleted
                          ? 'bg-slate-900 border-slate-900 text-[#E2FF5E]'
                          : 'bg-white/80 border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <EmployeeBottomNavigation />

      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </div>
  );
};
