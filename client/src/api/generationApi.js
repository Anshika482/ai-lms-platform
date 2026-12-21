import { apiRequest } from './client.js';

export const generateQuestions = (payload) =>
  apiRequest('/generation/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
