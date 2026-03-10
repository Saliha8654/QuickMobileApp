import React, { createContext, useContext, useState, useEffect } from 'react';
import { AdminInfo, adminAuthApi } from '../services/api';

interface AuthContextType {
  token: string | null;
  admin: AdminInfo | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    console.log(`[useAuth] Attempting login for ${email}`);
    try {
      const res = await adminAuthApi.login(email, password);
      console.log(`[useAuth] Login successful, token:`, res.token);
      setToken(res.token);
      setAdmin(res.admin);
    } catch (e) {
      console.error(`[useAuth] Login failed:`, e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email: string, username: string, password: string) => {
    setIsLoading(true);
    console.log(`[useAuth] Attempting signup for ${email} (${username})`);
    try {
      const res = await adminAuthApi.signup(email, username, password);
      console.log(`[useAuth] Signup successful, token:`, res.token);
      setToken(res.token);
      setAdmin(res.admin);
    } catch (e) {
      console.error(`[useAuth] Signup failed:`, e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    console.log('[useAuth] Attempting logout');
    if (token) {
      try {
        await adminAuthApi.logout(token);
        console.log('[useAuth] Logout API call successful');
      } catch (e) {
        console.error('[useAuth] Logout API call failed:', e);
      }
    }
    setToken(null);
    setAdmin(null);
    console.log('[useAuth] Auth state cleared');
  };

  return (
    <AuthContext.Provider value={{ token, admin, login, signup, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
