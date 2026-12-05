import type { Role } from '../roles';
import { tKey, type TranslationDict } from '../../i18n';
import { AvitaLogo } from './AvitaLogo';
import { CredentialPreview } from './CredentialPreview';

export interface BrandPanelProps {
  selectedRole: Role;
  verifying: boolean;
  dict: TranslationDict;
}

export function BrandPanel({ selectedRole, verifying, dict }: BrandPanelProps) {
  return (
    <section className="av-brand" aria-label={tKey(dict, 'brand.wordmark')}>
      <div className="av-id">
        <AvitaLogo size={54} verifyAnim={verifying} />
        <div>
          <div className="av-wordmark">{tKey(dict, 'brand.wordmark')}</div>
          <div className="av-sub">{tKey(dict, 'brand.subtitle')}</div>
        </div>
      </div>

      <div className="av-gold-rule" aria-hidden="true" />

      <h1>{tKey(dict, 'brand.headline')}</h1>
      <p className="av-lead">{tKey(dict, 'brand.lead')}</p>

      <CredentialPreview role={selectedRole} dict={dict} />
    </section>
  );
}
