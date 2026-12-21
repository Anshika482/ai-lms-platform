import { apiRequest } from './client.js';

export const fetchStudentCourseMaterials = (courseId, { page = 1, limit = 20 } = {}) =>
  apiRequest(`/materials/course/${courseId}?page=${page}&limit=${limit}`);
