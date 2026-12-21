import { apiRequest } from './client.js';

export const fetchInstructorCourses = ({ page = 1, limit = 10 } = {}) =>
  apiRequest(`/courses/instructor?page=${page}&limit=${limit}`);

export const fetchCourseById = (id) => apiRequest(`/courses/${id}`);

export const createCourse = (payload) =>
  apiRequest('/courses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateCourse = (id, payload) =>
  apiRequest(`/courses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const togglePublishCourse = (id, status) =>
  apiRequest(`/courses/${id}/publish`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const deleteCourse = (id) =>
  apiRequest(`/courses/${id}`, {
    method: 'DELETE',
  });
