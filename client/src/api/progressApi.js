import { apiRequest } from './client.js';

export const fetchStudentProgress = () => apiRequest('/progress');
