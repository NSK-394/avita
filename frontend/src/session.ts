/*
 * Demo-only "login". There is no authentication here and nothing secret is stored:
 * the session is a role and a reference held in sessionStorage so each browser tab
 * can be a different person. The backend enforces nothing based on it (docs/api.md).
 */

export type SessionRole = 'police' | 'worker' | 'school';

export interface Session {
  role: SessionRole;
  ref: string;
}

export interface DemoAccount extends Session {
  id: string;
  username: string;
  title: string;
  subtitle: string;
}

/** The password shown on the login screen. Decorative: it is never checked or stored. */
export const DEMO_PASSWORD = 'demo';

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    id: 'police',
    username: 'police.reviewer',
    role: 'police',
    ref: 'police',
    title: 'Police reviewer',
    subtitle: 'Issues clearances and approves cases',
  },
  {
    id: 'W-01',
    username: 'W-01',
    role: 'worker',
    ref: 'W-01',
    title: 'Worker W-01',
    subtitle: 'Van driver',
  },
  {
    id: 'W-02',
    username: 'W-02',
    role: 'worker',
    ref: 'W-02',
    title: 'Worker W-02',
    subtitle: 'School staff',
  },
  {
    id: 'W-03',
    username: 'W-03',
    role: 'worker',
    ref: 'W-03',
    title: 'Worker W-03',
    subtitle: 'School staff',
  },
  {
    id: 'school',
    username: 'greenfield.school',
    role: 'school',
    ref: 'greenfield-public-school',
    title: 'Greenfield Public School',
    subtitle: 'Asks for and checks clearances',
  },
];

export const SESSION_STORAGE_KEY = 'avita-demo-session';

/** The part of the Storage interface used here, so tests can pass a plain object. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function findAccount(session: Session | null): DemoAccount | null {
  if (!session) return null;
  return (
    DEMO_ACCOUNTS.find((a) => a.role === session.role && a.ref === session.ref) ?? null
  );
}

export function findAccountByUsername(username: string): DemoAccount | null {
  const wanted = username.trim().toLowerCase();
  if (!wanted) return null;
  return DEMO_ACCOUNTS.find((a) => a.username.toLowerCase() === wanted) ?? null;
}

export function toSession(account: DemoAccount): Session {
  return { role: account.role, ref: account.ref };
}

/** Reads the stored session. Anything that is not one of the demo accounts is ignored. */
export function loadSession(store: KeyValueStore | null): Session | null {
  if (!store) return null;
  try {
    const raw = store.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (typeof parsed?.role !== 'string' || typeof parsed?.ref !== 'string') return null;
    const account = findAccount(parsed as Session);
    return account ? toSession(account) : null;
  } catch {
    return null;
  }
}

export function saveSession(store: KeyValueStore | null, session: Session): void {
  store?.setItem(SESSION_STORAGE_KEY, JSON.stringify({ role: session.role, ref: session.ref }));
}

export function clearSession(store: KeyValueStore | null): void {
  store?.removeItem(SESSION_STORAGE_KEY);
}

// ---- Routing -------------------------------------------------------------

export const LOGIN_PATH = '/login';

/** URL segment of each screen (the worker screen is the wallet). */
export const ROLE_SEGMENT: Record<SessionRole, string> = {
  police: 'police',
  worker: 'wallet',
  school: 'school',
};

export const ATTACK_SEGMENT = 'attack';

export function homePath(session: Session): string {
  return `/${ROLE_SEGMENT[session.role]}/dashboard`;
}

/** The screens a role may open: its own, plus the attack demo that every logged-in role can reach. */
export function allowedSegments(session: Session): string[] {
  return [ROLE_SEGMENT[session.role], ATTACK_SEGMENT];
}

export type RouteDecision = { allowed: true } | { allowed: false; redirectTo: string };

/** No session goes to the login screen; a role asking for another role's screen goes home. */
export function guardRoute(session: Session | null, segment: string): RouteDecision {
  if (!session) return { allowed: false, redirectTo: LOGIN_PATH };
  if (allowedSegments(session).includes(segment)) return { allowed: true };
  return { allowed: false, redirectTo: homePath(session) };
}
