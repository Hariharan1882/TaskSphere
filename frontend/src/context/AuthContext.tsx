import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import type { UserDto } from '../types';

interface AuthContextValue {
  user: UserDto | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, jobTitle?: string) => Promise<void>;
  logout: () => void;
  setUser: (user: UserDto) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('tasksphere_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('tasksphere:unauthorized', onUnauthorized);
    return () => window.removeEventListener('tasksphere:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('tasksphere_token');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('tasksphere_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const register = async (fullName: string, email: string, password: string, jobTitle?: string) => {
    const res = await authApi.register({ fullName, email, password, jobTitle });
    localStorage.setItem('tasksphere_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem('tasksphere_token');
    localStorage.removeItem('tasksphere_active_workspace');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
