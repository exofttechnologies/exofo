import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  Inbox,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Project, Task } from '../types';
import { taskService } from '../services/taskService';
import { projectService } from '../services/projectService';
import { employeeService } from '../services/employeeService';
import { TaskOverviewCard } from '../components/TaskOverviewCard';
import { DualCardTaskIcon } from '../components/tasks/DualCardTaskIcon';
import { NotificationsModal } from '../components/NotificationsModal';
import { ProfileDrawer } from '../components/ProfileDrawer';

export const TasksPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialProjectId = searchParams.get('projectId') || 'All';

  // State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [employeeFilter, setEmployeeFilter] = useState<string>('All');
  const [projectFilter, setProjectFilter] = useState<string>(initialProjectId);
  const [isFiltersExpanded, setIsFiltersExpanded] = useState<boolean>(false);
  const [overviewKey, setOverviewKey] = useState(0);

  const [availableEmployees, setAvailableEmployees] = useState<any[]>([]);
  const [availableProjects, setAvailableProjects] = useState<Project[]>([]);

  // Modals
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Sync URL ?projectId= changes into filter state
  useEffect(() => {
    const paramProj = searchParams.get('projectId');
    if (paramProj && paramProj !== projectFilter) {
      setProjectFilter(paramProj);
    }
  }, [searchParams]);

  useEffect(() => {
    employeeService.getEmployees().then(setAvailableEmployees).catch(() => {});
    projectService.getAllProjects().then(setAvailableProjects).catch(() => {});
  }, []);

  // Debounce search input to avoid firing API calls on every keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  // Load filtered + summary tasks
  const loadTasks = async () => {
    try {
      setLoading(true);
      const baseProject = projectFilter !== 'All' ? projectFilter : undefined;
      const needsSeparateSummary =
        statusFilter !== 'All' ||
        priorityFilter !== 'All' ||
        employeeFilter !== 'All' ||
        debouncedSearch.trim() !== '';

      if (needsSeparateSummary) {
        const [filtered, scopedAll] = await Promise.all([
          taskService.getTasks({
            status: statusFilter,
            priority: priorityFilter,
            assignedEmployeeId: employeeFilter !== 'All' ? employeeFilter : undefined,
            projectId: baseProject,
            search: debouncedSearch,
          }),
          taskService.getTasks(baseProject ? { projectId: baseProject } : undefined),
        ]);
        setTasks(filtered);
        setAllTasks(scopedAll);
      } else {
        const scopedAll = await taskService.getTasks(baseProject ? { projectId: baseProject } : undefined);
        setTasks(scopedAll);
        setAllTasks(scopedAll);
      }
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [statusFilter, priorityFilter, employeeFilter, projectFilter, debouncedSearch]);

  const activeProject =
    projectFilter !== 'All'
      ? availableProjects.find((p) => p.id === projectFilter || p.projectCode === projectFilter) || null
      : null;

  const inProgressCount = allTasks.filter((t) => t.status === 'In Progress').length;
  const pendingCount = allTasks.filter((t) => t.status === 'Pending').length;
  const completedCount = allTasks.filter((t) => t.status === 'Completed').length;

  const hasActiveFilters =
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    employeeFilter !== 'All' ||
    projectFilter !== 'All' ||
    search.trim() !== '';

  const handleResetFilters = () => {
    setStatusFilter('All');
    setPriorityFilter('All');
    setEmployeeFilter('All');
    setProjectFilter('All');
    setSearch('');
    if (searchParams.has('projectId')) {
      setSearchParams({});
    }
  };

  const handleProjectFilterChange = (nextProjectId: string) => {
    setProjectFilter(nextProjectId);
    if (nextProjectId === 'All') {
      setSearchParams({});
    } else {
      setSearchParams({ projectId: nextProjectId });
    }
  };

  const toggleStatusFilter = (status: string) => {
    setStatusFilter((prev) => (prev === status ? 'All' : status));
  };

  const handleToggleComplete = async (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    const isCompleted = task.status === 'Completed';
    const nextStatus = isCompleted ? 'In Progress' : 'Completed';
    const nextProgress = isCompleted ? 50 : 100;

    try {
      await taskService.updateTask(task.taskId || task.id, {
        status: nextStatus,
        progress: nextProgress,
      });
      await loadTasks();
      setOverviewKey((k) => k + 1);
    } catch (err) {
      console.error('Failed to toggle task status:', err);
    }
  };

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
    <div className="w-full pb-32 space-y-6 sm:space-y-7">
      {/* 1. Header Bar */}
      <header className="space-y-4">
        {activeProject && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/projects/${activeProject.id}`)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-950 px-3.5 py-1.5 rounded-full bg-white/80 border border-white/90 shadow-2xs transition-all active:scale-95"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Back to {activeProject.name}</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold">
              <span>{activeProject.projectCode}</span>
              <button
                type="button"
                onClick={() => handleProjectFilterChange('All')}
                aria-label="Clear project filter"
                className="text-white/70 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {activeProject ? `${activeProject.name} Tasks` : 'Tasks'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
              {activeProject
                ? 'Track current task progress for this project.'
                : 'Manage and monitor your ongoing tasks.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate(activeProject ? `/tasks/create?projectId=${activeProject.id}` : '/tasks/create')
              }
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all active:scale-95 whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create Task</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              aria-label="Notifications"
              className="lg:hidden w-10 h-10 rounded-full bg-white/85 border border-white/90 flex items-center justify-center text-slate-700 hover:text-slate-900 active:scale-95 transition-all"
            >
              <Bell className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              aria-label="Profile menu"
              className="lg:hidden w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs active:scale-95 transition-all"
            >
              {(localStorage.getItem('exofo_user_name') || 'AD').substring(0, 2).toUpperCase()}
            </button>
          </div>
        </div>

        {/* Frosted Glass Search + Filter Trigger */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by name, ID, or project..."
              className="w-full pl-11 pr-9 py-3 rounded-2xl bg-white/75 border border-white/90 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 focus:ring-2 focus:ring-slate-900/10 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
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
            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl border text-xs font-bold transition-all flex-shrink-0 ${
              isFiltersExpanded || hasActiveFilters
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white/75 text-slate-700 border-white/90 hover:bg-white'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>

        {/* Expandable Frosted Glass Filters Drawer */}
        {isFiltersExpanded && (
          <div className="glass-surface rounded-[22px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 border border-slate-200/80 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 border border-slate-200/80 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 border border-slate-200/80 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              <option value="All">All Employees</option>
              {availableEmployees.map((emp) => (
                <option key={emp.id} value={emp.employeeId || emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                value={projectFilter}
                onChange={(e) => handleProjectFilterChange(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/90 border border-slate-200/80 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="All">All Projects</option>
                {availableProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Reset filters"
                  className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Recent Activity Bento Grid (Chamfered Cards + Overlapping Twin-Card Icons) */}
      <section aria-label="Task Summary">
        <div className="flex items-center justify-between mb-3.5 px-1">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            Recent Activity
          </h2>
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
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
                {inProgressCount} {inProgressCount === 1 ? 'Task' : 'Tasks'}
              </p>
            </div>
          </div>

          {/* Right Stacked Column: Acid Lime + Cyan */}
          <div className="flex flex-col gap-3.5 sm:gap-4">
            {/* Top-Right Card: Pending (Acid Lime) */}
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
                  {pendingCount} {pendingCount === 1 ? 'Task' : 'Tasks'}
                </p>
              </div>
            </div>

            {/* Bottom-Right Card: Completed (Bright Cyan) */}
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
                  {completedCount} {completedCount === 1 ? 'Task' : 'Tasks'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Landscape Task Overview Auto-Scroll Card */}
      <TaskOverviewCard
        key={`${projectFilter}-${overviewKey}`}
        variant="light"
        projectId={projectFilter !== 'All' ? projectFilter : undefined}
      />

      {/* 4. Frosted Glass Task List */}
      <section aria-label="All Tasks">
        <div className="flex items-center justify-between mb-3.5 px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              {statusFilter === 'All' ? 'Task List' : `${statusFilter} Tasks`}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-bold tabular-nums">
              {tasks.length}
            </span>
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-slate-900 hover:underline"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/tasks/create')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              + Add Task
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
            <p className="text-xs text-slate-500 mb-5">
              {hasActiveFilters
                ? 'Try adjusting your search or filter selection.'
                : 'Create your first task to start tracking progress.'}
            </p>
            <button
              type="button"
              onClick={() =>
                navigate(activeProject ? `/tasks/create?projectId=${activeProject.id}` : '/tasks/create')
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create First Task</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => {
              const isCompleted = task.status === 'Completed';
              const targetId = task.taskId || task.id;
              const progress = Math.min(100, Math.max(0, Math.round(task.progress ?? 0)));

              return (
                <article
                  key={task.id || task.taskId}
                  onClick={() => navigate(`/tasks/${targetId}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/tasks/${targetId}`);
                    }
                  }}
                  className="group rounded-[22px] bg-white/75 hover:bg-white/95 border border-white/90 hover:border-slate-300/80 px-4 py-4 sm:px-6 sm:py-4.5 transition-all cursor-pointer select-none flex items-center justify-between gap-4"
                >
                  {/* Left: Title + Metadata + Mini Progress */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`text-sm sm:text-base font-bold tracking-tight truncate transition-colors ${
                          isCompleted
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 group-hover:text-slate-700'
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
                      {((task.assignedEmployees && task.assignedEmployees.length > 0) || task.assignedEmployeeName) && (
                        <>
                          <span>•</span>
                          <span className="truncate text-slate-700 font-semibold">
                            {task.assignedEmployees && task.assignedEmployees.length > 1
                              ? `${task.assignedEmployees[0].name} +${task.assignedEmployees.length - 1}`
                              : (task.assignedEmployees?.[0]?.name || task.assignedEmployeeName)}
                          </span>
                        </>
                      )}
                      {task.dueDate && (
                        <>
                          <span>•</span>
                          <span className="whitespace-nowrap">Due {task.dueDate}</span>
                        </>
                      )}
                    </div>

                    {/* Inline Progress Bar */}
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

                  {/* Right: Rounded-Square Checkbox Toggle */}
                  <button
                    type="button"
                    onClick={(e) => handleToggleComplete(e, task)}
                    aria-label={isCompleted ? 'Mark task in progress' : 'Mark task completed'}
                    className={`w-6 h-6 rounded-[7px] flex items-center justify-center flex-shrink-0 border transition-all active:scale-90 ${
                      isCompleted
                        ? 'bg-slate-900 border-slate-900 text-[#E2FF5E]'
                        : 'bg-white/80 border-slate-300 text-transparent hover:border-slate-900'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </div>
  );
};
