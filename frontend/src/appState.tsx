import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  clearSession,
  loadSession,
  saveSession,
  toSession,
  type DemoAccount,
  type KeyValueStore,
  type Session,
} from './session';

/**
 * App-level state that must survive going through the login screen: who is logged in
 * (kept in sessionStorage so a reload keeps it, and so each tab can be a different person).
 */
export interface AppState {
  session: Session | null;
  signIn: (account: DemoAccount) => void;
  signOut: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

function browserStore(): KeyValueStore | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession(browserStore()));

  const signIn = useCallback((account: DemoAccount) => {
    const next = toSession(account);
    saveSession(browserStore(), next);
    setSession(next);
  }, []);

  const signOut = useCallback(() => {
    clearSession(browserStore());
    setSession(null);
  }, []);

  const value = useMemo<AppState>(
    () => ({ session, signIn, signOut }),
    [session, signIn, signOut]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
