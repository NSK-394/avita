import { useEffect, useState } from 'react';
import { api, type SethuMode } from '../../api';
import { tKey, type TranslationDict } from '../../i18n';

export interface SecurityFooterProps {
  dict: TranslationDict;
  sethuMode?: SethuMode | null;
}

export function SecurityFooter({ dict, sethuMode }: SecurityFooterProps) {
  const [status, setStatus] = useState<'checking' | 'simulated' | 'reachable' | 'unreachable'>(
    'checking'
  );

  useEffect(() => {
    let active = true;
    api
      .getHealth()
      .then((res) => {
        if (!active) return;
        setStatus(res.sethu_mode === 'live' ? 'reachable' : 'simulated');
      })
      .catch(() => {
        if (active) setStatus('unreachable');
      });
    return () => {
      active = false;
    };
  }, [sethuMode]);

  const dotClass =
    status === 'reachable'
      ? 'av-dot av-dot-ok'
      : status === 'unreachable'
        ? 'av-dot av-dot-err'
        : 'av-dot av-dot-amber';

  return (
    <footer className="av-foot">
      <span>{tKey(dict, 'footer.system')}</span>
      <span>{tKey(dict, 'footer.links')}</span>
      <span className="av-foot-status">
        <span>{tKey(dict, 'footer.powered')} ·</span>
        <span className={dotClass} aria-hidden="true" />
        <span>{tKey(dict, `footer.status.${status}`)}</span>
      </span>
    </footer>
  );
}
