import { apiRequest } from './client.js';

export const fetchStudentResults = ({ page = 1, limit = 10 } = {}) =>
  apiRequest(`/results?page=${page}&limit=${limit}`);

export const fetchStudentResultById = (attemptId) => apiRequest(`/results/${attemptId}`);
