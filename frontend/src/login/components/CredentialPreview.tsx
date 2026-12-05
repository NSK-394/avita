import { CheckCircle2 } from 'lucide-react';
import { ROLE_MAP, type Role } from '../roles';
import { tKey, type TranslationDict } from '../../i18n';

export interface CredentialPreviewProps {
  role: Role;
  dict: TranslationDict;
}

/**
 * Minimal synthetic credential card on the left stage showing how an
 * AVITA credential moves between issuer, holder, and verifier.
 */
export function CredentialPreview({ role, dict }: CredentialPreviewProps) {
  const meta = ROLE_MAP[role];

  return (
    <aside
      className="av-cred-preview"
      aria-label={`${tKey(dict, 'preview.sampleBadge')}: ${tKey(dict, 'preview.credType')}`}
      data-role={role}
    >
      <div className="av-cred-top">
        <div className="av-cred-badges">
          <span className="av-cred-sample">{tKey(dict, 'preview.sampleBadge')}</span>
          <span className="av-cred-type">
            {tKey(dict, 'preview.credType')} · {tKey(dict, 'preview.schemaLabel')}{' '}
            {tKey(dict, 'preview.schemaVersion')}
          </span>
        </div>
        <span className="av-cred-status">
          <CheckCircle2 size={13} aria-hidden="true" />
          <span>{tKey(dict, 'preview.statusCleared')}</span>
        </span>
      </div>

      <dl className="av-cred-fields">
        <div>
          <dt>{tKey(dict, 'preview.issuerLabel')}</dt>
          <dd className="font-mono">{tKey(dict, 'preview.issuerDid')}</dd>
        </div>
        <div>
          <dt>{tKey(dict, 'preview.refLabel')}</dt>
          <dd className="font-mono tabular-nums">{tKey(dict, 'preview.refValue')}</dd>
        </div>
      </dl>

      <div key={role} className="av-cred-role-frame">
        <span className="av-cred-stage-tag">{tKey(dict, meta.previewStageKey)}</span>
        <span className="av-cred-action">{tKey(dict, meta.previewActionKey)}</span>
        <p className="av-cred-summary">{tKey(dict, meta.previewSummaryKey)}</p>
      </div>
    </aside>
  );
}
