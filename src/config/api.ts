// Base API URL configuration
// In Vite development, requests use VITE_API_BASE_URL or default to Vite proxy /api -> localhost:5000
// In production builds, it falls back directly to the live production HTTPS backend URL.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '' : 'https://api.exofo.exofttechnologies.com');

export const getApiUrl = (path: string): string => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!API_BASE_URL) {
    return cleanPath;
  }
  return `${API_BASE_URL.replace(/\/+$/, '')}${cleanPath}`;
};

export const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('exofo_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};
