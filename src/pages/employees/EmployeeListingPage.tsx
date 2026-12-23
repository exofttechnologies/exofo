import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  Mail, 
  Phone, 
  Building, 
  Edit3, 
  Eye, 
  ArrowRight, 
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Bell,
  Trash2,
  ChevronDown,
  AlertTriangle
} from 'lucide-react';
import { Employee, EmployeeAccountStatus } from '../../types';
import { employeeService } from '../../services/employeeService';
import { NotificationsModal } from '../../components/NotificationsModal';
import { ProfileDrawer } from '../../components/ProfileDrawer';
import { AppPopupModal } from '../../components/AppPopupModal';

export const EmployeeListingPage: React.FC = () => {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [designationFilter, setDesignationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');

  // Modals
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleConfirmDelete = async () => {
    if (!employeeToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await employeeService.deleteEmployee(employeeToDelete.id || employeeToDelete.employeeId);
      setEmployees((prev) =>
        prev.filter(
          (e) => e.id !== employeeToDelete.id && e.employeeId !== employeeToDelete.employeeId
        )
      );
      showToast(`Deleted "${employeeToDelete.name}" (${employeeToDelete.employeeId})`);
      setEmployeeToDelete(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete employee.');
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const data = await employeeService.getEmployees({
        search: debouncedSearch,
        designation: designationFilter,
        status: statusFilter,
        department: departmentFilter,
      });
      setEmployees(data);
    } catch (err) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [debouncedSearch, designationFilter, statusFilter, departmentFilter]);

  // Extract unique departments and designations for filter dropdowns
  const designations = Array.from(new Set(employees.map((e) => e.designation)));
  const departments = Array.from(new Set(employees.map((e) => e.department)));

  const handleResetFilters = () => {
    setSearch('');
    setDesignationFilter('All');
    setStatusFilter('All');
    setDepartmentFilter('All');
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    designationFilter !== 'All' ||
    statusFilter !== 'All' ||
    departmentFilter !== 'All';

  return (
    <div className="w-full max-w-full overflow-x-clip pb-32 space-y-5 sm:space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => navigate('/profile')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-black px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
        >
          <ArrowRight className="w-3.5 h-3.5 stroke-[2.5] rotate-180 flex-shrink-0" />
          <span>Profile</span>
        </button>

        <span className="text-slate-300">•</span>

        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-black px-3 py-1.5 rounded-full bg-white/60 hover:bg-white border border-slate-200/80 shadow-2xs transition-all active:scale-95 whitespace-nowrap"
        >
          <span>Dashboard</span>
        </button>
      </div>

      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-black font-extrabold text-xs border border-blue-100 whitespace-nowrap">
              Talent &amp; Staff
            </span>
            <span className="text-xs text-slate-400 font-semibold whitespace-nowrap">• {employees.length} Members</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
            Employee Directory
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
            Manage company personnel, designations, account statuses, and assignments.
          </p>
        </div>

        {/* Action Buttons & Top Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 w-full sm:w-auto flex-nowrap">
          <button
            onClick={() => navigate('/employees/create')}
            className="flex-1 sm:flex-initial min-w-0 inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-[#1261E8] to-[#0645B5] hover:opacity-95 text-white font-bold text-xs shadow-md shadow-blue-500/25 active:scale-95 transition-all whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 stroke-[2.2] flex-shrink-0" />
            <span>Add Employee</span>
          </button>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setIsNotificationsOpen(true)}
              aria-label="Notifications"
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center text-slate-700 hover:text-black transition-all hover:scale-105 active:scale-95 flex-shrink-0"
            >
              <Bell className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsProfileOpen(true)}
              aria-label="Profile Menu"
              className="w-10 h-10 rounded-full bg-[#0f172a] text-white flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-2xs hover:scale-105 active:scale-95 transition-all flex-shrink-0"
            >
              {(localStorage.getItem('exofo_user_name') || 'AD').substring(0, 2).toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      {/* Search & Filters Bar */}
      <div className="glass-surface rounded-[24px] p-3.5 sm:p-5 border border-white/80 shadow-glass overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          {/* Search Box */}
          <div className="relative min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, ID, or email..."
              className="w-full min-w-0 max-w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Designation Filter */}
          <div className="relative min-w-0">
            <select
              value={designationFilter}
              onChange={(e) => setDesignationFilter(e.target.value)}
              className="w-full min-w-0 max-w-full h-11 pl-3.5 pr-9 rounded-xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium appearance-none cursor-pointer"
            >
              <option value="All">All Designations</option>
              {designations.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Department Filter */}
          <div className="relative min-w-0">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full min-w-0 max-w-full h-11 pl-3.5 pr-9 rounded-xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium appearance-none cursor-pointer"
            >
              <option value="All">All Departments</option>
              {departments.map((dep) => (
                <option key={dep} value={dep}>{dep}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full min-w-0 max-w-full h-11 pl-3.5 pr-9 rounded-xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium appearance-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active Only</option>
                <option value="Inactive">Inactive Only</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                title="Reset filters"
                aria-label="Reset filters"
                className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Employee Cards Responsive Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-surface rounded-[24px] p-5 h-56" />
          ))}
        </div>
      ) : employees.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
          {employees.map((emp) => (
            <div
              key={emp.id}
              onClick={() => navigate(`/employees/${emp.employeeId}`)}
              role="button"
              tabIndex={0}
              className="group glass-surface stat-card-hover rounded-[24px] p-4 sm:p-5 cursor-pointer border border-white/80 hover:border-blue-300 transition-all duration-200 flex flex-col justify-between shadow-2xs select-none min-w-0 w-full overflow-hidden"
            >
              {/* Top Row: Avatar, Name & Status */}
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2.5 sm:gap-3 mb-3 min-w-0">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#1261E8] to-[#0645B5] text-white flex items-center justify-center font-extrabold text-sm shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform">
                      {emp.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-slate-900 group-hover:text-black transition-colors text-[15px] sm:text-base leading-tight truncate">
                        {emp.name}
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5 truncate">
                        {emp.designation}
                      </p>
                    </div>
                  </div>

                  {/* Account Status Badge */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 whitespace-nowrap ${
                      emp.accountStatus === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        emp.accountStatus === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    <span>{emp.accountStatus}</span>
                  </span>
                </div>

                {/* Metadata Pills */}
                <div className="flex items-center gap-1.5 flex-wrap mb-4 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-black text-[11px] font-bold whitespace-nowrap">
                    {emp.employeeId}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold max-w-full truncate">
                    {emp.department}
                  </span>
                  {emp.currentTaskCount !== undefined && (
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-black text-[11px] font-semibold whitespace-nowrap">
                      {emp.currentTaskCount} Tasks
                    </span>
                  )}
                </div>

                {/* Contact Info */}
                <div className="space-y-1.5 text-xs text-slate-600 pt-3 border-t border-slate-100/90 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="truncate min-w-0">{emp.email}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="truncate min-w-0">{emp.phone}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Action Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/employees/${emp.employeeId}/edit`);
                    }}
                    className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-black transition-colors flex-shrink-0"
                    title="Edit Employee"
                    aria-label="Edit Employee"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteError(null);
                      setEmployeeToDelete(emp);
                    }}
                    className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors flex-shrink-0"
                    title="Delete Employee"
                    aria-label={`Delete ${emp.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/employees/${emp.employeeId}/assignments`);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-black text-[11px] font-bold transition-colors whitespace-nowrap"
                  >
                    Assignments
                  </button>
                </div>

                <div className="flex items-center gap-1 text-xs font-bold text-black group-hover:translate-x-1 transition-transform whitespace-nowrap flex-shrink-0">
                  <span>View Details</span>
                  <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="glass-surface rounded-[28px] p-6 sm:p-12 text-center max-w-md mx-auto my-6 border border-white/80">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-black flex items-center justify-center mx-auto mb-4 border border-blue-100">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            No Employees Found
          </h3>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            No employees match your current search query or filter selection.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-full bg-white text-slate-700 border border-slate-200 text-xs font-bold hover:bg-slate-50 whitespace-nowrap"
            >
              Reset Filters
            </button>
            <button
              onClick={() => navigate('/employees/create')}
              className="px-4 py-2 rounded-full bg-[#1261E8] text-white text-xs font-bold shadow-xs hover:bg-blue-700 whitespace-nowrap"
            >
              Add Employee
            </button>
          </div>
        </div>
      )}

      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+1rem)] inset-x-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-fade-in">
          <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900 text-white shadow-xl font-bold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="break-words min-w-0">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AppPopupModal
        isOpen={Boolean(employeeToDelete)}
        onClose={() => !isDeleting && setEmployeeToDelete(null)}
        variant="danger"
        illustration="trash"
        title="Delete Employee?"
        description={
          employeeToDelete ? (
            <>
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-slate-800">{employeeToDelete.name}</span>{' '}
              ({employeeToDelete.employeeId})? This removes their account from the database and unassigns them from active projects.
            </>
          ) : null
        }
        primaryLabel={isDeleting ? 'Deleting...' : 'Delete Employee'}
        onPrimary={handleConfirmDelete}
        primaryLoading={isDeleting}
        secondaryLabel="Cancel"
        onSecondary={() => setEmployeeToDelete(null)}
        error={deleteError}
      />

      {/* Modals */}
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

