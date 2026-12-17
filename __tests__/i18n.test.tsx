import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthGate } from '@/components/AuthGate';
import { LoginView } from '@/components/auth/LoginView';
import { getT, setLocale, type Locale } from '@/lib/i18n';
import { dueLabel } from '@/lib/tasks';
import { fr } from '@/locales/fr';
import { AppProviders, mockApi } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/login',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const STORAGE_KEY = 'ordexa-locale';

const inLocale = (locale: Locale) => {
  setLocale(locale);
  return getT();
};

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  act(() => setLocale('en'));
});

describe('the first language', () => {
  /** What a new visit starts in. The module remembers its answer, so each visit loads it again. */
  async function visit(browserLanguages: string[]) {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(browserLanguages);
    vi.resetModules();
    const i18n = await import('@/lib/i18n');
    return i18n.getLocale();
  }

  it.each([
    [['fr'], 'fr'],
    [['fr-CA', 'en'], 'fr'],
    [['en-GB', 'fr'], 'en'],
    [['de', 'fr', 'en'], 'fr'],
    [['de'], 'en'],
    [[], 'en'],
  ])('for a browser in %j is %s', async (languages, expected) => {
    expect(await visit(languages)).toBe(expected);
  });

  it('is the one chosen before, whatever the browser uses', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'en');
    expect(await visit(['fr'])).toBe('en');
  });

  it('ignores a saved language that we do not have', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'toString');
    expect(await visit(['fr'])).toBe('fr');
  });

  it('is still found when the browser blocks storage', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    expect(await visit(['fr'])).toBe('fr');
  });
});

describe('changing the language', () => {
  it('translates the open page, remembers the choice and tells the API', async () => {
    const { sent } = mockApi({
      'GET /api/user': { status: 401 },
      'POST /api/login': { status: 422, body: { message: 'Non', errors: { email: ['Non'] } } },
    });
    render(
      <AppProviders>
        <AuthGate>
          <LoginView passwordChanged={false} />
        </AuthGate>
      </AppProviders>
    );
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');

    fireEvent.keyDown(screen.getByLabelText('Language'), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('option', { name: 'Français' }));

    const submit = await screen.findByRole('button', { name: 'Se connecter' });
    expect(screen.queryByText('Sign in')).not.toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('fr');

    fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'sam@example.com' } });
    fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'wrong' } });
    fireEvent.click(submit);
    await waitFor(() => expect(sent('POST /api/login')).toHaveLength(1));
    expect(sent('POST /api/login')[0].headers).toMatchObject({ 'Accept-Language': 'fr' });
  });
});

describe('texts', () => {
  it('use the plural of each language, which differs for zero', () => {
    const projects = (locale: Locale) =>
      [0, 1, 2].map((count) => inLocale(locale).count(count, '{count} project', '{count} projects'));

    expect(projects('en')).toEqual(['0 projects', '1 project', '2 projects']);
    expect(projects('fr')).toEqual(['0 projet', '1 projet', '2 projets']);
  });

  it('keep what people typed exactly as it is', () => {
    expect(inLocale('fr')('Created project {name}', { name: '$& {name}' })).toBe('Projet $& {name} créé');
  });

  it('can hold an element', () => {
    render(<p>{inLocale('fr').rich('For {email}', { email: <strong>sam@example.com</strong> })}</p>);

    expect(screen.getByText('sam@example.com').tagName).toBe('STRONG');
    expect(screen.getByText(/^Pour/)).toHaveTextContent('Pour sam@example.com');
  });

  it('write due dates the way each language does', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 17) });

    setLocale('en');
    expect(['2026-12-17', '2026-12-25', '2027-01-04'].map(dueLabel)).toEqual(['Today', 'Dec 25', 'Jan 4, 2027']);
    setLocale('fr');
    expect(['2026-12-17', '2026-12-25', '2027-01-04'].map(dueLabel)).toEqual([
      'Aujourd’hui',
      '25 déc.',
      '4 janv. 2027',
    ]);
  });

  it('write the first of the month as 1er in French only', () => {
    const write = (locale: Locale, day: number) =>
      inLocale(locale).date(new Date(2026, 11, day), { month: 'long', day: 'numeric', year: 'numeric' });

    expect([1, 11, 21].map((day) => write('fr', day))).toEqual([
      '1er décembre 2026',
      '11 décembre 2026',
      '21 décembre 2026',
    ]);
    expect(write('en', 1)).toBe('December 1, 2026');
  });
});

describe('the French texts', () => {
  const texts = Object.entries(fr);

  it('have the same names in braces as the English', () => {
    const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

    expect(texts.filter(([english, french]) => names(english).join() !== names(french).join())).toEqual([]);
  });

  it('use ’ and spaces that do not break the line before punctuation', () => {
    expect(texts.filter(([, french]) => /'| [:;!?»]|« /.test(french))).toEqual([]);
  });
});
