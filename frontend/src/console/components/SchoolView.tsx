import { useCallback, useEffect, useState } from 'react';
import { api, type DisclosedRecord } from '../../api';
import { GREENFIELD } from '../../claims';
import { POLL_INTERVAL_MS, usePoll } from '../../usePoll';
import { SchoolRequests } from './SchoolRequests';

export interface SchoolViewProps {
  refreshEpoch: number;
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
 * The school screen: the consent-request flow (staff roster, requests, nightly check),
 * then the records the school kept from approved requests.
 */
export function SchoolView({ refreshEpoch, onCallsChanged, onAnnounce }: SchoolViewProps) {
  const [disclosedList, setDisclosedList] = useState<DisclosedRecord[]>([]);

  const loadDisclosed = useCallback(async () => {
    try {
      const list = await api.listDisclosed();
      setDisclosedList(list);
    } catch {
      // The stored-records panel quietly skips if unreachable; the request actions surface errors.
    }
  }, []);

  useEffect(() => {
    loadDisclosed();
  }, [loadDisclosed, refreshEpoch]);

  usePoll(loadDisclosed, POLL_INTERVAL_MS);

  const schoolDisclosed = disclosedList.filter((d) => d.audience === GREENFIELD.audience);

  return (
    <div className="k-school-wrap">
      <SchoolRequests
        refreshEpoch={refreshEpoch}
        onCallsChanged={onCallsChanged}
        onAnnounce={onAnnounce}
      />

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
