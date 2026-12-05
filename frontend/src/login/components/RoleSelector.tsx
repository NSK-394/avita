import { ShieldCheck, WalletCards, School, Check } from 'lucide-react';
import { ROLES, type Role } from '../roles';
import { tKey, type TranslationDict } from '../../i18n';

const ROLE_ICONS = {
  police: ShieldCheck,
  wallet: WalletCards,
  school: School,
} as const;

export interface RoleSelectorProps {
  value: Role;
  onChange: (role: Role) => void;
  dict: TranslationDict;
}

export function RoleSelector({ value, onChange, dict }: RoleSelectorProps) {
  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = ROLES[(idx + 1) % ROLES.length];
      onChange(next.id);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = ROLES[(idx - 1 + ROLES.length) % ROLES.length];
      onChange(prev.id);
    }
  };

  return (
    <div
      className="av-roles"
      role="radiogroup"
      aria-label={tKey(dict, 'form.roleGroupLabel')}
    >
      {ROLES.map((r, idx) => {
        const Icon = ROLE_ICONS[r.id];
        const selected = value === r.id;
        return (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={selected ? 'av-role-btn is-selected' : 'av-role-btn'}
            onClick={() => onChange(r.id)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            data-role-option={r.id}
          >
            <span className="av-role-head">
              <Icon size={18} aria-hidden="true" className="av-role-icon" />
              <kbd className="av-role-kbd font-mono tabular-nums" aria-hidden="true">
                {r.shortcut}
              </kbd>
            </span>
            <span className="av-role-copy">
              <span className="av-role-title">{tKey(dict, r.titleKey)}</span>
              <span className="av-role-sub">{tKey(dict, r.subtitleKey)}</span>
            </span>
            {selected && (
              <span className="av-role-tick" aria-hidden="true">
                <Check size={12} strokeWidth={2.5} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
