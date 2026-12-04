import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Shield } from 'lucide-react';
import { api, ApiClientError, type AttackName, type AttackResponse } from '../../api';

interface AttackMeta {
  name: AttackName;
  num: number;
  title: string;
  description: string;
  demoPick?: boolean;
}

const ATTACKS: readonly AttackMeta[] = [
  {
    num: 1,
    name: 'forged',
    title: 'Forged credential',
    description: 'Extends validity and re-signs with a non-police key.',
  },
  {
    num: 2,
    name: 'edited-claim',
    title: 'Edited claim',
    description: 'Edits disclosed role_scope after signing.',
  },
  {
    num: 3,
    name: 'unapproved-issuer',
    title: 'Unapproved issuer',
    description: 'Presents a credential from an issuer not on the police allow-list.',
  },
  {
    num: 4,
    name: 'replay',
    title: 'Replay at a second school',
    description: 'Reuses Greenfield presentation at Riverside against a fresh challenge.',
    demoPick: true,
  },
  {
    num: 5,
    name: 'impostor',
    title: "Impostor with a colleague's credential",
    description: 'W-03 presents W-01’s clearance at the gate.',
    demoPick: true,
  },
];

export interface AttackDemoViewProps {
  refreshEpoch: number;
  onCallsChanged: () => void;
  onAnnounce: (msg: string) => void;
}

type AttackOutcomeEntry =
  | { kind: 'result'; data: AttackResponse }
  | { kind: 'error'; message: string };

export function AttackDemoView({
  refreshEpoch,
  onCallsChanged,
  onAnnounce,
}: AttackDemoViewProps) {
  const [outcomes, setOutcomes] = useState<Partial<Record<AttackName, AttackOutcomeEntry>>>({});
  const [runningName, setRunningName] = useState<AttackName | null>(null);
  const [runningAll, setRunningAll] = useState(false);

  const inFlightRef = useRef(false);
  const cancelledRef = useRef(false);

  useEffect(() => {
    setOutcomes({});
    setRunningName(null);
    setRunningAll(false);
  }, [refreshEpoch]);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  const stoppedCount = ATTACKS.filter((a) => {
    const out = outcomes[a.name];
    return out?.kind === 'result' && out.data.rejected === true;
  }).length;
  const allStopped = stoppedCount === ATTACKS.length;

  const runSingle = async (name: AttackName) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setRunningName(name);

    try {
      const data = await api.runAttack(name);
      if (cancelledRef.current) return;
      setOutcomes((prev) => ({ ...prev, [name]: { kind: 'result', data } }));
      onCallsChanged();
      onAnnounce(
        data.rejected
          ? `${name} rejected by ${data.rejected_by.join(', ')}: ${data.reasons.join(', ')}`
          : `${name} was not rejected`
      );
    } catch (err) {
      if (cancelledRef.current) return;
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError('unreachable', 'Backend not reachable');
      onCallsChanged();
      setOutcomes((prev) => ({
        ...prev,
        [name]: { kind: 'error', message: apiErr.userMessage },
      }));
      onAnnounce(apiErr.userMessage);
    } finally {
      inFlightRef.current = false;
      if (!cancelledRef.current) {
        setRunningName((curr) => (curr === name ? null : curr));
      }
    }
  };

  const handleRunAllFive = async () => {
    if (runningAll || inFlightRef.current) return;
    setRunningAll(true);
    for (let i = 0; i < ATTACKS.length; i++) {
      if (cancelledRef.current) break;
      await runSingle(ATTACKS[i].name);
      if (i < ATTACKS.length - 1 && !cancelledRef.current) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    if (!cancelledRef.current) {
      setRunningAll(false);
    }
  };

  return (
    <div className="k-attack-wrap">
      <div className="k-attack-head">
        <h1>Try to break Avita</h1>
        <div
          className={allStopped ? 'k-counter-pill is-complete' : 'k-counter-pill'}
          role="status"
          data-stopped-count={stoppedCount}
        >
          {allStopped ? (
            <CheckCircle2 size={16} aria-hidden="true" />
          ) : (
            <Shield size={16} aria-hidden="true" />
          )}
          <span>{stoppedCount} of 5 attacks stopped</span>
        </div>
      </div>

      <div className="k-attack-list">
        {ATTACKS.map((atk) => {
          const isRunning = runningName === atk.name;
          const out = outcomes[atk.name];

          return (
            <article key={atk.name} className="k-attack-card" data-attack-name={atk.name}>
              <div className="k-attack-row">
                <div className="k-attack-info">
                  <span className="k-attack-num" aria-hidden="true">
                    {atk.num}
                  </span>
                  <div>
                    <div className="k-attack-title-line">
                      <h2>{atk.title}</h2>
                      {atk.demoPick && <span className="k-demo-pick">Demo pick</span>}
                    </div>
                    <p>{atk.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  className={isRunning ? 'k-btn-testing' : 'k-btn-yellow'}
                  disabled={isRunning || runningAll || runningName !== null}
                  onClick={() => runSingle(atk.name)}
                  data-run-attack={atk.name}
                >
                  {isRunning ? (
                    <>
                      <Loader2 size={14} className="k-spin" aria-hidden="true" />
                      <span>Testing with Sethu…</span>
                    </>
                  ) : (
                    <span>Run attack</span>
                  )}
                </button>
              </div>

              {out?.kind === 'error' && (
                <div className="k-attack-error" role="alert">
                  <span>{out.message}</span>
                  <button
                    type="button"
                    className="k-btn-yellow k-btn-sm"
                    disabled={runningAll || runningName !== null}
                    onClick={() => runSingle(atk.name)}
                  >
                    Try again
                  </button>
                </div>
              )}

              {out?.kind === 'result' && (
                <div className="k-attack-result" role="status">
                  <div className="k-attack-result-left">
                    <span className={out.data.rejected ? 'k-pill k-pill-rej' : 'k-pill k-pill-ok'}>
                      {out.data.rejected ? 'REJECTED' : 'NOT REJECTED'}
                    </span>
                    <div>
                      <strong className="k-attack-reason">
                        Blocked by {out.data.rejected_by.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' & ') || 'none'}
                      </strong>
                      <div className="k-attack-reasons-list font-mono">
                        {out.data.reasons.join(' · ') || 'No rejection reasons returned'}
                      </div>
                    </div>
                  </div>
                  <span className={out.data.rejected ? 'k-stopped-chip' : 'k-failed-chip'}>
                    {out.data.rejected && <CheckCircle2 size={14} aria-hidden="true" />}
                    <span>{out.data.rejected ? 'Attack stopped' : 'Attack not stopped'}</span>
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="k-attack-footer">
        <button
          type="button"
          className="k-btn-outline"
          disabled={runningAll || runningName !== null}
          onClick={handleRunAllFive}
          data-run-all-five
        >
          {runningAll && <Loader2 size={14} className="k-spin" aria-hidden="true" />}
          <span>Run all five</span>
        </button>
      </div>
    </div>
  );
}
