import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react';
import { fr } from '@/locales/fr';

export const LOCALE_NAMES = { en: 'English', fr: 'Français' };
export type Locale = keyof typeof LOCALE_NAMES;

/** A text of the app. The English text is the key, and `locales/fr.ts` holds the French for it. */
export type Message = keyof typeof fr;

const TRANSLATIONS: Record<Locale, Partial<Record<string, string>>> = { en: {}, fr };
const DATE_LOCALES: Record<Locale, string> = { en: 'en-US', fr: 'fr-FR' };

export interface Translate {
  /** `t('Delete {key}?', { key: 'WEB-1' })` */
  (message: Message, values?: Record<string, string | number>): string;
  /** Picks the singular or the plural, and fills in `{count}`. */
  count: (count: number, one: Message, other: Message) => string;
  /** For a text with an element inside, such as a name in bold. */
  rich: (message: Message, values: Record<string, ReactNode>) => ReactNode;
  date: (date: Date, options: Intl.DateTimeFormatOptions) => string;
}

function createTranslate(locale: Locale): Translate {
  const plurals = new Intl.PluralRules(locale);
  const find = (message: Message) => TRANSLATIONS[locale][message] ?? message;
  const translate = (message: Message, values: Record<string, string | number> = {}) =>
    find(message).replace(/\{(\w+)\}/g, (placeholder, name) => String(values[name] ?? placeholder));

  return Object.assign(translate, {
    count: (count: number, one: Message, other: Message) =>
      translate(plurals.select(count) === 'one' ? one : other, { count }),
    rich: (message: Message, values: Record<string, ReactNode>) =>
      createElement(
        Fragment,
        null,
        // The names are at the odd positions, because the pattern captures them.
        ...find(message).split(/\{(\w+)\}/).map((part, index) => (index % 2 === 1 ? values[part] : part))
      ),
    date: (date: Date, options: Intl.DateTimeFormatOptions) => {
      const text = new Intl.DateTimeFormat(DATE_LOCALES[locale], options).format(date);
      // French says "1er décembre", but Intl writes "1 décembre".
      return locale === 'fr' ? text.replace(/(?<!\S)1(?=\s\p{L})/u, '1er') : text;
    },
  });
}

const TRANSLATORS: Record<Locale, Translate> = { en: createTranslate('en'), fr: createTranslate('fr') };

const STORAGE_KEY = 'ordexa-locale';
const listeners = new Set<() => void>();
let current: Locale | null = null;

function isLocale(value: string | null): value is Locale {
  return value !== null && Object.hasOwn(LOCALE_NAMES, value);
}

/** What the person chose before, or else the first language of their browser that we have, or else English. */
function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return navigator.languages.map((language) => language.toLowerCase().split('-')[0]).find(isLocale) ?? 'en';
}

export function getLocale(): Locale {
  // The server doesn't know who is asking. It only renders the loading spinner anyway.
  if (typeof window === 'undefined') return 'en';
  return (current ??= detectLocale());
}

export function setLocale(locale: Locale) {
  current = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Ignore storage write errors
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, () => 'en' as const);
}

/** Translates, and renders the component again when the language changes. */
export function useT(): Translate {
  return TRANSLATORS[useLocale()];
}

/** For code outside components. A component that shows the result must also call `useT`. */
export function getT(): Translate {
  return TRANSLATORS[getLocale()];
}
