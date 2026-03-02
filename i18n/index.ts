import * as Localization from 'expo-localization';

import { en } from './en';
import { tr } from './tr';

type TranslationValue = string | { [key: string]: TranslationValue };

const translations = { en, tr } as const;

type Locale = keyof typeof translations;
type TranslationKey = string;

const detectLocale = (): Locale => {
  const locale = Localization.getLocales()[0]?.languageCode ?? 'en';
  return locale.startsWith('tr') ? 'tr' : 'en';
};

let activeLocale: Locale = detectLocale();

export const setLocale = (nextLocale: Locale) => {
  activeLocale = nextLocale;
};

export const getLocale = () => activeLocale;

const getNestedValue = (source: TranslationValue, path: string[]): TranslationValue | undefined => {
  let current: TranslationValue | undefined = source;
  for (const segment of path) {
    if (!current || typeof current === 'string') {
      return undefined;
    }
    current = current[segment];
  }
  return current;
};

export const t = (key: TranslationKey, params?: Record<string, string | number>): string => {
  const value = getNestedValue(translations[activeLocale], key.split('.'));
  const fallback = getNestedValue(translations.en, key.split('.'));
  const text = typeof value === 'string' ? value : typeof fallback === 'string' ? fallback : key;

  if (!params) {
    return text;
  }
  return Object.entries(params).reduce(
    (result, [paramKey, paramValue]) =>
      result.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(paramValue)),
    text
  );
};
