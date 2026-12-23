import { Employee, Project, Task } from '../types';
import { getApiUrl, getAuthHeaders } from '../config/api';
import {
  getInitials,
  isEmployeeAssignedToProject,
  isTaskAssignedToEmployee,
  matchesEmployee,
  mockStore,
  norm,
} from './mockStore';

export interface EmployeeFilterParams {
  search?: string;
  designation?: string;
  status?: string;
  department?: string;
}

export interface EmployeeAssignmentsData {
  employee: Employee;
  assignedProjects: Project[];
  assignedTasks: Task[];
}

export interface EmployeeDashboardData {
  employee: Employee;
  counts: {
    myTasks: number;
    myProjects: number;
    inProgress: number;
    completed: number;
    pending: number;
  };
  assignedProjects: Project[];
  todayTasks: Task[];
  assignedTasks: Task[];
  unreadNotifications: number;
}

export interface EmployeeProfileData {
  employee: Employee;
  workSummary: {
    assignedProjects: number;
    activeTasks: number;
    completedTasks: number;
  };
}

export interface EmployeeSelfProfileUpdatePayload {
  name: string;
  phone: string;
  address?: string;
  avatar?: string;
}

export interface EmployeeChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

function generateNextEmployeeCode(employees: Employee[]): string {
  const maxNum = employees.reduce((max, emp) => {
    const match = (emp.employeeId || '').match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return Math.max(max, num);
  }, 0);
  return `EMP${String(maxNum + 1).padStart(3, '0')}`;
}

export const employeeService = {
  /**
   * Fetch all employees from backend API
   */
  async getEmployees(filters?: EmployeeFilterParams): Promise<Employee[]> {
    const params = new URLSearchParams();
    if (filters?.search && filters.search.trim()) params.set('search', filters.search.trim());
    if (filters?.designation && filters.designation !== 'All') params.set('designation', filters.designation);
    if (filters?.status && filters.status !== 'All') params.set('status', filters.status);
    if (filters?.department && filters.department !== 'All') params.set('department', filters.department);
    const qs = params.toString();
    const res = await fetch(getApiUrl(`/api/employees${qs ? `?${qs}` : ''}`), {
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch employees');
    }
    return json.data || [];
  },

  /**
   * Fetch a single employee by ID, Employee ID code, or email from backend API
   */
  async getEmployeeById(idOrEmpId: string): Promise<Employee | null> {
    const res = await fetch(getApiUrl(`/api/employees/${encodeURIComponent(idOrEmpId)}`), {
      headers: { ...getAuthHeaders() },
    });
    if (res.status === 404) return null;
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch employee');
    }
    return json.data || null;
  },

  /**
   * Create a new employee in local mock store
   */
  async createEmployee(
    data: Omit<Employee, 'id' | 'initials'> & { temporaryPassword?: string }
  ): Promise<Employee> {
    const employees = mockStore.getEmployees();
    const { temporaryPassword, ...rest } = data;
    const employeeId = rest.employeeId?.trim() || generateNextEmployeeCode(employees);

    if (employees.some((e) => norm(e.email) === norm(rest.email))) {
      throw new Error('An employee with this email already exists.');
    }

    const newEmployee: Employee = {
      ...rest,
      id: `emp-${Date.now()}`,
      employeeId,
      initials: getInitials(rest.name),
      accountStatus: rest.accountStatus || 'Active',
      currentTaskCount: rest.currentTaskCount ?? 0,
      assignedProjects: rest.assignedProjects || [],
    };

    mockStore.saveEmployees([newEmployee, ...employees]);
    if (temporaryPassword) {
      // Also store hashed credentials in MongoDB when backend is running
      fetch(getApiUrl('/api/employees'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          employeeId: newEmployee.employeeId,
          name: newEmployee.name,
          email: newEmployee.email,
          phone: newEmployee.phone,
          designation: newEmployee.designation,
          department: newEmployee.department,
          joiningDate: newEmployee.joiningDate,
          accountStatus: newEmployee.accountStatus,
          password: temporaryPassword,
        }),
      }).catch(() => {});
    }
    return newEmployee;
  },

  /**
   * Update existing employee in local mock store
   */
  async updateEmployee(idOrEmpId: string, updates: Partial<Employee>): Promise<Employee> {
    const employees = mockStore.getEmployees();
    const idx = employees.findIndex((emp) => matchesEmployee(emp, idOrEmpId));
    if (idx === -1) {
      throw new Error('Employee not found');
    }

    const current = employees[idx];
    const nextName = updates.name?.trim() || current.name;
    const updated: Employee = {
      ...current,
      ...updates,
      name: nextName,
      initials: updates.initials || getInitials(nextName),
    };

    const nextList = [...employees];
    nextList[idx] = updated;
    mockStore.saveEmployees(nextList);
    return updated;
  },

  /**
   * Activate / Deactivate employee account
   */
  async toggleAccountStatus(idOrEmpId: string): Promise<Employee> {
    const emp = await this.getEmployeeById(idOrEmpId);
    if (!emp) throw new Error('Employee not found');

    const newStatus = emp.accountStatus === 'Active' ? 'Inactive' : 'Active';
    return this.updateEmployee(idOrEmpId, { accountStatus: newStatus });
  },

  /**
   * Get all assignments (projects & tasks) for an employee from local mock store
   */
  async getEmployeeAssignments(idOrEmpId: string): Promise<EmployeeAssignmentsData> {
    const employee = await this.getEmployeeById(idOrEmpId);
    if (!employee) throw new Error('Employee not found');

    const assignedProjects = mockStore
      .getProjects()
      .filter((p) => isEmployeeAssignedToProject(employee, p));
    const assignedTasks = mockStore
      .getTasks()
      .filter((t) => isTaskAssignedToEmployee(employee, t));

    return {
      employee,
      assignedProjects,
      assignedTasks,
    };
  },

  /**
   * Fetch complete personalized dashboard data for an employee from MongoDB backend API
   */
  async getEmployeeDashboard(idOrEmpIdOrEmail?: string): Promise<EmployeeDashboardData> {
    const target =
      idOrEmpIdOrEmail ||
      localStorage.getItem('exofo_employee_code') ||
      localStorage.getItem('exofo_employee_id') ||
      localStorage.getItem('exofo_user_email') ||
      '';

    const employee = await this.resolveEmployeeProfile(target);
    const empLookup = employee.employeeId || employee.id || employee.email;

    const [tasksRes, projectsRes] = await Promise.all([
      fetch(getApiUrl(`/api/tasks?assignedEmployeeId=${encodeURIComponent(empLookup)}`), {
        headers: { ...getAuthHeaders() },
      }),
      fetch(getApiUrl('/api/projects'), {
        headers: { ...getAuthHeaders() },
      }),
    ]);

    const tasksJson = await tasksRes.json().catch(() => ({}));
    if (!tasksRes.ok || !tasksJson.success) {
      throw new Error(tasksJson.message || 'Failed to load assigned tasks.');
    }

    const projectsJson = await projectsRes.json().catch(() => ({}));
    if (!projectsRes.ok || !projectsJson.success) {
      throw new Error(projectsJson.message || 'Failed to load assigned projects.');
    }

    const assignedTasks: Task[] = Array.isArray(tasksJson.data) ? tasksJson.data : [];
    const allProjects: Project[] = Array.isArray(projectsJson.data) ? projectsJson.data : [];
    const assignedProjects = allProjects.filter((p) => isEmployeeAssignedToProject(employee, p));

    const inProgress = assignedTasks.filter((t) => t.status === 'In Progress').length;
    const completed = assignedTasks.filter((t) => t.status === 'Completed').length;
    const pending = assignedTasks.filter((t) => t.status === 'Pending').length;
    const todayTasks = assignedTasks.filter((t) => t.status !== 'Completed').slice(0, 5);

    return {
      employee,
      counts: {
        myTasks: assignedTasks.length,
        myProjects: assignedProjects.length,
        inProgress,
        completed,
        pending,
      },
      assignedProjects,
      todayTasks: todayTasks.length > 0 ? todayTasks : assignedTasks.slice(0, 5),
      assignedTasks,
      unreadNotifications: 0,
    };
  },

  /**
   * Resolve authenticated employee profile
   */
  async resolveEmployeeProfile(idOrEmpIdOrEmail: string): Promise<Employee> {
    let emp = await this.getEmployeeById(idOrEmpIdOrEmail);
    if (!emp) {
      // Handle stale localStorage sessions where exofo_employee_id no longer matches
      const fallbackCode = localStorage.getItem('exofo_employee_code');
      if (fallbackCode) {
        emp = await this.getEmployeeById(fallbackCode);
        if (emp) {
          localStorage.setItem('exofo_employee_id', emp.id);
        }
      }
    }
    if (!emp) {
      throw new Error('Employee profile not found');
    }
    return emp;
  },

  /**
   * Fetch authenticated employee's full profile and live work summary counts from MongoDB
   */
  async getEmployeeProfile(idOrEmpIdOrEmail: string): Promise<EmployeeProfileData> {
    const employee = await this.resolveEmployeeProfile(idOrEmpIdOrEmail);
    const empLookup = employee.employeeId || employee.id || employee.email;

    const [tasksRes, projectsRes] = await Promise.all([
      fetch(getApiUrl(`/api/tasks?assignedEmployeeId=${encodeURIComponent(empLookup)}`), {
        headers: { ...getAuthHeaders() },
      }),
      fetch(getApiUrl('/api/projects'), {
        headers: { ...getAuthHeaders() },
      }),
    ]);

    const tasksJson = await tasksRes.json().catch(() => ({}));
    const projectsJson = await projectsRes.json().catch(() => ({}));
    const assignedTasks: Task[] = tasksRes.ok && Array.isArray(tasksJson.data) ? tasksJson.data : [];
    const allProjects: Project[] = projectsRes.ok && Array.isArray(projectsJson.data) ? projectsJson.data : [];
    const assignedProjects = allProjects.filter((p) => isEmployeeAssignedToProject(employee, p));

    return {
      employee,
      workSummary: {
        assignedProjects: assignedProjects.length,
        activeTasks: assignedTasks.filter((t) => t.status !== 'Completed').length,
        completedTasks: assignedTasks.filter((t) => t.status === 'Completed').length,
      },
    };
  },

  /**
   * Update permitted self-service profile fields in local mock store
   */
  async updateEmployeeSelfProfile(
    idOrEmpIdOrEmail: string,
    payload: EmployeeSelfProfileUpdatePayload
  ): Promise<Employee> {
    const updated = await this.updateEmployee(idOrEmpIdOrEmail, {
      name: payload.name,
      phone: payload.phone,
      address: payload.address,
      avatar: payload.avatar,
    });
    localStorage.setItem('exofo_user_name', updated.name);
    return updated;
  },

  /**
   * Change employee password securely in MongoDB
   */
  async changeEmployeePassword(
    idOrEmpIdOrEmail: string,
    payload: EmployeeChangePasswordPayload
  ): Promise<{ success: boolean; message: string }> {
    const { currentPassword, newPassword, confirmNewPassword } = payload;
    if (newPassword !== confirmNewPassword) {
      throw new Error('New password and confirmation do not match.');
    }

    const res = await fetch(getApiUrl(`/api/employees/${encodeURIComponent(idOrEmpIdOrEmail)}/change-password`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Password update failed.');
    }

    return { success: true, message: json.message || 'Password updated successfully.' };
  },

  /**
   * Permanently delete an employee from MongoDB (and remove from local cache)
   */
  async deleteEmployee(idOrEmpId: string): Promise<void> {
    const res = await fetch(getApiUrl(`/api/employees/${encodeURIComponent(idOrEmpId)}`), {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to delete employee from database.');
    }

    const employees = mockStore.getEmployees();
    const filtered = employees.filter((emp) => !matchesEmployee(emp, idOrEmpId));
    if (filtered.length !== employees.length) {
      mockStore.saveEmployees(filtered);
    }
  },

  /**
   * Verify employee login password against MongoDB backend
   */
  async verifyEmployeeLoginPassword(idOrEmpId: string, plainPassword: string): Promise<boolean> {
    try {
      const res = await fetch(getApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId: idOrEmpId, password: plainPassword }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
