import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Calendar,
  FileText,
  AlertCircle,
  Layers,
  Flag,
} from 'lucide-react';
import { Task, TaskPriority, TaskStatus, ProjectEmployee, Project } from '../../types';
import { EmployeeDropdown, isSameEmployee } from './EmployeeDropdown';
import { ProjectDropdown } from './ProjectDropdown';

export interface TaskFormData {
  taskName: string;
  description: string;
  assignedEmployees: ProjectEmployee[];
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  assignedEmployeeAvatar?: string;
  assignedEmployeeDesignation?: string;
  assignedEmployeeEmail?: string;
  assignedEmployeePhone?: string;
  projectId?: string;
  projectName?: string;
  projectCode?: string;
  isIndependent: boolean;
  priority: TaskPriority;
  status: TaskStatus;
  progress: number;
  startDate?: string;
  dueDate?: string;
}

interface TaskFormProps {
  initialData?: Partial<Task>;
  employees: ProjectEmployee[];
  projects: Project[];
  onSubmit: (formData: TaskFormData) => Promise<void>;
  isSubmitting?: boolean;
  submitButtonText?: string;
  cancelUrl?: string;
}

function getInitials(name?: string): string {
  const parts = String(name || '?').trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].substring(0, 2).toUpperCase();
}

export function normalizeTaskAssignee(emp: Partial<ProjectEmployee>): ProjectEmployee {
  const name = emp.name || '';
  return {
    id: emp.id || emp.employeeId || emp.email || name,
    employeeId: emp.employeeId || '',
    name,
    initials: emp.initials || getInitials(name),
    designation: emp.designation || '',
    projectRole: emp.projectRole || emp.designation || 'Contributor',
    email: emp.email || '',
    phone: emp.phone || '',
    currentTaskCount: emp.currentTaskCount ?? 0,
    avatar: emp.avatar,
  };
}

function extractInitialAssignees(
  initialData: Partial<Task> | undefined,
  employees: ProjectEmployee[]
): ProjectEmployee[] {
  if (!initialData) return [];

  if (Array.isArray(initialData.assignedEmployees) && initialData.assignedEmployees.length > 0) {
    return initialData.assignedEmployees.map((raw) => {
      const matched = employees.find((e) => isSameEmployee(e, raw));
      return normalizeTaskAssignee(matched ? { ...raw, ...matched } : raw);
    });
  }

  if (
    initialData.assignedEmployeeId ||
    initialData.assignedEmployeeEmail ||
    initialData.assignedEmployeeName
  ) {
    const legacyRef: Partial<ProjectEmployee> = {
      id: initialData.assignedEmployeeId || '',
      employeeId: initialData.assignedEmployeeId || '',
      name: initialData.assignedEmployeeName || '',
      initials: initialData.assignedEmployeeAvatar || getInitials(initialData.assignedEmployeeName),
      designation: initialData.assignedEmployeeDesignation || '',
      email: initialData.assignedEmployeeEmail || '',
      phone: initialData.assignedEmployeePhone || '',
    };
    const matched = employees.find((e) => isSameEmployee(e, legacyRef));
    return [normalizeTaskAssignee(matched || legacyRef)];
  }

  return [];
}

export const TaskForm: React.FC<TaskFormProps> = ({
  initialData,
  employees,
  projects,
  onSubmit,
  isSubmitting = false,
  submitButtonText = 'Create Task',
  cancelUrl = '/tasks',
}) => {
  const navigate = useNavigate();

  // Form State
  const [taskName, setTaskName] = useState(initialData?.taskName || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [selectedEmployees, setSelectedEmployees] = useState<ProjectEmployee[]>(() =>
    extractInitialAssignees(initialData, employees)
  );

  // Enrich initial placeholder assignees once employees finish loading
  useEffect(() => {
    if (employees.length === 0) return;
    setSelectedEmployees((prev) =>
      prev.map((sel) => {
        const matched = employees.find((e) => isSameEmployee(e, sel));
        return matched ? normalizeTaskAssignee({ ...sel, ...matched }) : sel;
      })
    );
  }, [employees]);

  const [projectId, setProjectId] = useState<string | undefined>(
    initialData?.isIndependent ? undefined : initialData?.projectId
  );
  const [selectedProject, setSelectedProject] = useState<Project | null>(
    projects.find((p) => p.id === initialData?.projectId || p.projectCode === initialData?.projectCode) || null
  );

  useEffect(() => {
    if (!projectId || projects.length === 0) return;
    const matched = projects.find((p) => p.id === projectId || p.projectCode === projectId);
    if (matched) setSelectedProject(matched);
  }, [projects, projectId]);

  const [priority, setPriority] = useState<TaskPriority>(initialData?.priority || 'Medium');
  const [status, setStatus] = useState<TaskStatus>(initialData?.status || 'Pending');
  const [progress, setProgress] = useState<number>(initialData?.progress ?? 0);
  const [startDate, setStartDate] = useState(initialData?.startDate || '');
  const [dueDate, setDueDate] = useState(initialData?.dueDate || '');

  // Validation
  const [nameError, setNameError] = useState<string | null>(null);

  const handleProjectSelect = (proj: Project | null) => {
    setSelectedProject(proj);
    setProjectId(proj ? proj.id : undefined);
  };

  const handleStatusChange = (newStatus: TaskStatus) => {
    setStatus(newStatus);
    if (newStatus === 'Completed') {
      setProgress(100);
    } else if (newStatus === 'In Progress' && progress === 0) {
      setProgress(25);
    } else if (newStatus === 'Pending' && progress === 100) {
      setProgress(0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!taskName.trim()) {
      setNameError('Task Name is required');
      const el = document.getElementById('taskNameInput');
      el?.focus();
      return;
    }

    setNameError(null);

    const isIndependent = !projectId || projectId === 'independent';
    const normalizedAssignees = selectedEmployees.map(normalizeTaskAssignee);
    const primary = normalizedAssignees[0];

    const formData: TaskFormData = {
      taskName: taskName.trim(),
      description: description.trim(),
      assignedEmployees: normalizedAssignees,
      assignedEmployeeId: primary ? (primary.employeeId || primary.id) : '',
      assignedEmployeeName: primary ? primary.name : '',
      assignedEmployeeAvatar: primary ? primary.initials : '',
      assignedEmployeeDesignation: primary ? primary.designation : '',
      assignedEmployeeEmail: primary ? primary.email : '',
      assignedEmployeePhone: primary ? primary.phone : '',
      projectId: isIndependent ? undefined : projectId,
      projectName: isIndependent ? undefined : (selectedProject?.name || ''),
      projectCode: isIndependent ? undefined : (selectedProject?.projectCode || ''),
      isIndependent,
      priority,
      status,
      progress: status === 'Completed' ? 100 : progress,
      startDate: startDate || undefined,
      dueDate: dueDate || undefined,
    };

    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1. Basic Info Card */}
      <div className="glass-surface rounded-[26px] p-5 sm:p-7 border border-white/80 shadow-glass space-y-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
          <FileText className="w-4 h-4 text-black" />
          <span>Task Information</span>
        </h3>

        {/* Task Name (Required) */}
        <div>
          <label htmlFor="taskNameInput" className="block text-xs font-bold text-slate-700 mb-1.5">
            Task Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="taskNameInput"
            type="text"
            value={taskName}
            onChange={(e) => {
              setTaskName(e.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="e.g. Develop Product Listing"
            className={`w-full px-4 py-3 rounded-2xl bg-white border text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 transition-all ${
              nameError
                ? 'border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-200/90 focus:border-slate-900 focus:ring-slate-900/15'
            }`}
          />
          {nameError && (
            <p className="mt-1.5 text-xs text-rose-500 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{nameError}</span>
            </p>
          )}
        </div>

        {/* Task Description (Optional) */}
        <div>
          <label htmlFor="descriptionInput" className="block text-xs font-bold text-slate-700 mb-1.5">
            Task Description <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <textarea
            id="descriptionInput"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide short requirements, deliverable specifications, or acceptance criteria..."
            className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200/90 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 transition-all resize-y"
          />
        </div>
      </div>

      {/* 2. Assignment & Project Association Card */}
      <div className="relative z-20 glass-surface rounded-[26px] p-5 sm:p-7 border border-white/80 shadow-glass space-y-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-black" />
          <span>Assignment & Project</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Assign Employees (Multi-select, Optional) */}
          <EmployeeDropdown
            multiple
            employees={employees}
            selectedEmployees={selectedEmployees}
            onChangeMultiple={setSelectedEmployees}
            label="Assign Employees (Optional — select one or more)"
          />

          {/* Select Project (Optional - includes Independent Task) */}
          <ProjectDropdown
            projects={projects}
            selectedProjectId={projectId}
            onSelect={handleProjectSelect}
          />
        </div>
      </div>

      {/* 3. Status, Priority & Timeline Card */}
      <div className="relative z-10 glass-surface rounded-[26px] p-5 sm:p-7 border border-white/80 shadow-glass space-y-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
          <Flag className="w-4 h-4 text-black" />
          <span>Status, Priority & Timeline</span>
        </h3>

        {/* Priority & Status Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Priority */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Priority
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['High', 'Medium', 'Low'] as TaskPriority[]).map((p) => {
                const isSelected = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                      isSelected
                        ? p === 'High'
                          ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-2xs ring-2 ring-rose-500/20'
                          : p === 'Medium'
                          ? 'bg-amber-50 text-amber-700 border-amber-300 shadow-2xs ring-2 ring-amber-500/20'
                          : 'bg-slate-100 text-black border-slate-400 shadow-2xs ring-2 ring-slate-900/15'
                        : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Task Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Pending', 'In Progress', 'Completed'] as TaskStatus[]).map((s) => {
                const isSelected = status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleStatusChange(s)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                      isSelected
                        ? s === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs ring-2 ring-emerald-500/20'
                          : s === 'In Progress'
                          ? 'bg-slate-100 text-black border-slate-400 shadow-2xs ring-2 ring-slate-900/15'
                          : 'bg-slate-100 text-slate-800 border-slate-300 shadow-2xs ring-2 ring-slate-400/20'
                        : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Progress Slider (Only if In Progress) */}
        {status === 'In Progress' && (
          <div className="p-4 rounded-2xl bg-white border border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Progress Percentage</span>
              <span className="text-black text-sm">{progress}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[#09090B] cursor-pointer"
            />
          </div>
        )}

        {/* Date Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
          {/* Start Date */}
          <div className="min-w-0">
            <label htmlFor="startDateInput" className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Start Date (Optional)</span>
            </label>
            <input
              id="startDateInput"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full min-w-0 max-w-full appearance-none [color-scheme:light] px-4 py-3 rounded-2xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 transition-all"
            />
          </div>

          {/* Due Date */}
          <div className="min-w-0">
            <label htmlFor="dueDateInput" className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Due Date (Optional)</span>
            </label>
            <input
              id="dueDateInput"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-w-0 max-w-full appearance-none [color-scheme:light] px-4 py-3 rounded-2xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 transition-all"
            />
          </div>
        </div>
      </div>

      {/* 4. Form Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={() => navigate(cancelUrl)}
          disabled={isSubmitting}
          className="px-6 py-3 rounded-full text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 bg-white/80 hover:bg-white border border-slate-200 shadow-2xs transition-all active:scale-95 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#09090B] hover:bg-[#1E1E22] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-md transition-all disabled:opacity-50"
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>{isSubmitting ? 'Saving...' : submitButtonText}</span>
        </button>
      </div>
    </form>
  );
};
