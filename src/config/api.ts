export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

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
