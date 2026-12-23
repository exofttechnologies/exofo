import { Project, ProjectFeature, ProjectEmployee, ProjectCredential, ProjectInvoice, Employee } from '../types';
import { getApiUrl, getAuthHeaders } from '../config/api';
import { employeeService } from './employeeService';
import { isEmployeeAssignedToProject, mockStore, norm } from './mockStore';

export interface EmployeeProjectsSummary {
  total: number;
  inProgress: number;
  completed: number;
  notStarted: number;
  onHold: number;
}

export interface EmployeeProjectsResponse {
  employee: Employee;
  summary: EmployeeProjectsSummary;
  projects: Project[];
}

export interface EmployeeProjectFilterParams {
  search?: string;
  status?: string;
}

function matchesProject(project: Project, idOrCode: string): boolean {
  const target = norm(idOrCode);
  return norm(project.id) === target || norm(project.projectCode) === target;
}

function generateNextProjectCode(projects: Project[]): string {
  const maxNum = projects.reduce((max, p) => {
    const match = (p.projectCode || '').match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return Math.max(max, num);
  }, 0);
  return `PRJ${String(maxNum + 1).padStart(3, '0')}`;
}

export const projectService = {
  /**
   * Retrieve only projects assigned to the authenticated employee from MongoDB backend API
   */
  async getEmployeeProjects(
    employeeIdOrEmail: string,
    filters?: EmployeeProjectFilterParams
  ): Promise<EmployeeProjectsResponse> {
    const [employee, allProjects] = await Promise.all([
      employeeService.resolveEmployeeProfile(employeeIdOrEmail),
      this.getAllProjects(),
    ]);
    const assigned = allProjects.filter((p) => isEmployeeAssignedToProject(employee, p));

    const summary: EmployeeProjectsSummary = {
      total: assigned.length,
      inProgress: assigned.filter((p) => p.status === 'In Progress').length,
      completed: assigned.filter((p) => p.status === 'Completed').length,
      notStarted: assigned.filter((p) => p.status === 'Not Started').length,
      onHold: assigned.filter((p) => p.status === 'On Hold').length,
    };

    let filtered = assigned;
    if (filters?.status && filters.status !== 'All') {
      filtered = filtered.filter((p) => norm(p.status) === norm(filters.status));
    }
    if (filters?.search && filters.search.trim()) {
      const q = norm(filters.search);
      filtered = filtered.filter(
        (p) =>
          norm(p.name).includes(q) ||
          norm(p.projectCode).includes(q) ||
          norm(p.description).includes(q) ||
          norm(p.client?.name).includes(q) ||
          norm(p.client?.company).includes(q)
      );
    }

    return {
      employee,
      summary,
      projects: filtered,
    };
  },

  /**
   * Fetch all projects from backend API
   */
  async getAllProjects(filters?: { status?: string; search?: string; priority?: string }): Promise<Project[]> {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== 'All') params.set('status', filters.status);
    if (filters?.priority && filters.priority !== 'All') params.set('priority', filters.priority);
    if (filters?.search && filters.search.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    const res = await fetch(getApiUrl(`/api/projects${qs ? `?${qs}` : ''}`), {
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch projects');
    }
    return json.data || [];
  },

  /**
   * Fetch a single project by ID or Code from backend API
   */
  async getProjectById(projectId: string): Promise<Project | null> {
    const res = await fetch(getApiUrl(`/api/projects/${encodeURIComponent(projectId)}`), {
      headers: { ...getAuthHeaders() },
    });
    if (res.status === 404) return null;
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch project');
    }
    return json.data || null;
  },

  /**
   * Create a new project in local mock store
   */
  async createProject(projectData: Partial<Project>): Promise<Project> {
    const projects = mockStore.getProjects();
    const newProject: Project = {
      id: projectData.id || `proj-${Date.now()}`,
      projectCode: projectData.projectCode || generateNextProjectCode(projects),
      name: projectData.name || 'Untitled Project',
      description: projectData.description || '',
      category: projectData.category || 'General',
      status: projectData.status || 'Not Started',
      priority: projectData.priority || 'Medium',
      progress: projectData.progress ?? 0,
      iconName: projectData.iconName || 'Monitor',
      startDate: projectData.startDate || new Date().toISOString().split('T')[0],
      expectedCompletionDate: projectData.expectedCompletionDate || '',
      client: projectData.client || { name: '', phone: '', email: '', address: '' },
      features: projectData.features || [],
      assignedEmployees: projectData.assignedEmployees || [],
      phases: projectData.phases || [],
      documents: projectData.documents || [],
      credentials: projectData.credentials || [],
      invoices: projectData.invoices || [],
      budget: projectData.budget,
      spent: projectData.spent,
      timeline: projectData.timeline,
      teamSize: projectData.teamSize,
      teamMembers: projectData.teamMembers,
      milestones: projectData.milestones,
    };

    mockStore.saveProjects([newProject, ...projects]);
    return newProject;
  },

  /**
   * Update an existing project in MongoDB via backend API (and sync local cache)
   */
  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    const res = await fetch(getApiUrl(`/api/projects/${encodeURIComponent(projectId)}`), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.message || 'Failed to update project.');
    }

    const updated: Project = json.data;
    const projects = mockStore.getProjects();
    const idx = projects.findIndex((p) => matchesProject(p, projectId) || matchesProject(p, updated.id));
    if (idx !== -1) {
      const next = [...projects];
      next[idx] = updated;
      mockStore.saveProjects(next);
    }
    return updated;
  },

  /**
   * Move a project to Trash (soft delete in MongoDB)
   */
  async moveProjectToTrash(projectId: string): Promise<Project> {
    const res = await fetch(getApiUrl(`/api/projects/${encodeURIComponent(projectId)}`), {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to move project to trash.');
    }
    const projects = mockStore.getProjects();
    const next = projects.filter((p) => !matchesProject(p, projectId));
    if (next.length !== projects.length) {
      mockStore.saveProjects(next);
    }
    return json.data;
  },

  /**
   * Fetch all deleted (trashed) projects from MongoDB
   */
  async getTrashedProjects(): Promise<Project[]> {
    const res = await fetch(getApiUrl('/api/projects/trash'), {
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to load trash.');
    }
    return json.data || [];
  },

  /**
   * Restore (retrieve) a trashed project back to active projects in MongoDB
   */
  async restoreProject(projectId: string): Promise<Project> {
    const res = await fetch(getApiUrl(`/api/projects/${encodeURIComponent(projectId)}/restore`), {
      method: 'POST',
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to restore project.');
    }
    return json.data;
  },

  /**
   * Permanently delete a single project from Trash in MongoDB
   */
  async permanentlyDeleteProject(projectId: string): Promise<void> {
    const res = await fetch(getApiUrl(`/api/projects/${encodeURIComponent(projectId)}/permanent`), {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to permanently delete project.');
    }
  },

  /**
   * Permanently clear all projects from Trash in MongoDB
   */
  async clearProjectTrash(): Promise<number> {
    const res = await fetch(getApiUrl('/api/projects/trash/clear'), {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to clear trash.');
    }
    return json.deletedCount ?? 0;
  },

  /**
   * Delete a project from local mock store
   */
  async deleteProject(projectId: string): Promise<boolean> {
    const projects = mockStore.getProjects();
    const next = projects.filter((p) => !matchesProject(p, projectId));
    if (next.length === projects.length) return false;
    mockStore.saveProjects(next);
    return true;
  },

  /**
   * Employee self-service project detail update (supports 2 or 3 arguments)
   */
  async updateEmployeeProjectDetails(
    arg1: string,
    arg2: string | Partial<Project>,
    arg3?: Partial<Project>
  ): Promise<Project> {
    const projectId = typeof arg2 === 'string' ? arg2 : arg1;
    const updates = typeof arg2 === 'string' ? (arg3 || {}) : (arg2 as Partial<Project>);
    return this.updateProject(projectId, updates);
  },

  /**
   * Add a feature to a project
   */
  async addFeature(projectId: string, featureData: Omit<ProjectFeature, 'id'>): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const newFeature: ProjectFeature = {
      ...featureData,
      id: `feat-${Date.now()}`,
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    const updatedFeatures = [...(project.features || []), newFeature];
    return this.updateProject(projectId, { features: updatedFeatures });
  },

  /**
   * Update a feature
   */
  async updateFeature(projectId: string, featureId: string, updates: Partial<ProjectFeature>): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const updatedFeatures = (project.features || []).map((f) =>
      f.id === featureId
        ? { ...f, ...updates, lastUpdated: new Date().toISOString().split('T')[0] }
        : f
    );

    return this.updateProject(projectId, { features: updatedFeatures });
  },

  /**
   * Delete a feature from a project
   */
  async deleteFeature(projectId: string, featureId: string): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const updatedFeatures = (project.features || []).filter((f) => f.id !== featureId);
    return this.updateProject(projectId, { features: updatedFeatures });
  },

  /**
   * Assign employee to project
   */
  async assignEmployee(projectId: string, employeeData: Omit<ProjectEmployee, 'id'> & { id?: string }): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const newEmp: ProjectEmployee = {
      ...employeeData,
      id: employeeData.id || `pe-${Date.now()}`,
      assignedDate: new Date().toISOString().split('T')[0],
    };

    const existing = project.assignedEmployees || [];
    const index = existing.findIndex((e) => e.id === newEmp.id || (e.email && norm(e.email) === norm(newEmp.email)));

    const updatedEmployees =
      index >= 0
        ? existing.map((e, i) => (i === index ? { ...e, ...newEmp } : e))
        : [...existing, newEmp];

    return this.updateProject(projectId, { assignedEmployees: updatedEmployees });
  },

  /**
   * Bulk assign employees to project
   */
  async assignEmployees(projectId: string, employeeIds: string[]): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const allEmps = await employeeService.getEmployees();
    const assigned: ProjectEmployee[] = employeeIds.map((id) => {
      const emp = allEmps.find(
        (e) => norm(e.id) === norm(id) || norm(e.employeeId) === norm(id) || norm(e.email) === norm(id)
      );
      return {
        id: emp?.id || id,
        name: emp?.name || 'Project Member',
        initials: emp?.initials || 'EM',
        designation: emp?.designation || 'Specialist',
        projectRole: emp?.projectRole || emp?.designation || 'Specialist',
        email: emp?.email || '',
        phone: emp?.phone || '',
        currentTaskCount: emp?.currentTaskCount || 0,
        assignedDate: new Date().toISOString().split('T')[0],
      };
    });

    return this.updateProject(projectId, { assignedEmployees: assigned });
  },

  /**
   * Remove assigned employee from project
   */
  async removeEmployee(projectId: string, employeeId: string): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const target = norm(employeeId);
    const updated = (project.assignedEmployees || []).filter((e: any) => {
      const matchesId = e.id && norm(e.id) === target;
      const matchesCode = e.employeeId && norm(e.employeeId) === target;
      const matchesEmail = e.email && norm(e.email) === target;
      return !(matchesId || matchesCode || matchesEmail);
    });
    return this.updateProject(projectId, { assignedEmployees: updated });
  },

  /**
   * Add credential to project
   */
  async addCredential(projectId: string, credData: Omit<ProjectCredential, 'id'>): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const newCred: ProjectCredential = {
      ...credData,
      id: `cred-${Date.now()}`,
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    const updated = [...(project.credentials || []), newCred];
    return this.updateProject(projectId, { credentials: updated });
  },

  /**
   * Delete credential from project
   */
  async deleteCredential(projectId: string, credentialId: string): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const updated = (project.credentials || []).filter((c) => c.id !== credentialId);
    return this.updateProject(projectId, { credentials: updated });
  },

  /**
   * Add invoice to project
   */
  async addInvoice(projectId: string, invoiceData: Omit<ProjectInvoice, 'id'>): Promise<Project> {
    const project = await this.getProjectById(projectId);
    if (!project) throw new Error('Project not found');

    const newInv: ProjectInvoice = {
      ...invoiceData,
      id: `inv-${Date.now()}`,
    };

    const updated = [...(project.invoices || []), newInv];
    return this.updateProject(projectId, { invoices: updated });
  },
};
