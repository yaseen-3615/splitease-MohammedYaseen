import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearStoredToken,
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../services/api';
import {
  deleteCurrentUser,
  fetchCurrentUser,
  googleLoginUser,
  loginUser,
  registerUser,
  updateCurrentUser,
} from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));
  const [sessionMessage, setSessionMessage] = useState('');

  const clearSession = useCallback((message = '') => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    if (message) {
      setSessionMessage(message);
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession('Your session has expired. Please sign in again.');
    });
    return () => registerUnauthorizedHandler(null);
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return null;
    }

    try {
      const res = await fetchCurrentUser();
      setUser(res.user);
      setToken(activeToken);
      return res.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setIsLoading(false);
    }
    // Run session restoration once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    setSessionMessage('');
    const res = await registerUser({ name, email, password });
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setSessionMessage('');
    const res = await loginUser({ email, password });
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    setSessionMessage('');
    const res = await googleLoginUser(credential);
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const res = await updateCurrentUser(payload);
    if (res.token) {
      setStoredToken(res.token);
      setToken(res.token);
    }
    setUser(res.user);
    return res;
  }, []);

  const deleteAccount = useCallback(
    async (payload) => {
      const res = await deleteCurrentUser(payload);
      setSessionMessage('');
      clearSession();
      return res;
    },
    [clearSession]
  );

  const logout = useCallback(() => {
    setSessionMessage('');
    clearSession();
  }, [clearSession]);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('');
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      sessionMessage,
      clearSessionMessage,
      register,
      login,
      loginWithGoogle,
      updateProfile,
      deleteAccount,
      logout,
      refreshUser,
    }),
    [
      user,
      token,
      isLoading,
      sessionMessage,
      clearSessionMessage,
      register,
      login,
      loginWithGoogle,
      updateProfile,
      deleteAccount,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
