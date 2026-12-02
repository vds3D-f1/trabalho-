import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AdminUser } from '@adflow/shared';
import { adflowApi, getStoredToken, setStoredToken } from './api';

interface AuthContextValue {
  admin: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    adflowApi
      .me()
      .then((res) => setAdmin(res.admin))
      .catch(() => {
        setStoredToken(null);
        setAdmin(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await adflowApi.login(email, password);
    setStoredToken(res.token);
    setAdmin(res.admin);
  };

  const logout = async () => {
    try {
      await adflowApi.logout();
    } catch {
      // ignora erro se sessão já expirou
    }
    setStoredToken(null);
    setAdmin(null);
  };

  return <AuthContext.Provider value={{ admin, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
