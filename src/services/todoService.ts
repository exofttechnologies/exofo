import { getApiUrl, getAuthHeaders } from '../config/api';

export interface DailyTodoItem {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
  completed: boolean;
  createdAt?: string;
}

export const todoService = {
  async getTodos(date: string): Promise<DailyTodoItem[]> {
    const res = await fetch(getApiUrl(`/api/todos?date=${encodeURIComponent(date)}`), {
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to load daily to-do list.');
    }
    return json.data || [];
  },

  async getTodoDates(): Promise<string[]> {
    const res = await fetch(getApiUrl('/api/todos/dates'), {
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      return [];
    }
    return json.data || [];
  },

  async createTodo(date: string, text: string): Promise<DailyTodoItem> {
    const res = await fetch(getApiUrl('/api/todos'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ date, text }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.message || 'Failed to add to-do item.');
    }
    return json.data;
  },

  async updateTodo(
    id: string,
    updates: { completed?: boolean; text?: string }
  ): Promise<DailyTodoItem> {
    const res = await fetch(getApiUrl(`/api/todos/${encodeURIComponent(id)}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.message || 'Failed to update to-do item.');
    }
    return json.data;
  },

  async deleteTodo(id: string): Promise<void> {
    const res = await fetch(getApiUrl(`/api/todos/${encodeURIComponent(id)}`), {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to delete to-do item.');
    }
  },
};
