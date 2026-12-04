import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import {
  api,
  ApiClientError,
  type ApiCase,
  type ApiWorker,
  pccReferenceFor,
  type CredentialStatus,
  type StatusAction,
} from '../../api';

export interface PoliceViewProps {
  refreshEpoch: number;
  onCallsChanged: () => void;
  onAnnounce: (msg: string) => void;
}

function StatusChip({ status }: { status: CredentialStatus | null }) {
  if (!status) {
    return <span className="k-chip-status is-expired">NOT ISSUED</span>;
  }
  if (status === 'active') {
    return (
      <span className="k-chip-status is-cleared">
        <CheckCircle2 size={13} aria-hidden="true" />
        <span>ACTIVE</span>
      </span>
    );
  }
  if (status === 'suspended') {
    return (
      <span className="k-chip-status is-suspended">
        <PauseCircle size={13} aria-hidden="true" />
        <span>SUSPENDED</span>
      </span>
    );
  }
  if (status === 'revoked') {
    return (
      <span className="k-chip-status is-revoked">
        <XCircle size={13} aria-hidden="true" />
        <span>REVOKED</span>
      </span>
    );
  }
  return (
    <span className="k-chip-status is-expired">
      <Clock size={13} aria-hidden="true" />
      <span>EXPIRED</span>
    </span>
  );
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function PoliceView({ refreshEpoch, onCallsChanged, onAnnounce }: PoliceViewProps) {
  const [workers, setWorkers] = useState<ApiWorker[]>([]);
  const [cases, setCases] = useState<ApiCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmIssueRef, setConfirmIssueRef] = useState<string | null>(null);
  const [confirmRevokeRef, setConfirmRevokeRef] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'refusal' | 'err'; text: string } | null>(null);

  const inFlightRef = useRef(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [wList, cList] = await Promise.all([api.listWorkers(), api.listCases()]);
      setWorkers(wList);
      setCases(cList);
    } catch (err) {
      const e = err as ApiClientError;
      setLoadError(e.userMessage || 'Backend not reachable');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshEpoch]);

  const runAction = async (
    key: string,
    fn: () => Promise<string>
  ) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusyKey(key);
    setNotice(null);

    try {
      const successText = await fn();
      await loadAll();
      onCallsChanged();
      setNotice({ tone: 'ok', text: successText });
      onAnnounce(successText);
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : new ApiClientError('server', 'Something went wrong. Nothing was changed.');
      if (apiErr.kind === 'timeout') {
        await loadAll();
      }
      onCallsChanged();
      setNotice({
        tone: apiErr.kind === 'refusal' ? 'refusal' : 'err',
        text: apiErr.userMessage,
      });
      onAnnounce(apiErr.userMessage);
    } finally {
      inFlightRef.current = false;
      setBusyKey(null);
    }
  };

  const issueCredential = (workerRef: string) =>
    runAction(`issue-${workerRef}`, async () => {
      await api.issueCredential(workerRef, 'v2');
      return `Issued v2 clearance for ${workerRef}.`;
    });

  const handleIssue = (workerRef: string, isActive: boolean) => {
    if (isActive) {
      setConfirmIssueRef(workerRef);
      return;
    }
    issueCredential(workerRef);
  };

  const handleStatus = (workerRef: string, action: StatusAction) => {
    setConfirmRevokeRef(null);
    return runAction(`${action}-${workerRef}`, async () => {
      await api.changeStatus(workerRef, action);
      return `Applied ${action} for ${workerRef}.`;
    });
  };

  const handleIssueAfterPcc = (workerRef: string) =>
    runAction(`pcc-${workerRef}`, async () => {
      const res = await api.issueAfterPcc(workerRef, pccReferenceFor(workerRef));
      return `Issued a new clearance for ${workerRef} after ${res.pcc_reference}. The old credential stays revoked.`;
    });

  const handleApproveCase = (caseId: string) =>
    runAction(`approve-${caseId}`, async () => {
      const res = await api.approveCase(caseId);
      return `Approved ${res.case.case_id} (${res.case.effect} on ${res.case.worker_ref}).`;
    });

  const anyBusy = busyKey !== null;

  return (
    <div className="k-police-wrap">
      <div className="k-police-head">
        <div>
          <div className="k-police-title-row">
            <h1>Police issuer console</h1>
            <span className="k-sim-pill">SIMULATED police unit</span>
          </div>
          <p className="k-police-sub">
            Issue clearances, apply manual status overrides, and approve court or police case updates.
          </p>
        </div>
      </div>

      {confirmIssueRef && (
        <div className="k-confirm-card" role="dialog" aria-modal="false" aria-label="Confirm credential re-issue">
          <div className="k-confirm-body">
            <strong>Re-issue clearance for {confirmIssueRef}?</strong>
            <p>This replaces the worker&apos;s current active credential.</p>
          </div>
          <div className="k-confirm-actions">
            <button type="button" className="k-btn-outline k-btn-sm" disabled={anyBusy} onClick={() => setConfirmIssueRef(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="k-btn-yellow k-btn-sm"
              disabled={anyBusy}
              onClick={() => {
                const workerRef = confirmIssueRef;
                setConfirmIssueRef(null);
                issueCredential(workerRef);
              }}
              data-police-confirm-reissue
            >
              Confirm re-issue
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={
            notice.tone === 'ok'
              ? 'k-status-bar k-bar-neutral'
              : 'k-status-bar k-bar-alert'
          }
          role={notice.tone === 'ok' ? 'status' : 'alert'}
          data-police-notice
        >
          <AlertCircle size={16} aria-hidden="true" />
          <span>{notice.text}</span>
        </div>
      )}

      {confirmRevokeRef && (
        <div className="k-confirm-card" role="dialog" aria-modal="false" aria-label="Confirm revocation">
          <div className="k-confirm-body">
            <strong>Revoke clearance for {confirmRevokeRef}?</strong>
            <p>Revocation is permanent and cannot be undone, even after Reset demo.</p>
          </div>
          <div className="k-confirm-actions">
            <button
              type="button"
              className="k-btn-outline k-btn-sm"
              disabled={anyBusy}
              onClick={() => setConfirmRevokeRef(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="k-btn-yellow k-btn-sm"
              disabled={anyBusy}
              onClick={() => handleStatus(confirmRevokeRef, 'revoke')}
              data-police-confirm-revoke
            >
              {busyKey === `revoke-${confirmRevokeRef}` ? (
                <>
                  <Loader2 size={14} className="k-spin" aria-hidden="true" />
                  <span>Revoking…</span>
                </>
              ) : (
                <span>Confirm revoke</span>
              )}
            </button>
          </div>
        </div>
      )}

      {loading && workers.length === 0 ? (
        <div className="k-school-empty-card">
          <Loader2 size={22} className="k-spin" aria-hidden="true" />
          <p>Loading police records…</p>
        </div>
      ) : loadError ? (
        <div className="k-school-error-card" role="alert">
          <h2>{loadError}</h2>
          <button type="button" className="k-btn-yellow" onClick={loadAll}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <section aria-label="Registered workers" className="k-police-section">
            <h2 className="k-section-title">Workers</h2>
            <div className="k-police-list">
              {workers.map((w) => {
                const st = w.credential?.status ?? null;
                return (
                  <article key={w.worker_ref} className="k-police-row" data-police-worker={w.worker_ref}>
                    <div className="k-police-worker">
                      <div className="k-police-name-line">
                        <strong>{w.display_name}</strong>
                        <span className="k-police-role font-mono">{w.worker_ref}</span>
                        <span className="k-police-role">{w.role_scope}</span>
                      </div>
                      <div className="k-police-meta font-mono">
                        {w.credential
                          ? `Valid until ${formatShortDate(w.credential.valid_until)} · ${w.credential.schema_id}`
                          : 'No credential issued yet'}
                      </div>
                      {st === 'revoked' && (
                        <div className="k-police-meta" data-pcc-note={w.worker_ref}>
                          A new credential — revoke is permanent, so the old one stays revoked.{' '}
                          <span className="font-mono">{pccReferenceFor(w.worker_ref)}</span>
                        </div>
                      )}
                    </div>

                    <div className="k-police-controls">
                      <StatusChip status={st} />
                      <div className="k-police-btns">
                        <button
                          type="button"
                          className="k-btn-yellow k-btn-sm"
                          disabled={anyBusy}
                          onClick={() => handleIssue(w.worker_ref, st === 'active')}
                          data-police-issue={w.worker_ref}
                        >
                          {busyKey === `issue-${w.worker_ref}` && (
                            <Loader2 size={13} className="k-spin" aria-hidden="true" />
                          )}
                          <span>{st === 'active' ? 'Re-issue' : 'Issue'}</span>
                        </button>

                        <button
                          type="button"
                          className="k-btn-outline k-btn-sm"
                          disabled={anyBusy || !w.credential || st === 'suspended' || st === 'revoked'}
                          onClick={() => handleStatus(w.worker_ref, 'suspend')}
                          data-police-suspend={w.worker_ref}
                        >
                          {busyKey === `suspend-${w.worker_ref}` && (
                            <Loader2 size={13} className="k-spin" aria-hidden="true" />
                          )}
                          <span>Suspend</span>
                        </button>

                        {/* Kept enabled on revoked so deliberate 409 CONFLICT refusal can be demonstrated */}
                        <button
                          type="button"
                          className="k-btn-outline k-btn-sm"
                          disabled={anyBusy || !w.credential || st === 'active'}
                          onClick={() => handleStatus(w.worker_ref, 'reinstate')}
                          data-police-reinstate={w.worker_ref}
                        >
                          {busyKey === `reinstate-${w.worker_ref}` && (
                            <Loader2 size={13} className="k-spin" aria-hidden="true" />
                          )}
                          <span>Reinstate</span>
                        </button>

                        <button
                          type="button"
                          className="k-btn-outline k-btn-sm k-btn-danger-outline"
                          disabled={anyBusy || !w.credential || st === 'revoked'}
                          onClick={() => setConfirmRevokeRef(w.worker_ref)}
                          data-police-revoke={w.worker_ref}
                        >
                          <span>Revoke</span>
                        </button>

                        {st === 'revoked' && (
                          <button
                            type="button"
                            className="k-btn-yellow k-btn-sm"
                            disabled={anyBusy}
                            onClick={() => handleIssueAfterPcc(w.worker_ref)}
                            data-police-issue-pcc={w.worker_ref}
                          >
                            {busyKey === `pcc-${w.worker_ref}` && (
                              <Loader2 size={13} className="k-spin" aria-hidden="true" />
                            )}
                            <span>Issue after PCC</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section aria-label="Case feed" className="k-police-section">
            <h2 className="k-section-title">Cases</h2>
            <div className="k-police-list">
              {cases.map((c) => {
                const isApplied = c.state === 'applied';
                return (
                  <article key={c.case_id} className="k-police-row" data-police-case={c.case_id}>
                    <div className="k-police-worker">
                      <div className="k-police-name-line">
                        <strong className="font-mono">{c.case_id}</strong>
                        <span className="k-police-role font-mono">{c.worker_ref}</span>
                        <span className="k-police-role">{c.event}</span>
                      </div>
                      <div className="k-police-meta font-mono">
                        {c.reference} · Effect: {c.effect} · State: {c.state}
                      </div>
                    </div>

                    <div className="k-police-controls">
                      <button
                        type="button"
                        className="k-btn-outline k-btn-sm"
                        disabled={anyBusy || isApplied}
                        onClick={() => handleApproveCase(c.case_id)}
                        data-case-approve={c.case_id}
                      >
                        {busyKey === `approve-${c.case_id}` && (
                          <Loader2 size={13} className="k-spin" aria-hidden="true" />
                        )}
                        <span>{isApplied ? 'Approved' : 'Approve'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
