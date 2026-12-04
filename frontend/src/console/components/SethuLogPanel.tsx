import { useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import type { SethuCallEntry } from '../../api';

export interface SethuLogPanelProps {
  calls: SethuCallEntry[];
  clearing: boolean;
  onClear: () => void;
}

function formatCallTime(iso: string): { full: string; short: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { full: iso.slice(11, 19), short: iso.slice(11, 16) };
  const full = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
  return { full, short: full.slice(0, 5) };
}

function isCallOk(entry: SethuCallEntry): boolean {
  if (!entry.ok || entry.http_status >= 400) return false;
  if (entry.summary && entry.summary.startsWith('failed:')) return false;
  return true;
}

export function SethuLogPanel({ calls, clearing, onClear }: SethuLogPanelProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const latest = calls[0];
  const latestOk = latest ? isCallOk(latest) : true;
  const latestTime = latest ? formatCallTime(latest.at) : null;
  const requestClear = () => setConfirmClear(true);
  const confirmAndClear = () => {
    setConfirmClear(false);
    onClear();
  };

  return (
    <>
      <aside className="k-sethu-desktop" aria-label="Sethu calls">
        <div className="k-sethu-head">
          <h2>Sethu calls</h2>
        </div>

        <ul className="k-sethu-list">
          {calls.length === 0 ? (
            <li className="k-sethu-empty">No Sethu calls yet.</li>
          ) : (
            calls.map((c) => {
              const t = formatCallTime(c.at);
              const ok = isCallOk(c);
              return (
                <li key={c.id} className="k-sethu-row">
                  <span className="k-sethu-time font-mono tabular-nums">{t.full}</span>
                  <span className="k-sethu-name font-mono" title={c.summary ?? c.op}>
                    {c.op}
                  </span>
                  <span className={ok ? 'k-pill k-pill-ok' : 'k-pill k-pill-rej'}>
                    {ok ? 'OK' : 'Rejected'}
                  </span>
                </li>
              );
            })
          )}
        </ul>

        <div className="k-sethu-foot">
          <button
            type="button"
            className="k-btn-dark-outline"
            disabled={clearing}
            onClick={requestClear}
            data-clear-calls
          >
            {clearing ? 'Clearing…' : 'Clear'}
          </button>
          {confirmClear && (
            <div className="k-sethu-confirm" role="alertdialog" aria-label="Confirm clear Sethu calls">
              <span>Clear the visible Sethu call log?</span>
              <div>
                <button type="button" className="k-btn-dark-outline" disabled={clearing} onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
                <button type="button" className="k-btn-yellow" disabled={clearing} onClick={confirmAndClear} data-confirm-clear-calls>
                  Confirm clear
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <aside className="k-sethu-mobile" aria-label="Sethu calls drawer">
        {drawerOpen && (
          <div className="k-sethu-drawer-body">
            <ul className="k-sethu-list">
              {calls.length === 0 ? (
                <li className="k-sethu-empty">No Sethu calls yet.</li>
              ) : (
                calls.map((c) => {
                  const t = formatCallTime(c.at);
                  const ok = isCallOk(c);
                  return (
                    <li key={c.id} className="k-sethu-row">
                      <span className="k-sethu-time font-mono tabular-nums">{t.full}</span>
                      <span className="k-sethu-name font-mono">{c.op}</span>
                      <span className={ok ? 'k-pill k-pill-ok' : 'k-pill k-pill-rej'}>
                        {ok ? 'OK' : 'Rejected'}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
            <div className="k-sethu-foot">
              <button
                type="button"
                className="k-btn-dark-outline"
                disabled={clearing}
                onClick={requestClear}
              >
                {clearing ? 'Clearing…' : 'Clear'}
              </button>
              {confirmClear && (
                <div className="k-sethu-confirm" role="alertdialog" aria-label="Confirm clear Sethu calls">
                  <span>Clear the visible Sethu call log?</span>
                  <div>
                    <button type="button" className="k-btn-dark-outline" disabled={clearing} onClick={() => setConfirmClear(false)}>
                      Cancel
                    </button>
                    <button type="button" className="k-btn-yellow" disabled={clearing} onClick={confirmAndClear}>
                      Confirm clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          className="k-sethu-bar"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen((v) => !v)}
        >
          <span className="k-sethu-bar-title">Sethu calls ({calls.length})</span>
          {latest && latestTime && (
            <span className="k-sethu-bar-latest font-mono">
              {latestTime.short} {latest.op}
            </span>
          )}
          <span className="k-sethu-bar-right">
            {latest && (
              <span className={latestOk ? 'k-pill k-pill-ok' : 'k-pill k-pill-rej'}>
                {latestOk ? 'OK' : 'Rejected'}
              </span>
            )}
            {drawerOpen ? (
              <ChevronDown size={16} aria-hidden="true" />
            ) : (
              <ChevronUp size={16} aria-hidden="true" />
            )}
          </span>
        </button>
      </aside>
    </>
  );
}
