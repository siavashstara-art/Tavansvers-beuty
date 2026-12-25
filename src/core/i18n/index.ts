import { enDictionary, type TranslationDictionary } from './locales/en.ts';
import { faDictionary } from './locales/fa.ts';

export type TextDirection = 'ltr' | 'rtl';

export interface LocaleBundle {
  code: string;
  nativeName: string;
  direction: TextDirection;
  dictionary: TranslationDictionary;
}

export class LocaleRegistry {
  private readonly locales = new Map<string, LocaleBundle>();

  register(bundle: LocaleBundle): void {
    this.locales.set(bundle.code, bundle);
  }

  get(code: string): LocaleBundle | undefined {
    return this.locales.get(code);
  }

  getOrDefault(code: string, fallback = 'en'): LocaleBundle {
    return this.locales.get(code) ?? this.locales.get(fallback) ?? {
      code: 'en',
      nativeName: 'English',
      direction: 'ltr',
      dictionary: enDictionary,
    };
  }

  list(): readonly LocaleBundle[] {
    return Array.from(this.locales.values());
  }
}

export const defaultLocaleRegistry = new LocaleRegistry();

defaultLocaleRegistry.register({
  code: 'en',
  nativeName: 'English',
  direction: 'ltr',
  dictionary: enDictionary,
});

defaultLocaleRegistry.register({
  code: 'fa',
  nativeName: 'فارسی',
  direction: 'rtl',
  dictionary: faDictionary,
});

export type { TranslationDictionary };
