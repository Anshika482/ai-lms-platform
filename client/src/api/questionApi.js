import { apiRequest } from './client.js';

export const fetchQuestions = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') query.set(k, v);
  });
  return apiRequest(`/questions?${query.toString()}`);
};

export const createQuestion = (payload) =>
  apiRequest('/questions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const approveQuestion = (id) =>
  apiRequest(`/questions/${id}/approve`, { method: 'PATCH' });

export const rejectQuestion = (id) =>
  apiRequest(`/questions/${id}/reject`, { method: 'PATCH' });

export const updateQuestion = (id, payload) =>
  apiRequest(`/questions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deleteQuestion = (id) =>
  apiRequest(`/questions/${id}`, { method: 'DELETE' });
