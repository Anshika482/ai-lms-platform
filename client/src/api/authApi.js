import { apiRequest } from './client.js';

export const loginUser = (credentials) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const registerStudent = (payload) =>
  apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const registerInstructor = (payload) =>
  apiRequest('/auth/register-instructor', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const fetchCurrentUser = () => apiRequest('/auth/me');

export const logoutUser = () =>
  apiRequest('/auth/logout', {
    method: 'POST',
  });
