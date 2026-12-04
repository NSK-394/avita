import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { LogOut, RotateCcw } from 'lucide-react';
import { api, type SethuCallEntry, type SethuMode } from '../api';
import { useAppState } from '../appState';
import { findAccount, guardRoute, type Session } from '../session';
import { SethuLogPanel } from './components/SethuLogPanel';
import { WorkerView } from './components/WorkerView';
import { SchoolView } from './components/SchoolView';
import { AttackDemoView } from './components/AttackDemoView';
import { PoliceView } from './components/PoliceView';
import './console.css';

type ConsoleTab = 'police' | 'worker' | 'school' | 'attack';

const ROUTE_TO_TAB: Record<string, ConsoleTab> = {
  police: 'police',
  wallet: 'worker',
  school: 'school',
  attack: 'attack',
};

const TAB_TO_ROUTE: Record<ConsoleTab, string> = {
  police: 'police',
  worker: 'wallet',
  school: 'school',
  attack: 'attack',
};

const TAB_LABELS: Record<ConsoleTab, string> = {
  police: 'Police',
  worker: 'Worker',
  school: 'School',
  attack: 'Attack demo',
};

const OWN_TAB: Record<Session['role'], ConsoleTab> = {
  police: 'police',
  worker: 'worker',
  school: 'school',
};

/**
 * Route guard: no session goes to the login screen, and a role asking for another role's
 * screen is sent back to its own. Only a screen the role may open mounts the frame.
 */
export function ConsoleShell() {
  const { role: segment = '' } = useParams();
  const { session } = useAppState();

  const decision = guardRoute(session, segment);
  if (!session || !decision.allowed) {
    const to = decision.allowed ? '/login' : decision.redirectTo;
    return <Navigate to={to} replace />;
  }
  return <ConsoleFrame session={session} segment={segment} />;
}

function ConsoleFrame({ session, segment }: { session: Session; segment: string }) {
  const navigate = useNavigate();
  const { signOut, activeChallenge, setActiveChallenge, pendingPresentation, setPendingPresentation } =
    useAppState();

  const [sethuMode, setSethuMode] = useState<SethuMode | 'offline'>('mock');
  const [calls, setCalls] = useState<SethuCallEntry[]>([]);
  const [clearingCalls, setClearingCalls] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [refreshEpoch, setRefreshEpoch] = useState(0);
  const [announcement, setAnnouncement] = useState('');

  const resetInFlightRef = useRef(false);

  const refreshHealthAndCalls = useCallback(async () => {
    try {
      const [h, c] = await Promise.all([api.getHealth(), api.listCalls(100)]);
      setSethuMode(h.sethu_mode);
      setCalls(c);
    } catch {
      setSethuMode('offline');
    }
  }, []);

  const refreshCalls = useCallback(async () => {
    try {
      const c = await api.listCalls(100);
      setCalls(c);
    } catch {
      setSethuMode('offline');
    }
  }, []);

  useEffect(() => {
    refreshHealthAndCalls();
  }, [refreshHealthAndCalls]);

  const announce = useCallback((msg: string) => {
    setAnnouncement('');
    window.requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  const activeTab = ROUTE_TO_TAB[segment];
  const tabs: ConsoleTab[] = [OWN_TAB[session.role], 'attack'];
  const account = findAccount(session);

  const handleSelectTab = (tab: ConsoleTab) => {
    navigate(`/${TAB_TO_ROUTE[tab]}/dashboard`);
  };

  const handleReset = async () => {
    if (resetInFlightRef.current) return;
    resetInFlightRef.current = true;
    setClearingCalls(true);
    try {
      await api.resetDemo();
      setActiveChallenge(null);
      setPendingPresentation(null);
      setConfirmReset(false);
      await refreshHealthAndCalls();
      setRefreshEpoch((n) => n + 1);
      announce('Demo state reset.');
    } catch {
      announce('Backend not reachable');
    } finally {
      resetInFlightRef.current = false;
      setClearingCalls(false);
    }
  };

  return (
    <div className="console">
      <div className="k-notice-strip">
        SIMULATED police unit, synthetic data{sethuMode === 'offline' ? ' · Backend not reachable' : ''}
      </div>

      <header className="k-header">
        <div className="k-header-left">
          <span className="k-wordmark">AVITA</span>

          <div className="k-tablist" role="tablist" aria-label="Console views">
            {tabs.map((id) => {
              const active = id === activeTab;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={active ? 'k-tab is-active' : 'k-tab'}
                  onClick={() => handleSelectTab(id)}
                  data-console-tab={id}
                >
                  {TAB_LABELS[id]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="k-header-right">
          <span className="k-account-chip" data-account-chip>
            {account?.title ?? session.ref}
          </span>
          <button
            type="button"
            className="k-btn-dark-outline k-reset-btn"
            onClick={() => setConfirmReset((v) => !v)}
            data-reset-demo
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span className="k-reset-full">Reset demo</span>
            <span className="k-reset-short">Reset</span>
          </button>
          <button
            type="button"
            className="k-btn-dark-outline"
            onClick={signOut}
            aria-label="Log out"
            data-logout
          >
            <LogOut size={14} aria-hidden="true" />
            <span className="k-logout-text">Log out</span>
          </button>
        </div>
      </header>

      {confirmReset && (
        <div className="k-reset-bar" role="region" aria-label="Confirm demo reset">
          <span>Clear challenges, verification requests, school records, Sethu calls and reset cases? (Revocations stay.)</span>
          <div className="k-reset-actions">
            <button
              type="button"
              className="k-btn-outline k-btn-sm"
              disabled={clearingCalls}
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="k-btn-yellow k-btn-sm"
              disabled={clearingCalls}
              onClick={handleReset}
              data-confirm-reset
            >
              {clearingCalls ? 'Resetting…' : 'Confirm reset'}
            </button>
          </div>
        </div>
      )}

      <div className="k-sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="k-body">
        <main className="k-main" role="tabpanel">
          {activeTab === 'police' && (
            <PoliceView
              refreshEpoch={refreshEpoch}
              onCallsChanged={refreshCalls}
              onAnnounce={announce}
            />
          )}
          {activeTab === 'worker' && (
            <WorkerView
              workerRef={session.ref}
              refreshEpoch={refreshEpoch}
              activeChallenge={activeChallenge}
              lastPresentation={pendingPresentation}
              onPresented={(res) => {
                setPendingPresentation(res);
                setActiveChallenge(null);
              }}
              onCallsChanged={refreshCalls}
              onAnnounce={announce}
            />
          )}
          {activeTab === 'school' && (
            <SchoolView
              refreshEpoch={refreshEpoch}
              activeChallenge={activeChallenge}
              pendingPresentation={pendingPresentation}
              onChallengeCreated={(ch) => setActiveChallenge(ch)}
              onPresentationVerified={() => setPendingPresentation(null)}
              onCallsChanged={refreshCalls}
              onAnnounce={announce}
            />
          )}
          {activeTab === 'attack' && (
            <AttackDemoView
              refreshEpoch={refreshEpoch}
              onCallsChanged={refreshCalls}
              onAnnounce={announce}
            />
          )}
        </main>

        <SethuLogPanel calls={calls} clearing={clearingCalls} onClear={handleReset} />
      </div>
    </div>
  );
}
