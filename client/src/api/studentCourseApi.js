import { apiRequest } from './client.js';

export const fetchPublishedCourses = ({ page = 1, limit = 10, search, category, difficulty } = {}) => {
  const query = new URLSearchParams({ page, limit });
  if (search) query.set('search', search);
  if (category) query.set('category', category);
  if (difficulty) query.set('difficulty', difficulty);
  return apiRequest(`/courses?${query.toString()}`);
};

export const fetchPublishedCourseById = (id) => apiRequest(`/courses/${id}`);

export const fetchStudentProgress = () => apiRequest('/progress');
