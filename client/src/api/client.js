const PRODUCTION_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const DEMO_API_URL = (import.meta.env.VITE_DEMO_API_URL || '').trim();

const TOKEN_KEY = 'ai_lms_token';
const AUTH_MODE_KEY = 'ai_lms_auth_mode';

export const getStoredToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => sessionStorage.removeItem(TOKEN_KEY);

export const getAuthMode = () => sessionStorage.getItem(AUTH_MODE_KEY) || 'standard';
export const setAuthMode = (mode) => sessionStorage.setItem(AUTH_MODE_KEY, mode);
export const clearAuthMode = () => sessionStorage.removeItem(AUTH_MODE_KEY);
export const isDemoApiConfigured = () => Boolean(DEMO_API_URL);

let onUnauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedHandler = handler;
};

export const apiRequest = async (endpoint, options = {}) => {
  const { useDemo, ...fetchOptions } = options;
  const shouldUseDemo = typeof useDemo === 'boolean' ? useDemo : getAuthMode() === 'demo';

  if (shouldUseDemo && !DEMO_API_URL) {
    const error = new Error(
      'Demo service is not configured. Set VITE_DEMO_API_URL to enable public demo login.'
    );
    error.code = 'DEMO_API_NOT_CONFIGURED';
    error.status = 503;
    throw error;
  }

  const baseUrl = shouldUseDemo ? DEMO_API_URL : PRODUCTION_API_URL;
  const token = getStoredToken();
  const isFormData = fetchOptions.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...fetchOptions.headers,
  };

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...fetchOptions,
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
