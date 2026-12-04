import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import {
  api,
  type ChallengeResponse,
  type PresentationResponse,
  type SethuCallEntry,
  type SethuMode,
} from '../api';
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

const TABS: readonly { id: ConsoleTab; label: string }[] = [
  { id: 'police', label: 'Police' },
  { id: 'worker', label: 'Worker' },
  { id: 'school', label: 'School' },
  { id: 'attack', label: 'Attack demo' },
];

export function ConsoleShell() {
  const { role = '' } = useParams();
  const navigate = useNavigate();

  const [sethuMode, setSethuMode] = useState<SethuMode | 'offline'>('mock');
  const [calls, setCalls] = useState<SethuCallEntry[]>([]);
  const [clearingCalls, setClearingCalls] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [refreshEpoch, setRefreshEpoch] = useState(0);
  const [announcement, setAnnouncement] = useState('');

  // Shared QR / presentation handoff state between Worker and School
  const [activeChallenge, setActiveChallenge] = useState<ChallengeResponse | null>(null);
  const [pendingPresentation, setPendingPresentation] = useState<PresentationResponse | null>(null);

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

  const activeTab = ROUTE_TO_TAB[role];
  if (!activeTab) {
    return <Navigate to="/police/dashboard" replace />;
  }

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
        {sethuMode === 'live'
          ? 'LIVE Sethu mode — real verifiable credential network'
          : sethuMode === 'offline'
            ? 'Backend not reachable'
            : 'SIMULATED police unit, synthetic data · Mock mode'}
      </div>

      <header className="k-header">
        <div className="k-header-left">
          <span className="k-wordmark">AVITA</span>

          <div className="k-tablist" role="tablist" aria-label="Console views">
            {TABS.map((t) => {
              const active = t.id === activeTab;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={active ? 'k-tab is-active' : 'k-tab'}
                  onClick={() => handleSelectTab(t.id)}
                  data-console-tab={t.id}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="k-header-right">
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
        </div>
      </header>

      {confirmReset && (
        <div className="k-reset-bar" role="region" aria-label="Confirm demo reset">
          <span>Clear challenges, school records, Sethu calls and reset cases? (Revocations stay.)</span>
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
