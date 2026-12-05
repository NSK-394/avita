import type { SethuMode } from '../../api';
import { LOCALE_LIST, tKey, type LocaleCode, type TranslationDict } from '../../i18n';

export interface SimulatedEnvironmentBannerProps {
  locale: LocaleCode;
  onLocaleChange: (locale: LocaleCode) => void;
  dict: TranslationDict;
  sethuMode: SethuMode | null;
}

export function SimulatedEnvironmentBanner({
  locale,
  onLocaleChange,
  dict,
  sethuMode,
}: SimulatedEnvironmentBannerProps) {
  const isLive = sethuMode === 'live';

  return (
    <div className="av-sim-bar">
      <div className="av-sim-label">
        <span
          className={isLive ? 'av-dot av-dot-ok' : 'av-dot av-dot-amber'}
          aria-hidden="true"
        />
        <span>{tKey(dict, isLive ? 'banner.live' : 'banner.simulated')}</span>
      </div>

      <div
        className="av-lang-switch"
        role="group"
        aria-label={tKey(dict, 'language.label')}
      >
        {LOCALE_LIST.map((item) => {
          const active = locale === item.code;
          return (
            <button
              key={item.code}
              type="button"
              lang={item.bcp47}
              aria-pressed={active}
              className={active ? 'av-lang-btn is-active' : 'av-lang-btn'}
              onClick={() => onLocaleChange(item.code)}
            >
              {item.nativeName}
            </button>
          );
        })}
      </div>
    </div>
  );
}
