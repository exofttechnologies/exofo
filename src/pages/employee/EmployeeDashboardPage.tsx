import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { employeeService, EmployeeDashboardData } from '../../services/employeeService';
import { todoService } from '../../services/todoService';
import { EmployeeHeroSection } from '../../components/employee/EmployeeHeroSection';
import { EmployeeWeeklyCalendar } from '../../components/employee/EmployeeWeeklyCalendar';
import { EmployeeDailyTodoCard } from '../../components/employee/EmployeeDailyTodoCard';
import { EmployeeSummaryCards } from '../../components/employee/EmployeeSummaryCards';
import { EmployeeTaskOverviewCarousel } from '../../components/employee/EmployeeTaskOverviewCarousel';
import { EmployeeProjectsCard } from '../../components/employee/EmployeeProjectsCard';
import { EmployeeBottomNavigation } from '../../components/employee/EmployeeBottomNavigation';
import { NotificationsModal } from '../../components/NotificationsModal';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const EmployeeDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState<EmployeeDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [todoDates, setTodoDates] = useState<string[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const loadTodoDates = useCallback(() => {
    todoService.getTodoDates().then(setTodoDates).catch(() => {});
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const target =
        localStorage.getItem('exofo_employee_code') ||
        localStorage.getItem('exofo_employee_id') ||
        localStorage.getItem('exofo_user_email');

      if (!target) {
        navigate('/login', { replace: true });
        return;
      }

      const data = await employeeService.getEmployeeDashboard(target);
      setDashboardData(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load employee dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadTodoDates();
  }, []);

  // Collect ISO dates that have assigned tasks due OR personal daily to-dos
  const taskDueDates = useMemo(() => {
    const dates = new Set<string>(todoDates);
    (dashboardData?.assignedTasks || []).forEach((task) => {
      if (task.dueDate) {
        dates.add(task.dueDate.slice(0, 10));
      }
    });
    return dates;
  }, [dashboardData?.assignedTasks, todoDates]);

  const tasksForCarousel = useMemo(() => {
    const all = dashboardData?.assignedTasks || [];
    const matching = all.filter((t) => t.dueDate && t.dueDate.slice(0, 10) === selectedDate);
    if (matching.length > 0) return matching;
    // Show all assigned tasks when the selected day has no specific due-date match
    return dashboardData?.todayTasks || all;
  }, [dashboardData, selectedDate]);

  return (
    <div className="min-h-screen w-full bg-[#F5F8FF] text-slate-900 relative antialiased overflow-x-clip">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-[calc(env(safe-area-inset-bottom,0px)+7rem)]">
        {/* 1. Full-Bleed Matte Black Wave Hero Section + Overlapping Search Pill */}
        <EmployeeHeroSection
          employee={dashboardData?.employee || null}
          unreadCount={dashboardData?.unreadNotifications ?? 0}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onOpenProfile={() => navigate('/employee/profile')}
        />

        {/* 2. Weekly Calendar Strip directly below Hero */}
        <EmployeeWeeklyCalendar
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          highlightedDates={taskDueDates}
        />

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span className="break-words min-w-0">{error}</span>
            </div>
            <button
              onClick={() => loadData()}
              className="px-3 py-1 bg-white rounded-xl border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 flex items-center gap-1 flex-shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && !dashboardData && (
          <div className="space-y-6 animate-pulse">
            <div className="h-44 bg-white/70 rounded-[28px]" />
            <div className="h-56 bg-white/70 rounded-[32px]" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-48 bg-white/70 rounded-[28px]" />
              <div className="h-48 bg-white/70 rounded-[28px]" />
            </div>
          </div>
        )}

        {dashboardData && (
          <>
            {/* 3. Tasks First (Scrolling Dark Task Overview Carousel) */}
            <EmployeeTaskOverviewCarousel
              tasks={tasksForCarousel}
              employee={dashboardData.employee}
            />

            {/* 4. Reminder / Daily To-Do List (Matte Black Header Card) */}
            <EmployeeDailyTodoCard
              selectedDate={selectedDate}
              onDatesChanged={loadTodoDates}
            />

            {/* 5. Projects (Concave-Notched Summary Cards + Current Assigned Projects) */}
            <EmployeeSummaryCards counts={dashboardData.counts} />
            <EmployeeProjectsCard projects={dashboardData.assignedProjects} />
          </>
        )}
      </div>

      {/* 6. Floating Pill Bottom Navigation Bar */}
      <EmployeeBottomNavigation />

      {/* Notifications Modal */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </div>
  );
};
