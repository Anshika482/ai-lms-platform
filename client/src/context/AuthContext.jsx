import { createContext, useCallback, useEffect, useState } from 'react';
import {
  clearAuthMode,
  clearStoredToken,
  getStoredToken,
  setAuthMode,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/client.js';
import { fetchCurrentUser, loginUser, demoLoginUser, logoutUser, registerStudent } from '../api/authApi.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    clearStoredToken();
    clearAuthMode();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
  }, [clearSession]);

  useEffect(() => {
    const hydrateUser = async () => {
      const token = getStoredToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await fetchCurrentUser();
        setUser(data.user);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };
    hydrateUser();
  }, [clearSession]);

  const login = async (credentials) => {
    setAuthMode('standard');
    const data = await loginUser(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (role) => {
    try {
      const data = await demoLoginUser(role);
      setAuthMode('demo');
      setStoredToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      if (!getStoredToken()) {
        clearAuthMode();
      }
      throw err;
    }
  };

  const register = async (payload) => {
    setAuthMode('standard');
    const data = await registerStudent(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore network errors on stateless logout
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, demoLogin, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
