import { Employee, Project, Task, TaskActivity, TaskAttachment, TaskStatus } from '../types';
import { getApiUrl, getAuthHeaders } from '../config/api';
import { employeeService } from './employeeService';
import { projectService } from './projectService';
import { isTaskAssignedToEmployee, matchesEmployee, mockStore, norm } from './mockStore';

export interface EmployeeTaskFilterParams {
  status?: string;
  priority?: string;
  project?: string;
  dueDate?: string;
  search?: string;
}

export interface EmployeeTasksSummary {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
}

export interface EmployeeTasksResponse {
  employee: Employee;
  summary: EmployeeTasksSummary;
  tasks: Task[];
}

export interface EmployeeTaskDetailResponse {
  employee: Employee;
  task: Task;
  relatedProject: Project | null;
}

export interface EmployeeTaskProgressPayload {
  status: TaskStatus;
  progress: number;
  comment?: string;
  attachment?: TaskAttachment;
}

function matchesTask(task: Task, idOrCode: string): boolean {
  const target = norm(idOrCode);
  return norm(task.id) === target || norm(task.taskId) === target;
}

function generateNextTaskCode(tasks: Task[]): string {
  const maxNum = tasks.reduce((max, t) => {
    const match = (t.taskId || '').match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return Math.max(max, num);
  }, 0);
  return `TSK${String(maxNum + 1).padStart(3, '0')}`;
}

export const taskService = {
  /**
   * Fetch all tasks from backend API
   */
  async getTasks(filters?: {
    assignedEmployeeId?: string;
    employee?: string;
    status?: string;
    priority?: string;
    search?: string;
    project?: string;
    projectId?: string;
    dueDate?: string;
  }): Promise<Task[]> {
    const params = new URLSearchParams();
    const empFilter = filters?.assignedEmployeeId || (filters?.employee !== 'All' ? filters?.employee : undefined);
    if (empFilter) params.set('assignedEmployeeId', empFilter);
    const projFilter = filters?.projectId || (filters?.project !== 'All' ? filters?.project : undefined);
    if (projFilter) params.set('projectId', projFilter);
    if (filters?.status && filters.status !== 'All') params.set('status', filters.status);
    if (filters?.priority && filters.priority !== 'All') params.set('priority', filters.priority);
    if (filters?.search && filters.search.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    const res = await fetch(getApiUrl(`/api/tasks${qs ? `?${qs}` : ''}`), {
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch tasks');
    }
    return json.data || [];
  },

  /**
   * Fetch single task by ID or code from backend API
   */
  async getTaskById(taskId: string): Promise<Task | null> {
    const res = await fetch(getApiUrl(`/api/tasks/${encodeURIComponent(taskId)}`), {
      headers: { ...getAuthHeaders() },
    });
    if (res.status === 404) return null;
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch task');
    }
    return json.data || null;
  },

  /**
   * Helper alias for employee task details (supports 1 or 2 arguments)
   */
  async getEmployeeTaskById(
    arg1: string,
    arg2?: string
  ): Promise<EmployeeTaskDetailResponse> {
    const taskId = arg2 || arg1;
    const employeeIdOrEmail =
      arg2 ? arg1 : localStorage.getItem('exofo_employee_code') || localStorage.getItem('exofo_employee_id') || '';
    return this.getEmployeeTaskDetail(taskId, employeeIdOrEmail);
  },

  /**
   * Create task in local mock store
   */
  async createTask(taskData: Partial<Task>): Promise<Task> {
    const tasks = mockStore.getTasks();
    const now = new Date().toISOString();
    const taskId = taskData.taskId || generateNextTaskCode(tasks);

    const newTask: Task = {
      id: taskData.id || `task-${Date.now()}`,
      taskId,
      taskName: taskData.taskName || 'Untitled Task',
      description: taskData.description || '',
      requirements: taskData.requirements || [],
      attachments: taskData.attachments || [],
      assignedEmployeeId: taskData.assignedEmployeeId,
      assignedEmployeeName: taskData.assignedEmployeeName,
      assignedEmployeeAvatar: taskData.assignedEmployeeAvatar,
      assignedEmployeeDesignation: taskData.assignedEmployeeDesignation,
      assignedEmployeeEmail: taskData.assignedEmployeeEmail,
      assignedEmployeePhone: taskData.assignedEmployeePhone,
      projectId: taskData.projectId,
      projectName: taskData.projectName,
      projectCode: taskData.projectCode,
      isIndependent: taskData.isIndependent ?? !taskData.projectId,
      priority: taskData.priority || 'Medium',
      status: taskData.status || 'Pending',
      progress: taskData.progress ?? 0,
      startDate: taskData.startDate,
      dueDate: taskData.dueDate,
      createdBy: taskData.createdBy || localStorage.getItem('exofo_user_name') || 'Admin',
      createdAt: now,
      updatedAt: now,
      progressNotes: taskData.progressNotes || '',
      activityHistory: taskData.activityHistory || [
        {
          id: `act-${Date.now()}`,
          taskId,
          description: 'Task created',
          type: 'created',
          updatedBy: localStorage.getItem('exofo_user_name') || 'Admin',
          timestamp: now,
        },
      ],
    };

    mockStore.saveTasks([newTask, ...tasks]);
    return newTask;
  },

  /**
   * Update task in MongoDB via backend API (and sync local cache)
   */
  async updateTask(taskId: string, updates: Partial<Task>): Promise<Task> {
    const res = await fetch(getApiUrl(`/api/tasks/${encodeURIComponent(taskId)}`), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.message || 'Failed to update task.');
    }

    const updated: Task = json.data;
    const tasks = mockStore.getTasks();
    const idx = tasks.findIndex((t) => matchesTask(t, taskId) || matchesTask(t, updated.id));
    if (idx !== -1) {
      const next = [...tasks];
      next[idx] = updated;
      mockStore.saveTasks(next);
    }
    return updated;
  },

  /**
   * Update task status shortcut
   */
  async updateStatus(taskId: string, status: TaskStatus): Promise<Task> {
    return this.updateTask(taskId, { status });
  },

  /**
   * Permanently delete task from MongoDB via backend API (and remove from local cache)
   */
  async deleteTask(taskId: string): Promise<boolean> {
    const res = await fetch(getApiUrl(`/api/tasks/${encodeURIComponent(taskId)}`), {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to delete task.');
    }

    const tasks = mockStore.getTasks();
    const next = tasks.filter((t) => !matchesTask(t, taskId));
    if (next.length !== tasks.length) {
      mockStore.saveTasks(next);
    }
    return true;
  },

  /**
   * Determine if a task is overdue
   */
  isOverdue(dueDate?: string, status?: string): boolean {
    if (!dueDate || status === 'Completed') return false;
    const due = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  },

  /**
   * Get employee tasks response from local mock store
   */
  async getEmployeeTasks(
    employeeIdOrEmail: string,
    filters?: EmployeeTaskFilterParams
  ): Promise<EmployeeTasksResponse> {
    const employee = await employeeService.resolveEmployeeProfile(employeeIdOrEmail);
    const empId = employee.employeeId || employee.id;

    const allTasks = await this.getTasks({
      assignedEmployeeId: empId,
      status: filters?.status,
      priority: filters?.priority,
      search: filters?.search,
      projectId: filters?.project !== 'All' ? filters?.project : undefined,
    });

    const summary: EmployeeTasksSummary = {
      total: allTasks.length,
      pending: allTasks.filter((t) => t.status === 'Pending').length,
      inProgress: allTasks.filter((t) => t.status === 'In Progress').length,
      completed: allTasks.filter((t) => t.status === 'Completed').length,
    };

    return {
      employee,
      summary,
      tasks: allTasks,
    };
  },

  /**
   * Get employee task detail
   */
  async getEmployeeTaskDetail(
    taskId: string,
    employeeIdOrEmail: string
  ): Promise<EmployeeTaskDetailResponse> {
    const employee = await employeeService.resolveEmployeeProfile(employeeIdOrEmail);
    const task = await this.getTaskById(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    let relatedProject: Project | null = null;
    if (task.projectId || task.projectCode) {
      relatedProject = await projectService.getProjectById(task.projectId || task.projectCode || '');
    }

    return {
      employee,
      task,
      relatedProject,
    };
  },

  /**
   * Update employee task progress
   */
  async updateEmployeeTaskProgress(
    taskId: string,
    employeeIdOrEmail: string,
    payload: EmployeeTaskProgressPayload
  ): Promise<Task> {
    const employee = await employeeService.resolveEmployeeProfile(employeeIdOrEmail);
    const task = await this.getTaskById(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    const activity: TaskActivity = {
      id: `act-${Date.now()}`,
      taskId: task.id || task.taskId,
      description: payload.comment || `Progress updated to ${payload.progress}% (${payload.status})`,
      type: payload.progress === 100 ? 'completed' : 'progress_updated',
      updatedBy: employee.name,
      timestamp: new Date().toISOString(),
    };

    const updatedHistory = [...(task.activityHistory || []), activity];
    const updatedAttachments = payload.attachment
      ? [...(task.attachments || []), payload.attachment]
      : task.attachments;

    return this.updateTask(taskId, {
      status: payload.status,
      progress: payload.progress,
      progressNotes: payload.comment || task.progressNotes,
      activityHistory: updatedHistory,
      attachments: updatedAttachments,
    });
  },
};
