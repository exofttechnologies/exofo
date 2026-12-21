import { AdminProfile } from '../types';
import { getApiUrl, getAuthHeaders } from '../config/api';
import { getInitials, mockStore } from './mockStore';

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export const adminProfileService = {
  /**
   * Get signed-in admin profile from MongoDB API (falls back to cached profile metadata if offline)
   */
  async getProfile(): Promise<AdminProfile> {
    try {
      const res = await fetch(getApiUrl('/api/profile'), {
        headers: { ...getAuthHeaders() },
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && json.data) {
          mockStore.saveAdminProfile(json.data);
          return json.data;
        }
      }
    } catch {
      // Backend unreachable; fall back to cached display profile (no passwords stored)
    }

    const name = localStorage.getItem('exofo_user_name') || 'Administrator';
    const email = localStorage.getItem('exofo_user_email') || '';
    const cached = mockStore.getAdminProfile();
    return {
      ...cached,
      name: cached.name || name,
      email: cached.email || email,
      initials: cached.initials || getInitials(name),
    };
  },

  /**
   * Update admin profile information in MongoDB
   */
  async updateProfile(updates: Partial<AdminProfile>): Promise<AdminProfile> {
    const res = await fetch(getApiUrl('/api/profile'), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to update profile.');
    }

    mockStore.saveAdminProfile(json.data);
    localStorage.setItem('exofo_user_name', json.data.name);
    if (json.data.email) {
      localStorage.setItem('exofo_user_email', json.data.email);
    }

    return json.data;
  },

  /**
   * Change admin password securely in MongoDB
   */
  async changePassword(payload: ChangePasswordPayload): Promise<{ success: boolean; message: string }> {
    const { currentPassword, newPassword, confirmNewPassword } = payload;

    if (!currentPassword) {
      throw new Error('Current password is required.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters long.');
    }
    if (newPassword !== confirmNewPassword) {
      throw new Error('New password and confirmation do not match.');
    }

    const res = await fetch(getApiUrl('/api/profile/change-password'), {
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
};
