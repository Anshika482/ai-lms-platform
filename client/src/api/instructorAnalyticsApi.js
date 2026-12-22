import { apiRequest, getAuthMode, getStoredToken } from './client.js';

const buildQuery = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  return qs.toString();
};

export const fetchInstructorAnalytics = (params = {}) => {
  const query = buildQuery(params);
  return apiRequest(`/instructor/analytics${query ? `?${query}` : ''}`);
};

export const downloadInstructorAnalyticsCsv = async (type, params = {}) => {
  const query = buildQuery({ ...params, type });
  const baseUrl =
    getAuthMode() === 'demo'
      ? import.meta.env.VITE_DEMO_API_URL
      : import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  const token = getStoredToken();

  const res = await fetch(`${baseUrl}/instructor/analytics/export?${query}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Failed to export CSV');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `learnova-analytics-${type}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
