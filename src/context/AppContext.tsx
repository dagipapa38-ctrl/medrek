import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AgencyProfile,
  BrandProfile,
  CreatorProfile,
  CurrencyCode,
  LanguageCode,
  PlanDefinition,
  PlanTierId,
  UserRole,
} from '../shared/types';
import { TRANSLATIONS } from '../i18n/translations';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  emailVerified: boolean;
  planId: PlanTierId;
  subscriptionActive: boolean;
  subscriptionExpiresAt: string | null;
  effectivePlan: PlanDefinition & { subscriptionActive: boolean; expiresAt: string | null };
  creatorProfile: CreatorProfile | null;
  agencyProfile: AgencyProfile | null;
  brandProfile: BrandProfile | null;
}

interface AppContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  token: string | null;
  user: SessionUser | null;
  authLoading: boolean;
  setSession: (token: string, user: SessionUser) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  apiFetch: <T = any>(url: string, options?: RequestInit) => Promise<T>;
  compareIds: string[];
  toggleCompare: (creatorId: string) => void;
  clearCompare: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('medrek_lang');
      return saved === 'am' ? 'am' : 'en';
    } catch {
      return 'en';
    }
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('medrek_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [currency, setCurrency] = useState<CurrencyCode>('ETB');
  // Session token kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('medrek_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('medrek_lang', lang);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const t = useCallback(
    (key: string) => TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key,
    [language]
  );

  const apiFetch = useCallback(
    async <T = any>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
      }
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers, credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  const setSession = useCallback((newToken: string, newUser: SessionUser) => {
    setToken(newToken);
    setUser(newUser);
  }, []);

  const refreshUser = useCallback(async () => {
    setAuthLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/me', { headers, credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else if (res.status === 401) {
        setToken(null);
        setUser(null);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [token]);

  // Restore HttpOnly cookie session on initial page load / refresh without 401 console noise
  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers,
      credentials: 'include',
    }).catch(() => {});
    setToken(null);
    setUser(null);
  }, [token]);

  const toggleCompare = useCallback((creatorId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(creatorId)) return prev.filter((id) => id !== creatorId);
      if (prev.length >= 3) return [...prev.slice(1), creatorId];
      return [...prev, creatorId];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t,
        theme,
        toggleTheme,
        currency,
        setCurrency,
        token,
        user,
        authLoading,
        setSession,
        logout,
        refreshUser,
        apiFetch,
        compareIds,
        toggleCompare,
        clearCompare,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
