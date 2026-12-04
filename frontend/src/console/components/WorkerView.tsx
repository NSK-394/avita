import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Lock,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import {
  api,
  ApiClientError,
  type ApiWorker,
  type ChallengeResponse,
  type DisclosableField,
  type PresentationResponse,
} from '../../api';

export const SCHOOL_AUDIENCES = [
  { id: 'school:greenfield-public-school', label: 'Greenfield Public School' },
  { id: 'school:riverside-school', label: 'Riverside School' },
] as const;

const DISCLOSURE_OPTIONS: ReadonlyArray<{
  key: DisclosableField;
  label: string;
  hint: string;
}> = [
  { key: 'role_scope', label: 'Role', hint: 'Work category' },
  { key: 'age_18_plus', label: 'Over 18', hint: 'Derived without birth date' },
  { key: 'photo_sha256', label: 'Photo', hint: 'Required at school gate' },
];

export interface WorkerViewProps {
  refreshEpoch: number;
  activeChallenge: ChallengeResponse | null;
  lastPresentation: PresentationResponse | null;
  onPresented: (res: PresentationResponse) => void;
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
  refreshEpoch,
  activeChallenge,
  lastPresentation,
  onPresented,
  onCallsChanged,
  onAnnounce,
}: WorkerViewProps) {
  const [workers, setWorkers] = useState<ApiWorker[]>([]);
  const [selectedRef, setSelectedRef] = useState<string>('W-01');
  const [audience, setAudience] = useState<string>(SCHOOL_AUDIENCES[0].id);
  const [discloseMap, setDiscloseMap] = useState<Record<DisclosableField, boolean>>({
    role_scope: true,
    age_18_plus: true,
    photo_sha256: true,
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [presenting, setPresenting] = useState(false);
  const [presentError, setPresentError] = useState('');
  const [justPresented, setJustPresented] = useState(false);

  const inFlightRef = useRef(false);

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const list = await api.listWorkers();
      setWorkers(list);
      if (list.length > 0 && !list.some((w) => w.worker_ref === selectedRef)) {
        setSelectedRef(list[0].worker_ref);
      }
    } catch (err) {
      const e = err as ApiClientError;
      setLoadError(e.userMessage || 'Backend not reachable');
    } finally {
      setLoading(false);
    }
  }, [selectedRef]);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers, refreshEpoch]);

  useEffect(() => {
    setPresentError('');
    setJustPresented(false);
  }, [selectedRef, audience]);

  const worker = workers.find((w) => w.worker_ref === selectedRef) ?? workers[0] ?? null;
  const cred = worker?.credential ?? null;
  const status = cred?.status ?? null;
  const isCleared = status === 'active';

  const checkedFields = useMemo(
    () =>
      DISCLOSURE_OPTIONS.filter((o) => discloseMap[o.key]).map((o) => o.key),
    [discloseMap]
  );

  const currentWorkerPresentation =
    lastPresentation &&
    lastPresentation.worker_ref === worker?.worker_ref &&
    lastPresentation.audience === audience
      ? lastPresentation
      : null;

  const qrContent = currentWorkerPresentation
    ? currentWorkerPresentation.presentation
    : worker
      ? `avita://wallet/${worker.worker_ref}`
      : '';

  const qrMatrix = useMemo(() => {
    if (!qrContent) return null;
    try {
      const text = qrContent.length > 400 ? qrContent.slice(0, 400) : qrContent;
      return QRCode.create(text, { errorCorrectionLevel: 'M' }).modules;
    } catch {
      return null;
    }
  }, [qrContent]);

  const toggleField = (field: DisclosableField) => {
    setDiscloseMap((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handlePresent = async () => {
    if (!worker || !isCleared || inFlightRef.current) return;
    inFlightRef.current = true;
    setPresenting(true);
    setPresentError('');
    setJustPresented(false);

    try {
      const matchingChallenge =
        activeChallenge && activeChallenge.audience === audience
          ? activeChallenge.nonce
          : undefined;

      const res = await api.createPresentation({
        worker_ref: worker.worker_ref,
        audience,
        disclose: checkedFields,
        ...(matchingChallenge ? { nonce: matchingChallenge } : {}),
      });

      onPresented(res);
      onCallsChanged();
      setJustPresented(true);
      onAnnounce(`Presentation prepared for ${audience}`);
    } catch (err) {
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError('server', 'Something went wrong. Nothing was changed.');
      onCallsChanged();
      setPresentError(apiErr.userMessage);
      onAnnounce(apiErr.userMessage);
    } finally {
      inFlightRef.current = false;
      setPresenting(false);
    }
  };

  if (loading && workers.length === 0) {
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
          <button type="button" className="k-btn-yellow" onClick={loadWorkers}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!worker) return null;

  const qrSize = qrMatrix?.size ?? 25;
  const qz = 3;
  const vb = qrSize + qz * 2;
  const audienceLabel =
    SCHOOL_AUDIENCES.find((a) => a.id === audience)?.label ?? audience;

  return (
    <div className="k-worker-wrap" data-worker-status={status ?? 'unissued'}>
      <div className="k-field">
        <label htmlFor="k-acting-as">Acting as</label>
        <select
          id="k-acting-as"
          className="k-select"
          value={worker.worker_ref}
          onChange={(e) => setSelectedRef(e.target.value)}
        >
          {workers.map((w) => (
            <option key={w.worker_ref} value={w.worker_ref}>
              {w.display_name} ({w.worker_ref}) · {w.role_scope}
            </option>
          ))}
        </select>
      </div>

      {/* Black Digital ID Card (16px rounded) */}
      <section className="k-cred-card" aria-label="Worker clearance credential">
        <div className="k-cred-top-line">
          <p className="k-cred-kicker">Cleared for child-facing work</p>
          <span className="k-cred-ref font-mono">{worker.worker_ref}</span>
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
                    ? `Presentation QR for ${worker.display_name}`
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
          <p className="k-qr-caption">Illustrative QR preview — use “Present to school” to create a live presentation.</p>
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

      {/* Selective disclosure card */}
      <section className="k-share-card" aria-label="What to share">
        <h3>Choose what to share</h3>

        <div className="k-always-row">
          <span className="k-chip-locked">
            <Lock size={13} aria-hidden="true" />
            <span>Clearance status &amp; expiry (always included)</span>
          </span>
        </div>

        <div className="k-disclose-list">
          {DISCLOSURE_OPTIONS.map((opt) => {
            const checked = discloseMap[opt.key];
            return (
              <label key={opt.key} className={checked ? 'k-disclose-item is-checked' : 'k-disclose-item'}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleField(opt.key)}
                  data-disclose={opt.key}
                />
                <span className="k-disclose-copy">
                  <strong>{opt.label}</strong>
                  <small>{opt.hint}</small>
                </span>
              </label>
            );
          })}
        </div>

        <div className="k-share-preview" aria-label="Before presenting summary">
          <div>
            <strong>Will share:</strong>{' '}
            {checkedFields.length > 0 ? checkedFields.join(', ') : 'none of the optional claims'}
          </div>
          <div>
            <strong>Withheld:</strong>{' '}
            {DISCLOSURE_OPTIONS.filter((o) => !discloseMap[o.key])
              .map((o) => o.label)
              .join(', ') || 'None'}
          </div>
          <p className="k-share-help">
            Never stored or shared: birth date, home address, phone number or case history.
          </p>
        </div>
      </section>

      <div className="k-field">
        <label htmlFor="k-present-audience">School verifier</label>
        <select
          id="k-present-audience"
          className="k-select"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
        >
          {SCHOOL_AUDIENCES.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>
      </div>

      {presentError && (
        <div className="k-status-bar k-bar-alert" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{presentError}</span>
        </div>
      )}

      <button
        type="button"
        className="k-btn-yellow k-btn-full"
        disabled={!isCleared || presenting}
        onClick={handlePresent}
        data-present-submit
      >
        {presenting ? (
          <>
            <Loader2 size={16} className="k-spin" aria-hidden="true" />
            <span>Creating presentation…</span>
          </>
        ) : (
          <span>Present to {audienceLabel}</span>
        )}
      </button>

      {currentWorkerPresentation && (
        <div
          className={justPresented ? 'k-present-success is-fresh' : 'k-present-success'}
          role="status"
          data-presentation-ready
        >
          <div className="k-present-success-head">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>Presentation ready for {audienceLabel}</span>
          </div>
          <p className="k-present-shared-line">
            <strong>Shared fields:</strong>{' '}
            {currentWorkerPresentation.disclose.length > 0
              ? currentWorkerPresentation.disclose.join(', ')
              : 'Status & expiry only (no optional claims)'}
          </p>
        </div>
      )}
    </div>
  );
}
