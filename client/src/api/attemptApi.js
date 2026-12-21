import { apiRequest } from './client.js';

export const startQuizAttempt = (quizId) =>
  apiRequest(`/quizzes/${quizId}/attempts`, { method: 'POST' });

export const fetchAttempt = (attemptId) => apiRequest(`/attempts/${attemptId}`);

export const saveAttemptAnswers = (attemptId, answers) =>
  apiRequest(`/attempts/${attemptId}/answers`, {
    method: 'PUT',
    body: JSON.stringify({ answers }),
  });

export const submitQuizAttempt = (attemptId) =>
  apiRequest(`/attempts/${attemptId}/submit`, { method: 'POST' });
