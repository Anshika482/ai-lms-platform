const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const TOKEN_KEY = 'ai_lms_token';

export const getStoredToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => sessionStorage.removeItem(TOKEN_KEY);

let onUnauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedHandler = handler;
};

export const apiRequest = async (endpoint, options = {}) => {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401 && onUnauthorizedHandler) {
    onUnauthorizedHandler();
  }

  if (!response.ok) {
    const message =
      data.message ||
      (Array.isArray(data.details) && data.details.map((d) => d.message || d).join(', ')) ||
      'Request failed';
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};
