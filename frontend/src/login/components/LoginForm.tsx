import { ArrowRight, KeyRound, Network, EyeOff as PrivacyIcon } from 'lucide-react';
import { ROLE_MAP, type Role } from '../roles';
import { tKey, type TranslationDict } from '../../i18n';
import { RoleSelector } from './RoleSelector';

export interface LoginFormProps {
  role: Role;
  onRoleChange: (role: Role) => void;
  onContinue: (role: Role) => void;
  verifyingMoment: boolean;
  dict: TranslationDict;
}

/**
 * Rehearsal-only role picker (no browser password or DID login).
 */
export function LoginForm({
  role,
  onRoleChange,
  onContinue,
  verifyingMoment,
  dict,
}: LoginFormProps) {
  const roleLabel = tKey(dict, ROLE_MAP[role].titleKey);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (verifyingMoment) return;
    onContinue(role);
  };

  return (
    <form className="av-form" noValidate onSubmit={handleSubmit}>
      <div className="av-eyebrow">{tKey(dict, 'form.eyebrow')}</div>
      <h2>{tKey(dict, 'form.heading')}</h2>
      <p className="av-form-lead">{tKey(dict, 'form.rolePickerLead')}</p>

      <RoleSelector value={role} onChange={onRoleChange} dict={dict} />

      <div className="av-demo-box">
        <div className="av-demo-head">
          <span className="av-dot av-dot-amber" aria-hidden="true" />
          <span>{tKey(dict, 'form.rehearsalNotice')}</span>
        </div>
        <p className="av-demo-hint">{tKey(dict, 'form.rehearsalHint')}</p>
      </div>

      <button
        type="submit"
        className="av-btn-primary"
        disabled={verifyingMoment}
        data-continue-role
      >
        <span>
          {verifyingMoment
            ? tKey(dict, 'form.verifyingMoment')
            : tKey(dict, 'form.continueAs', { role: roleLabel })}
        </span>
        {!verifyingMoment && <ArrowRight size={15} aria-hidden="true" />}
      </button>

      <div className="av-trust">
        <span>
          <KeyRound size={12} aria-hidden="true" />
          {tKey(dict, 'trust.credential')}
        </span>
        <span>
          <Network size={12} aria-hidden="true" />
          {tKey(dict, 'trust.sethu')}
        </span>
        <span>
          <PrivacyIcon size={12} aria-hidden="true" />
          {tKey(dict, 'trust.privacy')}
        </span>
      </div>
    </form>
  );
}
