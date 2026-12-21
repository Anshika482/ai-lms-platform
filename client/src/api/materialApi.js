import { apiRequest } from './client.js';

export const fetchCourseMaterials = (courseId, { page = 1, limit = 20 } = {}) =>
  apiRequest(`/materials/course/${courseId}?page=${page}&limit=${limit}`);

export const fetchMaterialById = (id) => apiRequest(`/materials/${id}`);

export const uploadMaterial = (courseId, file) => {
  const formData = new FormData();
  formData.append('courseId', courseId);
  formData.append('file', file);

  return apiRequest('/materials/upload', {
    method: 'POST',
    body: formData,
  });
};

export const processMaterial = (id) =>
  apiRequest(`/materials/${id}/process`, {
    method: 'POST',
  });

export const fetchProcessingStatus = (id) =>
  apiRequest(`/materials/${id}/processing-status`);

export const deleteMaterial = (id) =>
  apiRequest(`/materials/${id}`, {
    method: 'DELETE',
  });
