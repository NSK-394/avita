import { AlertCircle, Loader2, Lock } from 'lucide-react';
import type { CredentialStatus, DisclosableField, VerificationRequest } from '../../api';
import {
  CLAIM_CHOICES,
  alwaysShownClaims,
  buildDisclose,
  claimLabel,
  describeClaims,
} from '../../claims';

/** Plain statement shown to the worker when their own credential cannot be presented; null when it can. */
export function approveBlockedMessage(status: CredentialStatus | null): string | null {
  switch (status) {
    case 'active':
      return null;
    case 'suspended':
      return 'Your clearance is currently suspended, so you cannot approve this request.';
    case 'revoked':
      return 'Your clearance was revoked, so you cannot approve this request.';
    case 'expired':
      return 'Your clearance has expired, so you cannot approve this request.';
    default:
      return 'You have no clearance yet, so you cannot approve this request. Ask the police unit to issue one.';
  }
}

export interface ClaimChoiceProps {
  /** The optional claims the school asked for: the only tick boxes shown. */
  requested: readonly DisclosableField[];
  selected: readonly DisclosableField[];
  /** Claims the school always sees: shown ticked and locked. */
  alwaysShown: readonly string[];
  onToggle: (claim: DisclosableField) => void;
  disabled?: boolean;
}

/** What to share: the always-shown claims locked on, the requested optional claims free to untick. */
export function ClaimChoice({ requested, selected, alwaysShown, onToggle, disabled }: ClaimChoiceProps) {
  return (
    <div className="k-disclose-list" data-claim-choice>
      {alwaysShown.map((key) => (
        <label key={key} className="k-disclose-item is-checked is-locked">
          <input type="checkbox" checked disabled readOnly data-consent-locked={key} />
          <span className="k-disclose-copy">
            <strong>{claimLabel(key)}</strong>
            <small>Always shown to the school</small>
          </span>
          <Lock size={13} aria-hidden="true" className="k-lock-icon" />
        </label>
      ))}

      {requested.map((key) => {
        const checked = selected.includes(key);
        const choice = CLAIM_CHOICES[key];
        return (
          <label key={key} className={checked ? 'k-disclose-item is-checked' : 'k-disclose-item'}>
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={() => onToggle(key)}
              data-consent-claim={key}
            />
            <span className="k-disclose-copy">
              <strong>{choice.label}</strong>
              <small>{choice.hint}</small>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export interface ConsentPanelProps {
  request: VerificationRequest;
  /** Schema of the worker's current credential, to know which claims are always shown. */
  schemaId?: string | null;
  credentialStatus: CredentialStatus | null;
  selected: readonly DisclosableField[];
  onToggle: (claim: DisclosableField) => void;
  onApprove: () => void;
  onDecline: () => void;
  busy?: boolean;
  error?: string;
}

/** The worker's decision on one request: tick what to share, then Approve or Decline. */
export function ConsentPanel({
  request,
  schemaId,
  credentialStatus,
  selected,
  onToggle,
  onApprove,
  onDecline,
  busy = false,
  error,
}: ConsentPanelProps) {
  const blocked = approveBlockedMessage(credentialStatus);
  const disclose = buildDisclose(request.requested_claims, selected);
  const withheld = request.requested_claims.filter((c) => !disclose.includes(c));

  return (
    <div
      className="k-consent-panel"
      role="group"
      aria-label={`Share with ${request.school_label}`}
      data-consent-panel={request.request_id}
    >
      <p className="k-consent-ask">
        <strong>{request.school_label}</strong> asks to see {describeClaims(request.requested_claims)}.
        You choose what to show.
      </p>

      <ClaimChoice
        requested={request.requested_claims}
        selected={selected}
        alwaysShown={alwaysShownClaims(schemaId)}
        onToggle={onToggle}
        disabled={busy}
      />

      <div className="k-share-preview" aria-label="Before approving summary">
        <div>
          <strong>Will share:</strong> {disclose.length > 0 ? describeClaims(disclose) : 'none of the optional claims'}
        </div>
        <div>
          <strong>Withheld:</strong> {withheld.length > 0 ? describeClaims(withheld) : 'None'}
        </div>
        <p className="k-share-help">
          The school needs the photo to match you at the gate. Without it the check will not clear.
        </p>
      </div>

      {blocked && (
        <div className="k-status-bar k-bar-alert" role="status" data-consent-blocked>
          <AlertCircle size={16} aria-hidden="true" />
          <span>{blocked}</span>
        </div>
      )}
      {error && (
        <div className="k-status-bar k-bar-alert" role="alert" data-consent-error>
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="k-consent-actions">
        <button
          type="button"
          className="k-btn-yellow"
          disabled={busy || blocked !== null}
          onClick={onApprove}
          data-consent-approve
        >
          {busy && <Loader2 size={14} className="k-spin" aria-hidden="true" />}
          <span>Approve</span>
        </button>
        <button
          type="button"
          className="k-btn-outline"
          disabled={busy}
          onClick={onDecline}
          data-consent-decline
        >
          Decline
        </button>
      </div>
    </div>
  );
}
