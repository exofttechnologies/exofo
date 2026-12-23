import { AdminProfile, Employee, Project, Task } from '../types';

const LEGACY_KEYS = [
  'exofo_mock_projects_v1',
  'exofo_mock_employees_v1',
  'exofo_mock_tasks_v1',
  'exofo_mock_admin_profile_v1',
  'exofo_mock_passwords_v1',
  'exofo_passwords_v2',
];

// Purge any legacy frontend mock/password keys from localStorage
try {
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
} catch {
  // Ignore unavailable storage
}

const STORAGE_KEYS = {
  projects: 'exofo_projects_v2',
  employees: 'exofo_employees_v2',
  tasks: 'exofo_tasks_v2',
  adminProfile: 'exofo_admin_profile_v2',
} as const;

const EMPTY_ADMIN_PROFILE: AdminProfile = {
  id: 'admin',
  name: 'Administrator',
  initials: 'AD',
  email: '',
  phone: '',
  designation: 'Administrator',
  company: 'Exofo',
  accountCreatedAt: '',
  unreadNotifications: 0,
  twoFactorEnabled: false,
};

function readStorage<T>(key: string, seed: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // Corrupted or unavailable storage
  }
  return seed;
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EX'
  );
}

export function norm(value?: string | null): string {
  return (value || '').trim().toLowerCase();
}

export function matchesEmployee(emp: Employee, identifier?: string | null): boolean {
  const target = norm(identifier);
  if (!target) return false;
  return (
    norm(emp.id) === target ||
    norm(emp.employeeId) === target ||
    norm(emp.email) === target
  );
}

export function isEmployeeAssignedToProject(emp: Employee, proj: Project): boolean {
  const empKeys = new Set([norm(emp.id), norm(emp.employeeId), norm(emp.email)].filter(Boolean));
  const inProjectList = (proj.assignedEmployees || []).some(
    (pe) =>
      empKeys.has(norm(pe.id)) ||
      empKeys.has(norm(pe.employeeId)) ||
      empKeys.has(norm(pe.email)) ||
      (pe.name && norm(pe.name) === norm(emp.name))
  );
  if (inProjectList) return true;

  return (emp.assignedProjects || []).some(
    (ap) =>
      norm(ap) === norm(proj.id) ||
      norm(ap) === norm(proj.projectCode) ||
      norm(ap) === norm(proj.name)
  );
}

export function isTaskAssignedToEmployee(emp: Employee, task: Task): boolean {
  const empKeys = new Set([norm(emp.id), norm(emp.employeeId), norm(emp.email)].filter(Boolean));
  const empName = norm(emp.name);
  if (
    empKeys.has(norm(task.assignedEmployeeId)) ||
    empKeys.has(norm(task.assignedEmployeeEmail)) ||
    (!!task.assignedEmployeeName && norm(task.assignedEmployeeName) === empName)
  ) {
    return true;
  }
  if (Array.isArray(task.assignedEmployees)) {
    return task.assignedEmployees.some(
      (a) =>
        empKeys.has(norm(a.id)) ||
        empKeys.has(norm(a.employeeId)) ||
        empKeys.has(norm(a.email)) ||
        (!!a.name && norm(a.name) === empName)
    );
  }
  return false;
}

export const mockStore = {
  getProjects(): Project[] {
    return readStorage<Project[]>(STORAGE_KEYS.projects, []);
  },

  saveProjects(projects: Project[]): void {
    writeStorage(STORAGE_KEYS.projects, projects);
  },

  getEmployees(): Employee[] {
    return readStorage<Employee[]>(STORAGE_KEYS.employees, []);
  },

  saveEmployees(employees: Employee[]): void {
    writeStorage(STORAGE_KEYS.employees, employees);
  },

  getTasks(): Task[] {
    return readStorage<Task[]>(STORAGE_KEYS.tasks, []);
  },

  saveTasks(tasks: Task[]): void {
    writeStorage(STORAGE_KEYS.tasks, tasks);
  },

  getAdminProfile(): AdminProfile {
    return readStorage<AdminProfile>(STORAGE_KEYS.adminProfile, { ...EMPTY_ADMIN_PROFILE });
  },

  saveAdminProfile(profile: AdminProfile): void {
    writeStorage(STORAGE_KEYS.adminProfile, profile);
  },

  resetAll(): void {
    Object.values(STORAGE_KEYS).forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore
      }
    });
  },
};
