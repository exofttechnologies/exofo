import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Folder,
  Users,
  ArrowRight,
  ArrowUpRight,
  Check,
  Monitor,
  GraduationCap,
  Smartphone,
  Database,
  Layout,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import { projectService, EmployeeProjectsSummary } from '../../services/projectService';
import { EmployeeBottomNavigation } from '../../components/employee/EmployeeBottomNavigation';
import { NotificationsModal } from '../../components/NotificationsModal';
import { Project } from '../../types';

function formatPillDate(date: Date): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `${weekday}.${day}.${month}`;
}

export const EmployeeProjectsPage: React.FC = () => {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<EmployeeProjectsSummary>({
    total: 0,
    inProgress: 0,
    completed: 0,
    notStarted: 0,
    onHold: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchAssignedProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const activeIdentifier =
        localStorage.getItem('exofo_employee_code') ||
        localStorage.getItem('exofo_employee_id') ||
        localStorage.getItem('exofo_user_email') ||
        '';

      const result = await projectService.getEmployeeProjects(activeIdentifier, {
        status: statusFilter,
        search: debouncedSearch,
      });

      setSummary(result.summary);
      setProjects(result.projects);
    } catch (err: any) {
      setError(err.message || 'Unable to load your assigned projects.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchAssignedProjects();
  }, [fetchAssignedProjects]);

  const renderIcon = (name?: string) => {
    switch (name) {
      case 'Monitor':
        return <Monitor className="w-6 h-6 text-white stroke-[2]" />;
      case 'GraduationCap':
        return <GraduationCap className="w-6 h-6 text-white stroke-[2]" />;
      case 'Smartphone':
        return <Smartphone className="w-6 h-6 text-white stroke-[2]" />;
      case 'Database':
        return <Database className="w-6 h-6 text-white stroke-[2]" />;
      case 'Layout':
      default:
        return <Layout className="w-6 h-6 text-white stroke-[2]" />;
    }
  };

  const todayPill = formatPillDate(new Date());

  const notchMaskStyle: React.CSSProperties = {
    WebkitMaskImage:
      'radial-gradient(circle 31px at calc(100% - 22px) 22px, transparent 0, transparent 30.5px, #000 31px)',
    maskImage:
      'radial-gradient(circle 31px at calc(100% - 22px) 22px, transparent 0, transparent 30.5px, #000 31px)',
  };

  const activeCount = summary.total;

  return (
    <div className="min-h-screen w-full bg-[#F5F8FF] text-slate-900 antialiased overflow-x-clip">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] pb-[calc(env(safe-area-inset-bottom,0px)+7rem)]">
        {/* Page Header */}
        <header className="mb-6">
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-8 h-8 rounded-xl bg-slate-900/10 text-slate-900 flex items-center justify-center flex-shrink-0">
              <Folder className="w-4 h-4 stroke-[2.5]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Projects
            </h1>
          </div>
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            Click any project card to view details, progress, and assigned deliverables.
          </p>
        </header>

        {/* Notched Bento Summary Cards (matching Admin Company Projects) */}
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 mb-5 select-none">
          {/* Card 1: Purple — Projects Completed */}
          <div className="group relative cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985]">
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'Completed' ? 'All' : 'Completed')}
              aria-label="Filter completed projects"
              className="absolute top-0 right-0 z-20 w-11 h-11 rounded-full bg-[#1C1D20] hover:bg-black text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
            </button>

            <div
              onClick={() => setStatusFilter(statusFilter === 'Completed' ? 'All' : 'Completed')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setStatusFilter(statusFilter === 'Completed' ? 'All' : 'Completed');
                }
              }}
              style={notchMaskStyle}
              className={`relative overflow-hidden rounded-[28px] bg-[#A66BFF] p-5 sm:p-6 min-h-[190px] sm:min-h-[215px] flex flex-col justify-between text-white ${
                statusFilter === 'Completed' ? 'ring-2 ring-slate-900' : ''
              }`}
            >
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
                  {summary.completed}
                </span>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-2 mt-4">
                <p className="text-sm sm:text-base font-semibold leading-tight text-white/95">
                  Projects
                  <br />
                  Completed
                </p>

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
              onClick={() => setStatusFilter('All')}
              aria-label="Show all assigned projects"
              className="absolute top-0 right-0 z-20 w-11 h-11 rounded-full bg-[#1C1D20] hover:bg-black text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
            </button>

            <div
              onClick={() => setStatusFilter('All')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setStatusFilter('All');
                }
              }}
              style={notchMaskStyle}
              className={`relative overflow-hidden rounded-[28px] bg-[#E6FF63] p-5 sm:p-6 min-h-[190px] sm:min-h-[215px] flex flex-col justify-between text-[#111214] ${
                statusFilter === 'All' ? 'ring-2 ring-slate-900' : ''
              }`}
            >
              <div className="relative z-10 pr-10">
                <span className="text-[44px] sm:text-[54px] font-bold tracking-tight leading-none text-[#111214] tabular-nums block">
                  {activeCount}
                </span>
              </div>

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

        {/* Quick Status Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-5 pb-1">
          {[
            { label: 'All', count: summary.total },
            { label: 'In Progress', count: summary.inProgress },
            { label: 'Completed', count: summary.completed },
            { label: 'On Hold', count: summary.onHold },
          ].map((pill) => {
            const isActive = statusFilter === pill.label;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => setStatusFilter(pill.label)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex-shrink-0 transition-all border ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/80 text-slate-600 border-slate-200/80 hover:bg-white hover:text-slate-900'
                }`}
              >
                {pill.label} ({pill.count})
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative mb-6">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects by name, code or category..."
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white/95 border border-slate-200/80 text-base sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-all shadow-xs"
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

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span className="break-words min-w-0">{error}</span>
            </div>
            <button
              onClick={fetchAssignedProjects}
              className="px-3 py-1 bg-white rounded-xl border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 flex items-center gap-1 flex-shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Projects Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-56 rounded-[26px] bg-white/70 border border-slate-200/70" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="glass-surface rounded-[28px] p-10 sm:p-12 text-center border border-slate-200/70">
            <Folder className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 mb-1">No Projects Found</h3>
            <p className="text-xs text-slate-400">
              {searchQuery
                ? 'Try adjusting your search terms.'
                : 'No assigned projects match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => navigate(`/employee/projects/${project.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/employee/projects/${project.id}`);
                  }
                }}
                className="group glass-surface rounded-[26px] p-5 cursor-pointer hover:shadow-md transition-all border border-slate-200/80 flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#0F172A] flex items-center justify-center flex-shrink-0">
                      {renderIcon(project.iconName)}
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                        project.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : project.status === 'In Progress'
                          ? 'bg-slate-100 text-slate-900'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>

                  <div className="mb-2">
                    <span className="text-[11px] font-bold text-slate-500 tracking-wider uppercase">
                      {project.projectCode}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 line-clamp-1">
                      {project.name}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                    {project.description || 'No description provided.'}
                  </p>
                </div>

                <div>
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-400">Progress</span>
                      <span className="text-slate-900 tabular-nums">{project.progress ?? 0}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-slate-900 rounded-full transition-all"
                        style={{ width: `${project.progress ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <Users className="w-3.5 h-3.5 text-slate-700 flex-shrink-0" />
                      <span className="truncate">{(project.assignedEmployees || []).length} Members</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-900 font-bold group-hover:translate-x-1 transition-transform whitespace-nowrap flex-shrink-0">
                      <span>View</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EmployeeBottomNavigation />

      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </div>
  );
};
