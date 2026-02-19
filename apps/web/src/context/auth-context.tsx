'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { api, storeTokens, clearTokens, hasTokens } from '@/lib/api';

interface User {
  id: string;
  name: string;
  emailOrPhone: string;
  role: 'student' | 'teacher' | 'super_admin';
}

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Login and store tokens */
  login: (emailOrPhone: string, password: string) => Promise<void>;
  /** Register and store tokens */
  register: (name: string, emailOrPhone: string, password: string) => Promise<void>;
  /** Logout and clear tokens */
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, check for existing session
  useEffect(() => {
    if (hasTokens()) {
      api
        .get<User>('/auth/me')
        .then(setUser)
        .catch(() => {
          clearTokens();
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (emailOrPhone: string, password: string) => {
    const data = await api.post<{
      accessToken: string;
      refreshToken: string;
      user: User;
    }>('/auth/login', { emailOrPhone, password });

    storeTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, []);

  const register = useCallback(
    async (name: string, emailOrPhone: string, password: string) => {
      const data = await api.post<{
        accessToken: string;
        refreshToken: string;
        user: User;
      }>('/auth/register', { name, emailOrPhone, password });

      storeTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
    },
    [],
  );

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Hook to access auth state */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
