'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, SIGNED_OUT_EVENT } from '@/lib/api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  /** The services this person can sign in with, besides a password. */
  connections: string[];
}

/** `unavailable` means the server did not answer, so we don't know who this is. */
type AuthStatus = 'loading' | 'signed-in' | 'signed-out' | 'unavailable';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  reload: () => Promise<void>;
  login: (input: { email: string; password: string; remember: boolean }) => Promise<void>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    invitation?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthState = Pick<AuthContextValue, 'status' | 'user'>;

async function fetchAuthState(): Promise<AuthState> {
  try {
    const { data } = await api<{ data: AuthUser }>('GET', '/api/user');
    return { status: 'signed-in', user: data };
  } catch (error) {
    const signedOut = error instanceof ApiError && error.status === 401;
    return { status: signedOut ? 'signed-out' : 'unavailable', user: null };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null });

  useEffect(() => {
    let cancelled = false;
    fetchAuthState().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleSignedOut = () => setState({ status: 'signed-out', user: null });
    window.addEventListener(SIGNED_OUT_EVENT, handleSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, handleSignedOut);
  }, []);

  const reload = useCallback(async () => setState(await fetchAuthState()), []);

  const login = useCallback<AuthContextValue['login']>(
    async (input) => {
      await api('POST', '/api/login', input);
      await reload();
    },
    [reload]
  );

  const register = useCallback<AuthContextValue['register']>(
    async (input) => {
      await api('POST', '/api/register', input);
      await reload();
    },
    [reload]
  );

  const logout = useCallback(async () => {
    try {
      await api('POST', '/api/logout');
    } catch (error) {
      // 401: the session had already ended.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    setState({ status: 'signed-out', user: null });
  }, []);

  const value = useMemo(
    () => ({ ...state, reload, login, register, logout }),
    [state, reload, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
