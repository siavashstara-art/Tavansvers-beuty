import { useCallback, useEffect, useState } from 'react';
import { defaultLocaleRegistry, type LocaleBundle } from '../core/i18n/index.ts';

const STORAGE_KEY = 'tavanaverse.locale';

export function useLocale() {
  const [localeCode, setLocaleCode] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && defaultLocaleRegistry.get(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors in restricted sandboxes
    }
    return 'fa';
  });

  const bundle: LocaleBundle = defaultLocaleRegistry.getOrDefault(localeCode);

  useEffect(() => {
    document.documentElement.lang = bundle.code;
    document.documentElement.dir = bundle.direction;
    try {
      localStorage.setItem(STORAGE_KEY, bundle.code);
    } catch {
      // Ignore storage access errors
    }
  }, [bundle.code, bundle.direction]);

  const setLocale = useCallback((code: string) => {
    if (defaultLocaleRegistry.get(code)) {
      setLocaleCode(code);
    }
  }, []);

  const togglePrimaryLocale = useCallback(() => {
    setLocaleCode((prev) => (prev === 'fa' ? 'en' : 'fa'));
  }, []);

  return {
    localeCode: bundle.code,
    direction: bundle.direction,
    t: bundle.dictionary,
    availableLocales: defaultLocaleRegistry.list(),
    setLocale,
    togglePrimaryLocale,
  };
}
