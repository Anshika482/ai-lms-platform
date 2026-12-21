import { apiRequest } from './client.js';

export const fetchPendingInstructors = () => apiRequest('/admin/instructors/pending');

export const fetchInstructors = ({ page = 1, limit = 10, status } = {}) => {
  const query = new URLSearchParams({ page, limit });
  if (status) query.set('status', status);
  return apiRequest(`/admin/instructors?${query.toString()}`);
};

export const approveInstructor = (id) =>
  apiRequest(`/admin/instructors/${id}/approve`, { method: 'PATCH' });

export const rejectInstructor = (id, reason) =>
  apiRequest(`/admin/instructors/${id}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });

export const suspendInstructor = (id, reason) =>
  apiRequest(`/admin/instructors/${id}/suspend`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
