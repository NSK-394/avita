import enDict from './en.json';

export type LocaleCode = 'en' | 'hi';

export type TranslationDict = typeof enDict;

export interface LocaleMeta {
  code: LocaleCode;
  bcp47: string;
  nativeName: string;
  fontHref?: string;
}

export const LOCALES: Record<LocaleCode, LocaleMeta> = {
  en: {
    code: 'en',
    bcp47: 'en-IN',
    nativeName: 'English',
  },
  hi: {
    code: 'hi',
    bcp47: 'hi-IN',
    nativeName: 'हिन्दी',
    fontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap',
  },
};

export const LOCALE_LIST: readonly LocaleMeta[] = [LOCALES.en, LOCALES.hi];

const dictCache: Partial<Record<LocaleCode, TranslationDict>> = {
  en: enDict,
};

const loadedFonts = new Set<string>();

function ensureLocaleFont(locale: LocaleCode): void {
  if (typeof document === 'undefined') return;
  const href = LOCALES[locale].fontHref;
  if (!href || loadedFonts.has(href)) return;
  if (document.querySelector(`link[data-avita-font="${locale}"]`)) {
    loadedFonts.add(href);
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute('data-avita-font', locale);
  document.head.appendChild(link);
  loadedFonts.add(href);
}

export async function loadLocale(locale: LocaleCode): Promise<TranslationDict> {
  ensureLocaleFont(locale);
  const cached = dictCache[locale];
  if (cached) return cached;

  let loaded: TranslationDict;
  if (locale === 'hi') {
    loaded = (await import('./hi.json')).default;
  } else {
    loaded = enDict;
  }
  dictCache[locale] = loaded;
  return loaded;
}

export function getSyncDefaultLocale(): TranslationDict {
  return enDict;
}

export function tKey(dict: TranslationDict, path: string, vars?: Record<string, string | number>): string {
  const parts = path.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  let text = typeof current === 'string' ? current : path;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}
