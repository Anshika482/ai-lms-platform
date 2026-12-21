import { apiRequest } from './client.js';

export const fetchStudentQuizzes = () => apiRequest('/quizzes/student');

export const fetchStudentQuizHistory = (quizId, { page = 1, limit = 10 } = {}) =>
  apiRequest(`/quizzes/${quizId}/history?page=${page}&limit=${limit}`);
