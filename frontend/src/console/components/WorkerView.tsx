import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Clock, Info, Loader2, PauseCircle, XCircle } from 'lucide-react';
import {
  api,
  ApiClientError,
  type DisclosableField,
  type VerificationRequest,
  type WalletResponse,
} from '../../api';
import { buildDisclose, describeClaims, roleLabel, toggleClaim } from '../../claims';
import { POLL_INTERVAL_MS, usePoll } from '../../usePoll';
import { ConsentPanel } from './ConsentPanel';

export interface WorkerViewProps {
  /** The worker who is logged in (W-01, W-02 or W-03). */
  workerRef: string;
  refreshEpoch: number;
  onCallsChanged: () => void;
  onAnnounce: (msg: string) => void;
}

function formatIstDate(iso?: string | null): string {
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

function shortDid(did?: string | null): string {
  if (!did) return '—';
  if (did.length <= 28) return did;
  return `${did.slice(0, 16)}…${did.slice(-8)}`;
}

export function WorkerView({
  workerRef,
  refreshEpoch,
  onCallsChanged,
  onAnnounce,
}: WorkerViewProps) {
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [requests, setRequests] = useState<VerificationRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Consent requests (the inbox)
  const [openId, setOpenId] = useState<number | null>(null);
  const [selection, setSelection] = useState<Record<number, DisclosableField[]>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [consentError, setConsentError] = useState('');
  const [notice, setNotice] = useState('');

  const inFlightRef = useRef(false);
  const loadSeq = useRef(0);

  /** Own clearance and inbox. Only the newest response is applied; a quiet refresh keeps what is shown on error. */
  const loadAll = useCallback(
    async (quiet = false) => {
      const seq = ++loadSeq.current;
      if (!quiet) {
        setLoading(true);
        setLoadError('');
      }
      try {
        const [w, list] = await Promise.all([
          api.getWallet(workerRef),
          api.listRequests({ worker: workerRef }),
        ]);
        if (seq !== loadSeq.current) return;
        setWallet(w);
        setRequests(list);
        setLoadError('');
      } catch (err) {
        if (seq !== loadSeq.current || quiet) return;
        const e = err as ApiClientError;
        setLoadError(e.userMessage || 'Backend not reachable');
      } finally {
        if (seq === loadSeq.current) setLoading(false);
      }
    },
    [workerRef]
  );

  useEffect(() => {
    setOpenId(null);
    setNotice('');
    setConsentError('');
    loadAll();
  }, [loadAll, refreshEpoch]);

  usePoll(() => loadAll(true), POLL_INTERVAL_MS);

  const cred = wallet?.credential ?? null;
  const status = cred?.status ?? null;
  const isCleared = status === 'active';

  const pending = requests.filter((r) => r.status === 'pending');
  const earlier = requests.filter((r) => r.status !== 'pending').slice(0, 5);
  const openRequest = pending.find((r) => r.request_id === openId) ?? null;

  const selectedFor = (r: VerificationRequest): DisclosableField[] =>
    selection[r.request_id] ?? r.requested_claims;

  const toggleFor = (r: VerificationRequest, claim: DisclosableField) =>
    setSelection((prev) => ({
      ...prev,
      [r.request_id]: toggleClaim(prev[r.request_id] ?? r.requested_claims, claim),
    }));

  const decide = async (
    r: VerificationRequest,
    act: () => Promise<unknown>,
    doneText: string
  ) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusyId(r.request_id);
    setConsentError('');
    setNotice('');
    try {
      await act();
      setOpenId(null);
      setNotice(doneText);
      await loadAll(true);
      onCallsChanged();
      onAnnounce(doneText);
    } catch (err) {
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError('unreachable', 'Backend not reachable');
      setConsentError(apiErr.userMessage);
      await loadAll(true);
      onCallsChanged();
      onAnnounce(apiErr.userMessage);
    } finally {
      inFlightRef.current = false;
      setBusyId(null);
    }
  };

  const approve = (r: VerificationRequest) => {
    const disclose = buildDisclose(r.requested_claims, selectedFor(r));
    return decide(
      r,
      () => api.approveRequest(r.request_id, { worker_ref: workerRef, disclose }),
      `Approved for ${r.school_label}. Shared: ${describeClaims(disclose)}.`
    );
  };

  const decline = (r: VerificationRequest) =>
    decide(r, () => api.declineRequest(r.request_id, workerRef), `Declined the request from ${r.school_label}.`);

  const qrMatrix = useMemo(() => {
    try {
      return QRCode.create(`avita://wallet/${workerRef}`, { errorCorrectionLevel: 'M' }).modules;
    } catch {
      return null;
    }
  }, [workerRef]);

  if (loading && !wallet) {
    return (
      <div className="k-worker-wrap">
        <div className="k-school-empty-card">
          <Loader2 size={22} className="k-spin" aria-hidden="true" />
          <p>Loading worker wallet…</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="k-worker-wrap">
        <div className="k-school-error-card" role="alert">
          <h2>{loadError}</h2>
          <button type="button" className="k-btn-yellow" onClick={() => loadAll()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!wallet) return null;

  const qrSize = qrMatrix?.size ?? 25;
  const qz = 3;
  const vb = qrSize + qz * 2;

  return (
    <div className="k-worker-wrap" data-worker-status={status ?? 'unissued'} data-worker-ref={workerRef}>

      {/* Black Digital ID Card (16px rounded) */}
      <section className="k-cred-card" aria-label="Worker clearance credential">
        <div className="k-cred-top-line">
          <p className="k-cred-kicker">Cleared for child-facing work</p>
          <span className="k-cred-ref font-mono">
            {workerRef} · {roleLabel(wallet.role_scope)}
          </span>
        </div>

        <div className="k-cred-status-row">
          {!cred && (
            <span className="k-cred-pill-expired">
              <Clock size={18} aria-hidden="true" />
              <span>NO CREDENTIAL</span>
            </span>
          )}
          {status === 'active' && (
            <span className="k-cred-status k-st-cleared">
              <CheckCircle2 size={28} aria-hidden="true" />
              <span>CLEARED</span>
            </span>
          )}
          {status === 'suspended' && (
            <span className="k-cred-status k-st-suspended">
              <PauseCircle size={28} aria-hidden="true" />
              <span>SUSPENDED</span>
            </span>
          )}
          {status === 'revoked' && (
            <span className="k-cred-pill-revoked">
              <XCircle size={20} aria-hidden="true" />
              <span>REVOKED</span>
            </span>
          )}
          {status === 'expired' && (
            <div className="k-cred-expired-wrap">
              <span className="k-cred-pill-expired">
                <Clock size={18} aria-hidden="true" />
                <span>EXPIRED</span>
              </span>
              <span className="k-cred-expired-date">
                Expired on {formatIstDate(cred?.valid_until)}
              </span>
            </div>
          )}
        </div>

        <dl className="k-cred-meta">
          <div>
            <dt>Issuer</dt>
            <dd className="font-mono" title={cred?.issuer_did ?? ''}>
              {cred ? shortDid(cred.issuer_did) : 'Not issued'}
            </dd>
          </div>
          <div>
            <dt>Issued</dt>
            <dd>{formatIstDate(cred?.issued_at)}</dd>
          </div>
          <div>
            <dt>Expires</dt>
            <dd>{formatIstDate(cred?.valid_until)}</dd>
          </div>
        </dl>

        <div className="k-qr-tile-wrap">
          <div className={isCleared ? 'k-qr-tile' : 'k-qr-tile is-invalid'}>
            {qrMatrix && (
              <svg
                viewBox={`0 0 ${vb} ${vb}`}
                width={156}
                height={156}
                role="img"
                aria-label={
                  isCleared
                    ? `Presentation QR for ${workerRef}`
                    : 'Credential not valid for presentation'
                }
                shapeRendering="crispEdges"
                className="k-qr-svg"
              >
                <rect width={vb} height={vb} fill="white" />
                {Array.from({ length: qrSize }, (_, y) =>
                  Array.from({ length: qrSize }, (_, x) =>
                    qrMatrix.get(y, x) ? (
                      <rect
                        key={`${y}-${x}`}
                        x={x + qz}
                        y={y + qz}
                        width={1}
                        height={1}
                        fill="black"
                      />
                    ) : null
                  )
                )}
              </svg>
            )}
            {!isCleared && (
              <div className="k-qr-overlay" role="note">
                Not valid right now
              </div>
            )}
          </div>
          <p className="k-qr-caption">Illustrative QR preview. Schools ask for your clearance through a request below.</p>
        </div>
      </section>

      {/* Status message bar */}
      {!cred && (
        <div className="k-status-bar k-bar-neutral" role="status">
          <Info size={16} aria-hidden="true" />
          <span>No clearance issued yet. Ask the police unit to issue one.</span>
        </div>
      )}
      {status === 'active' && (
        <div className="k-status-bar k-bar-neutral" role="status">
          <Info size={16} aria-hidden="true" />
          <span>
            Active clearance ({cred?.schema_id}). Ready to share selectively.
          </span>
        </div>
      )}
      {status === 'suspended' && (
        <div className="k-status-bar k-bar-alert" role="status">
          <PauseCircle size={16} aria-hidden="true" />
          <span>Your clearance is currently suspended.</span>
        </div>
      )}
      {status === 'revoked' && (
        <div className="k-status-bar k-bar-alert" role="status">
          <XCircle size={16} aria-hidden="true" />
          <span>Your clearance was revoked and cannot be restored.</span>
        </div>
      )}
      {status === 'expired' && (
        <div className="k-status-bar k-bar-neutral" role="status">
          <Clock size={16} aria-hidden="true" />
          <span>Expired on {formatIstDate(cred?.valid_until)}</span>
        </div>
      )}

      {/* Requests from schools: the worker decides what to show */}
      <section className="k-share-card k-inbox" aria-label="Requests from schools" data-worker-inbox>
        <h3>
          Requests from schools
          {pending.length > 0 && (
            <span className="k-count-pill" data-inbox-count>
              {pending.length}
            </span>
          )}
        </h3>

        {notice && (
          <div className="k-status-bar k-bar-neutral" role="status" data-worker-notice>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {pending.length === 0 ? (
          <p className="k-share-help" data-inbox-empty>
            No requests right now. A school asks here when it needs to check your clearance.
          </p>
        ) : (
          <ul className="k-inbox-list">
            {pending.map((r) => {
              const isOpen = r.request_id === openId;
              return (
                <li key={r.request_id} className="k-inbox-item" data-inbox-request={r.request_id} data-request-school={r.school_id}>
                  <div className="k-inbox-row">
                    <div className="k-inbox-copy">
                      <strong>{r.school_label}</strong>
                      <small>asks to see: {describeClaims(r.requested_claims)}</small>
                    </div>
                    <button
                      type="button"
                      className={isOpen ? 'k-btn-outline k-btn-sm' : 'k-btn-yellow k-btn-sm'}
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenId(isOpen ? null : r.request_id);
                        setConsentError('');
                      }}
                      data-request-open={r.request_id}
                    >
                      {isOpen ? 'Close' : 'Review'}
                    </button>
                  </div>
                  {isOpen && openRequest && (
                    <ConsentPanel
                      request={openRequest}
                      schemaId={cred?.schema_id}
                      credentialStatus={status}
                      selected={selectedFor(openRequest)}
                      onToggle={(claim) => toggleFor(openRequest, claim)}
                      onApprove={() => approve(openRequest)}
                      onDecline={() => decline(openRequest)}
                      busy={busyId === openRequest.request_id}
                      error={consentError}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {earlier.length > 0 && (
          <div className="k-inbox-earlier" data-inbox-earlier>
            <h4>Earlier requests</h4>
            <ul className="k-inbox-list">
              {earlier.map((r) => (
                <li key={r.request_id} className="k-inbox-past" data-past-request={r.request_id}>
                  <strong>{r.school_label}</strong>
                  <small>
                    {r.status === 'declined'
                      ? 'You declined'
                      : `You approved: ${describeClaims(r.disclose ?? [])}`}
                  </small>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
