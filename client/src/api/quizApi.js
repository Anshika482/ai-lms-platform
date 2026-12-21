import { apiRequest } from './client.js';

export const fetchInstructorQuizzes = ({ page = 1, limit = 10, courseId, status } = {}) => {
  const query = new URLSearchParams({ page, limit });
  if (courseId) query.set('courseId', courseId);
  if (status) query.set('status', status);
  return apiRequest(`/quizzes/instructor?${query.toString()}`);
};

export const createQuiz = (payload) =>
  apiRequest('/quizzes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateQuiz = (id, payload) =>
  apiRequest(`/quizzes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const publishQuiz = (id) =>
  apiRequest(`/quizzes/${id}/publish`, { method: 'PATCH' });

export const unpublishQuiz = (id) =>
  apiRequest(`/quizzes/${id}/unpublish`, { method: 'PATCH' });

export const archiveQuiz = (id) =>
  apiRequest(`/quizzes/${id}/archive`, { method: 'PATCH' });

export const deleteQuiz = (id) =>
  apiRequest(`/quizzes/${id}`, { method: 'DELETE' });
