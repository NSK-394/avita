import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, CloudOff, Loader2 } from 'lucide-react';
import {
  api,
  ApiClientError,
  type ChallengeResponse,
  type DisclosedRecord,
  type PresentationResponse,
  type VerifyResponse,
} from '../../api';
import { SCHOOL_AUDIENCES } from './WorkerView';
import { SchoolRequests } from './SchoolRequests';

export interface SchoolViewProps {
  refreshEpoch: number;
  activeChallenge: ChallengeResponse | null;
  pendingPresentation: PresentationResponse | null;
  onChallengeCreated: (challenge: ChallengeResponse) => void;
  onPresentationVerified: () => void;
  onCallsChanged: () => void;
  onAnnounce: (msg: string) => void;
}

const FIELD_LABELS: Record<string, string> = {
  cleared_child_facing: 'Cleared for child-facing work',
  national_registry_checked: 'National registry checked',
  role_scope: 'Role',
  age_18_plus: 'Over 18 (derived without birth date)',
  photo_sha256: 'Photo fingerprint',
};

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

function formatDisclosedValue(key: string, val: unknown): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (key === 'photo_sha256' && typeof val === 'string') {
    return `${val.slice(0, 12)}…`;
  }
  return String(val ?? '—');
}

/**
 * The school screen: the consent-request flow first (staff roster, requests, nightly check),
 * then the original gate check, where the school makes a challenge and the worker presents.
 */
export function SchoolView(props: SchoolViewProps) {
  return (
    <div className="k-school-wrap">
      <SchoolRequests
        refreshEpoch={props.refreshEpoch}
        onCallsChanged={props.onCallsChanged}
        onAnnounce={props.onAnnounce}
      />
      <section className="k-gate-section" aria-label="Gate check without a request" data-gate-check>
        <h2 className="k-section-title">Gate check without a request</h2>
        <p className="k-police-sub">
          The challenge flow: create a challenge, the worker presents against it, then verify here.
        </p>
        <GateCheck {...props} />
      </section>
    </div>
  );
}

function GateCheck({
  refreshEpoch,
  activeChallenge,
  pendingPresentation,
  onChallengeCreated,
  onPresentationVerified,
  onCallsChanged,
  onAnnounce,
}: SchoolViewProps) {
  const [audience, setAudience] = useState<string>(SCHOOL_AUDIENCES[0].id);
  const [workerRef, setWorkerRef] = useState<string>(
    pendingPresentation?.worker_ref ?? 'W-01'
  );
  const [disclosedList, setDisclosedList] = useState<DisclosedRecord[]>([]);

  const [busyMode, setBusyMode] = useState<'verify' | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifyResponse | null>(null);
  const [backendError, setBackendError] = useState<string>('');

  const inFlightRef = useRef(false);

  const loadDisclosed = useCallback(async () => {
    try {
      const list = await api.listDisclosed();
      setDisclosedList(list);
    } catch {
      // Disclosed panel quietly skips if unreachable; primary action surfaces error clearly.
    }
  }, []);

  useEffect(() => {
    loadDisclosed();
  }, [loadDisclosed, refreshEpoch]);

  useEffect(() => {
    if (pendingPresentation) {
      setAudience(pendingPresentation.audience);
      setWorkerRef(pendingPresentation.worker_ref);
    }
  }, [pendingPresentation]);

  const handleGuidedVerify = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusyMode('verify');
    setBackendError('');

    try {
      if (pendingPresentation && pendingPresentation.audience === audience) {
        const res = await api.verifyPresentation({
          presentation: pendingPresentation.presentation,
          audience,
          nonce: pendingPresentation.nonce,
          worker_ref: workerRef.trim() || pendingPresentation.worker_ref,
        });
        setVerifyResult(res);
        onPresentationVerified();
        await loadDisclosed();
        onCallsChanged();
        onAnnounce(
          res.result === 'cleared'
            ? `${res.worker_ref}: CLEARED`
            : `${res.worker_ref}: NOT CURRENTLY CLEARED`
        );
      } else {
        const ch = await api.createChallenge(audience);
        onChallengeCreated(ch);
        onCallsChanged();
        onAnnounce('Challenge created. Ask the worker to present their credential.');
      }
    } catch (err) {
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError('unreachable', 'Backend not reachable');
      onCallsChanged();
      // Never show a false "Not currently cleared" when backend is unreachable
      setBackendError(
        apiErr.kind === 'unreachable' ? 'Backend not reachable' : apiErr.userMessage
      );
      onAnnounce(apiErr.userMessage);
    } finally {
      inFlightRef.current = false;
      setBusyMode(null);
    }
  };

  const handleNewChallenge = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusyMode('verify');
    setBackendError('');
    try {
      const ch = await api.createChallenge(audience);
      onChallengeCreated(ch);
      onCallsChanged();
      onAnnounce('Fresh challenge ready for worker.');
    } catch (err) {
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError('unreachable', 'Backend not reachable');
      setBackendError(
        apiErr.kind === 'unreachable' ? 'Backend not reachable' : apiErr.userMessage
      );
    } finally {
      inFlightRef.current = false;
      setBusyMode(null);
    }
  };

  const hasPendingForAudience = Boolean(
    pendingPresentation && pendingPresentation.audience === audience
  );
  const schoolDisclosed = disclosedList.filter((d) => d.audience === audience);
  const isBusy = busyMode !== null;

  return (
    <div className="k-gate-check">
      <div className="k-school-top-controls">
        <div className="k-field">
          <label htmlFor="k-verifying-as">Verifying as</label>
          <select
            id="k-verifying-as"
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

        <div className="k-field">
          <label htmlFor="k-gate-worker">Worker ref at gate</label>
          <input
            id="k-gate-worker"
            className="k-select font-mono"
            value={workerRef}
            onChange={(e) => setWorkerRef(e.target.value)}
            placeholder="W-01"
          />
        </div>
      </div>

      {backendError && (
        <section className="k-school-error-card" role="alert">
          <CloudOff size={28} aria-hidden="true" />
          <h2>{backendError}</h2>
          <button
            type="button"
            className="k-btn-yellow"
            disabled={isBusy}
            onClick={handleGuidedVerify}
          >
            Try again
          </button>
        </section>
      )}

      {!backendError && busyMode === 'verify' && (
        <section className="k-school-result-wrap" aria-label="Checking verification status">
          <div className="k-banner k-banner-checking" role="status">
            <Loader2 size={30} className="k-spin" aria-hidden="true" />
            <span>Checking…</span>
          </div>
          <div className="k-checking-dashed">Checking with Sethu…</div>
        </section>
      )}

      {!backendError && busyMode !== 'verify' && !verifyResult && (
        <section className="k-school-empty-card" aria-label="Verification status">
          <h2>
            {hasPendingForAudience
              ? `Presentation ready from ${pendingPresentation?.worker_ref}`
              : 'No presentation received yet'}
          </h2>
          <p>
            {hasPendingForAudience
              ? 'Verify this presentation against the single-use school challenge.'
              : activeChallenge && activeChallenge.audience === audience
                ? 'Challenge active. Ask the worker to press Present to school.'
                : 'Start a challenge or ask the worker to present their credential.'}
          </p>

          <div className="k-school-actions">
            <button
              type="button"
              className="k-btn-yellow"
              disabled={isBusy}
              onClick={handleGuidedVerify}
              data-school-verify
            >
              {hasPendingForAudience ? 'Verify presentation' : 'Create challenge'}
            </button>
          </div>
        </section>
      )}

      {!backendError && busyMode !== 'verify' && verifyResult && (
        <section className="k-school-result-wrap" aria-label="Verification result">
          <p className="k-school-worker font-mono">{verifyResult.worker_ref}</p>

          {verifyResult.result === 'cleared' ? (
            <div className="k-banner k-banner-cleared" role="status" data-school-banner="cleared">
              <CheckCircle2 size={36} aria-hidden="true" />
              <span>CLEARED</span>
            </div>
          ) : (
            <div
              className="k-banner k-banner-not-cleared"
              role="status"
              data-school-banner="not_cleared"
            >
              <AlertCircle size={36} aria-hidden="true" />
              <span>
                NOT CURRENTLY
                <br />
                CLEARED
              </span>
            </div>
          )}

          <p className="k-school-meta">
            Last checked at {formatTime(verifyResult.checked_at)}
          </p>

          {verifyResult.result === 'not_cleared' && (
            <p className="k-school-action-note">
              Do not assign child-facing duties. Contact your police unit.
            </p>
          )}

          {Object.keys(verifyResult.disclosed).length > 0 && (
            <div className="k-share-card" aria-label="What was shared">
              <h3>What was shared</h3>
              <dl className="k-disclosed-dl">
                {Object.entries(verifyResult.disclosed).map(([k, v]) => (
                  <div key={k} className="k-disclosed-row">
                    <dt>{FIELD_LABELS[k] ?? k}</dt>
                    <dd className="font-mono">{formatDisclosedValue(k, v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="k-school-actions">
            {hasPendingForAudience ? (
              <button
                type="button"
                className="k-btn-yellow"
                disabled={isBusy}
                onClick={handleGuidedVerify}
                data-school-verify
              >
                Verify presentation
              </button>
            ) : (
              <button
                type="button"
                className="k-btn-outline"
                disabled={isBusy}
                onClick={handleNewChallenge}
                data-school-challenge
              >
                New challenge
              </button>
            )}
          </div>
        </section>
      )}

      {schoolDisclosed.length > 0 && (
        <section className="k-share-card k-disclosed-history" aria-label="Stored school records">
          <h3>Stored disclosures ({schoolDisclosed.length})</h3>
          {schoolDisclosed.map((rec) => (
            <div key={`${rec.audience}-${rec.worker_ref}`} className="k-disclosed-record">
              <div className="k-disclosed-rec-head">
                <strong className="font-mono">{rec.worker_ref}</strong>
                <span className="k-school-meta">Verified at {formatTime(rec.verified_at)}</span>
              </div>
              <div className="k-disclosed-tags">
                {Object.entries(rec.disclosed).map(([k, v]) => (
                  <span key={k} className="k-disclosed-tag font-mono">
                    {FIELD_LABELS[k] ?? k}: {formatDisclosedValue(k, v)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
