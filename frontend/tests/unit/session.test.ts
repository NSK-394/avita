import { describe, expect, it } from 'vitest';
import {
  DEMO_ACCOUNTS,
  SESSION_STORAGE_KEY,
  allowedSegments,
  clearSession,
  findAccountByUsername,
  guardRoute,
  homePath,
  loadSession,
  saveSession,
  toSession,
  type KeyValueStore,
  type Session,
} from '../../src/session';

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

const police: Session = { role: 'police', ref: 'police' };
const w01: Session = { role: 'worker', ref: 'W-01' };
const school: Session = { role: 'school', ref: 'greenfield-public-school' };

describe('demo accounts', () => {
  it('lists the police reviewer, three workers and Greenfield, each with a visible username', () => {
    expect(DEMO_ACCOUNTS.map((a) => a.title)).toEqual([
      'Police reviewer',
      'Worker W-01',
      'Worker W-02',
      'Worker W-03',
      'Greenfield Public School',
    ]);
    for (const a of DEMO_ACCOUNTS) expect(a.username.length).toBeGreaterThan(0);
  });

  it('finds an account by the username typed, ignoring case and spaces', () => {
    expect(findAccountByUsername(' w-02 ')?.ref).toBe('W-02');
    expect(findAccountByUsername('Police.Reviewer')?.role).toBe('police');
    expect(findAccountByUsername('nobody')).toBeNull();
    expect(findAccountByUsername('')).toBeNull();
  });
});

describe('session storage (role and ref only)', () => {
  it('saves nothing but role and ref, and reads it back', () => {
    const store = fakeStore();
    const acct = DEMO_ACCOUNTS.find((a) => a.id === 'W-01')!;
    saveSession(store, toSession(acct));
    expect(JSON.parse(store.data[SESSION_STORAGE_KEY])).toEqual({ role: 'worker', ref: 'W-01' });
    expect(store.data[SESSION_STORAGE_KEY]).not.toContain('demo');
    expect(loadSession(store)).toEqual(w01);
  });

  it('clears on log out', () => {
    const store = fakeStore();
    saveSession(store, w01);
    clearSession(store);
    expect(loadSession(store)).toBeNull();
  });

  it('ignores junk, unknown accounts and a missing store', () => {
    expect(loadSession(null)).toBeNull();
    expect(loadSession(fakeStore())).toBeNull();
    expect(loadSession(fakeStore({ [SESSION_STORAGE_KEY]: 'not json' }))).toBeNull();
    expect(
      loadSession(fakeStore({ [SESSION_STORAGE_KEY]: JSON.stringify({ role: 'police', ref: 'W-09' }) }))
    ).toBeNull();
    expect(
      loadSession(fakeStore({ [SESSION_STORAGE_KEY]: JSON.stringify({ role: 'admin', ref: 'x' }) }))
    ).toBeNull();
  });
});

describe('route guard', () => {
  it('sends a logged-out visitor to the login screen from every screen', () => {
    for (const seg of ['police', 'wallet', 'school', 'attack']) {
      expect(guardRoute(null, seg)).toEqual({ allowed: false, redirectTo: '/login' });
    }
  });

  it('gives each role its own home screen', () => {
    expect(homePath(police)).toBe('/police/dashboard');
    expect(homePath(w01)).toBe('/wallet/dashboard');
    expect(homePath(school)).toBe('/school/dashboard');
  });

  it('lets a role open its own screen and the attack demo', () => {
    expect(guardRoute(police, 'police')).toEqual({ allowed: true });
    expect(guardRoute(w01, 'wallet')).toEqual({ allowed: true });
    expect(guardRoute(school, 'school')).toEqual({ allowed: true });
    for (const s of [police, w01, school]) {
      expect(guardRoute(s, 'attack')).toEqual({ allowed: true });
      expect(allowedSegments(s)).toContain('attack');
    }
  });

  it('blocks the other roles\' screens and sends the user home', () => {
    expect(guardRoute(w01, 'police')).toEqual({ allowed: false, redirectTo: '/wallet/dashboard' });
    expect(guardRoute(w01, 'school')).toEqual({ allowed: false, redirectTo: '/wallet/dashboard' });
    expect(guardRoute(school, 'police')).toEqual({ allowed: false, redirectTo: '/school/dashboard' });
    expect(guardRoute(school, 'wallet')).toEqual({ allowed: false, redirectTo: '/school/dashboard' });
    expect(guardRoute(police, 'wallet')).toEqual({ allowed: false, redirectTo: '/police/dashboard' });
    expect(guardRoute(police, 'school')).toEqual({ allowed: false, redirectTo: '/police/dashboard' });
  });

  it('treats an unknown screen like another role\'s screen', () => {
    expect(guardRoute(w01, 'admin')).toEqual({ allowed: false, redirectTo: '/wallet/dashboard' });
  });
});
