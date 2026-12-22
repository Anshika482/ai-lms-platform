import { apiRequest } from './client.js';

export const fetchInstructorStudents = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const query = qs.toString();
  return apiRequest(`/instructor/students${query ? `?${query}` : ''}`);
};

export const fetchInstructorStudentDetail = (studentId) =>
  apiRequest(`/instructor/students/${studentId}`);

export const fetchInstructorAttemptDetail = (attemptId) =>
  apiRequest(`/instructor/attempts/${attemptId}`);

export const submitInstructorAnswerReview = (attemptId, answerId, payload) =>
  apiRequest(`/instructor/attempts/${attemptId}/answers/${answerId}/review`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
