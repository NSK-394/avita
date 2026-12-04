import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, CloudOff, Loader2, RefreshCw } from 'lucide-react';
import {
  api,
  ApiClientError,
  type NightlyCheckResponse,
  type RequestStatus,
  type VerificationRequest,
} from '../../api';
import {
  GREENFIELD,
  OPTIONAL_CLAIMS,
  REQUEST_STATUS_LABELS,
  SCHOOL_ROSTER,
  describeClaims,
  hasOpenRequest,
  roleLabel,
  sharedRows,
  verdictWord,
} from '../../claims';
import { POLL_INTERVAL_MS, usePoll } from '../../usePoll';

export interface SchoolRequestsProps {
  refreshEpoch: number;
  onCallsChanged: () => void;
  onAnnounce: (msg: string) => void;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

const rosterRole = (workerRef: string) =>
  roleLabel(SCHOOL_ROSTER.find((w) => w.worker_ref === workerRef)?.role_scope ?? '');

/** Green "Cleared" or red "Not currently cleared": the only verdicts a school ever sees. */
export function VerdictChip({ result }: { result: 'cleared' | 'not_cleared' }) {
  return (
    <span className={result === 'cleared' ? 'k-chip-status is-cleared' : 'k-chip-status is-notcleared'}>
      {verdictWord(result)}
    </span>
  );
}

function StatusChip({ status }: { status: RequestStatus }) {
  return (
    <span className={`k-chip-status is-${status}`} data-request-status-chip={status}>
      {REQUEST_STATUS_LABELS[status]}
    </span>
  );
}

/**
 * The school's answer for one checked request: one word, then what it was shown.
 * Never a reason and never a case detail: a not-cleared request has nothing to show.
 */
export function VerdictPanel({ request }: { request: VerificationRequest }) {
  const cleared = request.result === 'cleared';
  const rows = cleared ? sharedRows(request) : [];

  return (
    <section
      className="k-school-result-wrap k-request-result"
      aria-label="Verification result"
      data-request-result={request.request_id}
    >
      <p className="k-school-worker font-mono">
        {request.worker_ref} · {rosterRole(request.worker_ref)}
      </p>

      {cleared ? (
        <div className="k-banner k-banner-cleared" role="status" data-request-banner="cleared">
          <CheckCircle2 size={36} aria-hidden="true" />
          <span>{verdictWord('cleared')}</span>
        </div>
      ) : (
        <div className="k-banner k-banner-not-cleared" role="status" data-request-banner="not_cleared">
          <AlertCircle size={36} aria-hidden="true" />
          <span>{verdictWord('not_cleared')}</span>
        </div>
      )}

      {!cleared && (
        <p className="k-school-action-note">
          Do not assign child-facing duties. Contact your police unit.
        </p>
      )}

      <div className="k-share-card" aria-label="What was shared" data-request-shared>
        <h3>What was shared</h3>
        {cleared && rows.length > 0 ? (
          <dl className="k-disclosed-dl">
            {rows.map((row) => (
              <div key={row.key} className="k-disclosed-row" data-shared-claim={row.key}>
                <dt>{row.label}</dt>
                <dd className="font-mono">{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="k-share-help">Nothing was kept.</p>
        )}
      </div>
    </section>
  );
}

type Problem = { unreachable: boolean; text: string };

export function SchoolRequests({ refreshEpoch, onCallsChanged, onAnnounce }: SchoolRequestsProps) {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [resultId, setResultId] = useState<number | null>(null);
  const [nightly, setNightly] = useState<NightlyCheckResponse | null>(null);
  const [nightlyBy, setNightlyBy] = useState<Record<string, 'cleared' | 'not_cleared'>>({});

  const inFlightRef = useRef(false);
  const loadSeq = useRef(0);

  /** Only the newest response is applied, so a slow background refresh cannot undo a fresh one. */
  const loadRequests = useCallback(async (quiet = false) => {
    const seq = ++loadSeq.current;
    try {
      const list = await api.listRequests({ school: GREENFIELD.school_id });
      if (seq !== loadSeq.current) return;
      setRequests(list);
      setLoadError('');
    } catch (err) {
      if (seq !== loadSeq.current || quiet) return;
      const e = err as ApiClientError;
      setLoadError(e.userMessage || 'Backend not reachable');
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setResultId(null);
    setNightly(null);
    setNightlyBy({});
    loadRequests();
  }, [loadRequests, refreshEpoch]);

  usePoll(() => loadRequests(true), POLL_INTERVAL_MS);

  const run = async (key: string, fn: () => Promise<string>) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusyKey(key);
    setProblem(null);
    try {
      const text = await fn();
      await loadRequests(true);
      onCallsChanged();
      onAnnounce(text);
    } catch (err) {
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError('unreachable', 'Backend not reachable');
      // A refused action usually means the request moved on: show the real state.
      await loadRequests(true);
      onCallsChanged();
      setProblem({
        unreachable: apiErr.kind === 'unreachable',
        text: apiErr.kind === 'unreachable' ? 'Backend not reachable' : apiErr.userMessage,
      });
      onAnnounce(apiErr.userMessage);
    } finally {
      inFlightRef.current = false;
      setBusyKey(null);
    }
  };

  const askFor = (workerRef: string) =>
    run(`ask-${workerRef}`, async () => {
      await api.createRequest({
        school_id: GREENFIELD.school_id,
        worker_ref: workerRef,
        requested_claims: [...OPTIONAL_CLAIMS],
      });
      return `Verification requested from ${workerRef}.`;
    });

  const verify = (request: VerificationRequest) =>
    run(`verify-${request.request_id}`, async () => {
      const res = await api.verifyRequest(request.request_id, GREENFIELD.school_id);
      setResultId(res.request_id);
      return `${res.worker_ref}: ${verdictWord(res.result) ?? 'checked'}`;
    });

  const runNightly = () =>
    run('nightly', async () => {
      const res = await api.runNightlyCheck();
      const by: Record<string, 'cleared' | 'not_cleared'> = {};
      for (const r of res.results) {
        if (r.audience === GREENFIELD.audience) by[r.worker_ref] = r.result;
      }
      setNightly(res);
      setNightlyBy(by);
      return `Nightly check done: ${res.checked} kept presentation(s) re-checked.`;
    });

  const shown = requests.find((r) => r.request_id === resultId && r.result !== null) ?? null;
  const isBusy = busyKey !== null;

  return (
    <section className="k-req-section" aria-label="Staff verification requests" data-school-requests>
      <div className="k-police-head">
        <h1>{GREENFIELD.label}</h1>
        <p className="k-police-sub">
          Ask a staff member to share their clearance. They choose what to show, and you see only
          Cleared or Not currently cleared.
        </p>
      </div>

      {problem &&
        (problem.unreachable ? (
          <section className="k-school-error-card" role="alert">
            <CloudOff size={28} aria-hidden="true" />
            <h2>{problem.text}</h2>
            <button type="button" className="k-btn-outline" onClick={() => setProblem(null)}>
              Dismiss
            </button>
          </section>
        ) : (
          <div className="k-status-bar k-bar-alert" role="alert" data-school-problem>
            <AlertCircle size={16} aria-hidden="true" />
            <span>{problem.text}</span>
          </div>
        ))}

      <div className="k-req-title-row">
        <h2 className="k-section-title">Staff</h2>
        <div className="k-req-title-actions">
          <button
            type="button"
            className="k-btn-outline k-btn-sm"
            disabled={isBusy}
            onClick={() => loadRequests()}
            data-refresh-requests
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="k-btn-yellow k-btn-sm"
            disabled={isBusy}
            onClick={runNightly}
            data-nightly-check
          >
            {busyKey === 'nightly' && <Loader2 size={13} className="k-spin" aria-hidden="true" />}
            <span>Run nightly check now</span>
          </button>
        </div>
      </div>

      {nightly && (
        <p className="k-school-meta" role="status" data-nightly-summary>
          Nightly check re-checked {nightly.checked} kept presentation(s) at{' '}
          {formatTime(nightly.checked_at)}.
        </p>
      )}

      <div className="k-police-list" data-school-roster>
        {SCHOOL_ROSTER.map((w) => {
          const open = hasOpenRequest(requests, w.worker_ref);
          const night = nightlyBy[w.worker_ref];
          return (
            <article key={w.worker_ref} className="k-police-row" data-roster-worker={w.worker_ref}>
              <div className="k-police-worker">
                <div className="k-police-name-line">
                  <strong className="font-mono">{w.worker_ref}</strong>
                  <span className="k-police-role">{roleLabel(w.role_scope)}</span>
                </div>
                <div className="k-police-meta">Will ask for: {describeClaims(OPTIONAL_CLAIMS)}</div>
                {night === 'not_cleared' && (
                  <div className="k-school-action-note k-roster-note">
                    Do not assign child-facing duties. Contact your police unit.
                  </div>
                )}
              </div>

              <div className="k-police-controls">
                {night && (
                  <span className="k-nightly-line">
                    <span className="k-police-meta">Nightly check</span>
                    <span
                      className={
                        night === 'cleared' ? 'k-chip-status is-cleared' : 'k-chip-status is-notcleared'
                      }
                      data-nightly-result={w.worker_ref}
                    >
                      {verdictWord(night)}
                    </span>
                  </span>
                )}
                <button
                  type="button"
                  className="k-btn-yellow k-btn-sm"
                  disabled={isBusy || open}
                  onClick={() => askFor(w.worker_ref)}
                  data-request-verification={w.worker_ref}
                  title={open ? 'This worker already has an open request from this school' : undefined}
                >
                  {busyKey === `ask-${w.worker_ref}` && (
                    <Loader2 size={13} className="k-spin" aria-hidden="true" />
                  )}
                  <span>{open ? 'Request open' : 'Request verification'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {shown && <VerdictPanel request={shown} />}

      <h2 className="k-section-title k-req-table-title">Requests</h2>
      {loading && requests.length === 0 ? (
        <div className="k-school-empty-card">
          <Loader2 size={22} className="k-spin" aria-hidden="true" />
          <p>Loading requests…</p>
        </div>
      ) : loadError ? (
        <div className="k-status-bar k-bar-alert" role="alert" data-school-load-error>
          <AlertCircle size={16} aria-hidden="true" />
          <span>{loadError}</span>
          <button type="button" className="k-btn-outline k-btn-sm" onClick={() => loadRequests()}>
            Try again
          </button>
        </div>
      ) : requests.length === 0 ? (
        <div className="k-school-empty-card" data-requests-empty>
          <p>No requests yet. Press Request verification on a staff member.</p>
        </div>
      ) : (
        <div className="k-table-wrap">
          <table className="k-req-table" data-requests-table>
            <thead>
              <tr>
                <th scope="col">Worker</th>
                <th scope="col">Asked for</th>
                <th scope="col">Status</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr
                  key={r.request_id}
                  data-request-row={r.request_id}
                  data-request-worker={r.worker_ref}
                  data-request-status={r.status}
                >
                  <td>
                    <span className="font-mono">{r.worker_ref}</span>
                    <small className="k-req-sub">{rosterRole(r.worker_ref)}</small>
                  </td>
                  <td>{describeClaims(r.requested_claims)}</td>
                  <td>
                    <StatusChip status={r.status} />
                  </td>
                  <td>
                    {r.status === 'pending' && <span className="k-req-sub">Waiting for the worker</span>}
                    {r.status === 'declined' && <span className="k-req-sub">Declined by the worker</span>}
                    {r.status === 'approved' && (
                      <button
                        type="button"
                        className="k-btn-yellow k-btn-sm"
                        disabled={isBusy}
                        onClick={() => verify(r)}
                        data-request-verify={r.request_id}
                      >
                        {busyKey === `verify-${r.request_id}` && (
                          <Loader2 size={13} className="k-spin" aria-hidden="true" />
                        )}
                        <span>Verify</span>
                      </button>
                    )}
                    {(r.status === 'verified' || r.status === 'rejected') && r.result && (
                      <span className="k-req-result-cell">
                        <VerdictChip result={r.result} />
                        <button
                          type="button"
                          className="k-btn-outline k-btn-sm"
                          onClick={() => setResultId(r.request_id)}
                          data-request-view={r.request_id}
                        >
                          View
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
