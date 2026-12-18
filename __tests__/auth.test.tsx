import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthGate } from '@/components/AuthGate';
import { InviteView } from '@/components/auth/InviteView';
import { LoginView } from '@/components/auth/LoginView';
import { PrivacyView } from '@/components/auth/PrivacyView';
import { RegisterView } from '@/components/auth/RegisterView';
import { ResetPasswordView } from '@/components/auth/ResetPasswordView';
import { api } from '@/lib/api';
import { safeNextPath } from '@/lib/auth-routes';
import { AppProviders, mockApi, ok, SAM, TWO_WORKSPACES } from './helpers';

const navigation = vi.hoisted(() => ({ pathname: '/', router: { push: vi.fn(), replace: vi.fn() } }));

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => navigation.router,
}));
vi.mock('@/components/AppShell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div data-testid="app-shell">{children}</div>,
}));

function open(path: string, page: React.ReactNode) {
  window.history.replaceState(null, '', path);
  navigation.pathname = window.location.pathname;
  return render(
    <AppProviders>
      <AuthGate>{page}</AuthGate>
    </AppProviders>
  );
}

function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

beforeEach(() => {
  window.localStorage.clear();
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  navigation.router.push.mockReset();
  navigation.router.replace.mockReset();
});

describe('api', () => {
  it('sends cookies and the CSRF token', async () => {
    const { sent } = mockApi({ 'POST /api/login': { status: 200, body: {} } });
    await api('POST', '/api/login', { email: 'sam@example.com' });

    const [request] = sent('POST /api/login');
    expect(request.credentials).toBe('include');
    expect(request.headers).toMatchObject({ 'X-XSRF-TOKEN': 'fresh=' });
  });

  it('gets a new CSRF token and retries once when the old one expired', async () => {
    document.cookie = 'XSRF-TOKEN=old';
    const { sent } = mockApi({ 'POST /api/logout': [{ status: 419 }, { status: 204 }] });
    await api('POST', '/api/logout');

    expect(sent('POST /api/logout').map((r) => (r.headers as Record<string, string>)['X-XSRF-TOKEN'])).toEqual([
      'old',
      'fresh=',
    ]);
  });
});

describe('safeNextPath', () => {
  it.each(['/tasks', '/tasks?filter=bugs', '/invite/abc'])('keeps %s', (next) => {
    expect(safeNextPath(next)).toBe(next);
  });

  it.each([
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/.//evil.example',
    'javascript:alert(1)',
    '/login',
  ])('replaces %j with the dashboard', (next) => {
    expect(safeNextPath(next)).toBe('/');
  });
});

describe('AuthGate', () => {
  it('sends a signed-out person to sign in and remembers the page', async () => {
    mockApi({ 'GET /api/user': { status: 401 } });
    open('/tasks?filter=bugs', 'Private');

    await waitFor(() =>
      expect(navigation.router.replace).toHaveBeenCalledWith('/login?next=%2Ftasks%3Ffilter%3Dbugs', undefined)
    );
    expect(screen.queryByText('Private')).not.toBeInTheDocument();
  });

  it('shows the app to a signed-in person', async () => {
    mockApi(TWO_WORKSPACES);
    open('/tasks', 'Private');

    expect(await screen.findByTestId('app-shell')).toHaveTextContent('Private');
  });

  it('offers to try again when the server does not answer', async () => {
    mockApi({ ...TWO_WORKSPACES, 'GET /api/user': ['offline', SAM] });
    open('/tasks', 'Private');

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByTestId('app-shell')).toHaveTextContent('Private');
    expect(navigation.router.replace).not.toHaveBeenCalled();
  });

  it('offers to try again when the workspaces cannot be loaded', async () => {
    mockApi({
      ...TWO_WORKSPACES,
      'GET /api/workspaces': [{ status: 500 }, TWO_WORKSPACES['GET /api/workspaces']],
    });
    open('/tasks', 'Private');

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByTestId('app-shell')).toHaveTextContent('Private');
  });

  it('sends someone without a workspace to the page where they create one', async () => {
    mockApi({ 'GET /api/user': SAM, 'GET /api/workspaces': ok([]) });
    open('/tasks', 'Private');

    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith('/workspaces', undefined));
    expect(screen.queryByText('Private')).not.toBeInTheDocument();
  });

  it.each([
    ['signed out', { status: 401 }],
    ['when the server does not answer', 'offline'],
    ['signed in', SAM],
  ] as const)('shows the privacy page at once, %s', async (_, answer) => {
    mockApi({ ...TWO_WORKSPACES, 'GET /api/user': answer });
    open('/privacy', <PrivacyView />);

    expect(screen.getByRole('heading', { name: 'Privacy' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument());
    expect(screen.queryByTestId('app-shell')).not.toBeInTheDocument();
    expect(navigation.router.replace).not.toHaveBeenCalled();
  });
});

describe('signing in', () => {
  it('signs in and returns to the page you came from', async () => {
    const { sent } = mockApi({
      ...TWO_WORKSPACES,
      'GET /api/user': [{ status: 401 }, SAM],
      'POST /api/login': { status: 200, body: { two_factor: false } },
    });
    open('/login?next=%2Ftasks', <LoginView passwordChanged={false} />);

    await screen.findByRole('heading', { name: 'Sign in' });
    fill({ Email: 'sam@example.com', Password: 'correct-horse' });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith('/tasks', undefined));
    expect(JSON.parse(sent('POST /api/login')[0].body as string)).toEqual({
      email: 'sam@example.com',
      password: 'correct-horse',
      remember: false,
    });
  });

  it('shows what is wrong and lets you try again', async () => {
    mockApi({
      'GET /api/user': { status: 401 },
      'POST /api/login': [
        { status: 422, body: { message: 'x', errors: { email: ['These credentials do not match our records.'] } } },
        { status: 429, body: { message: 'Too Many Attempts.' } },
      ],
    });
    open('/login', <LoginView passwordChanged={false} />);

    await screen.findByRole('heading', { name: 'Sign in' });
    fill({ Email: 'sam@example.com', Password: 'wrong' });
    const button = screen.getByRole('button', { name: 'Sign in' });
    fireEvent.click(button);

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('These credentials do not match our records.')
    );
    await waitFor(() => expect(button).toBeEnabled());

    fireEvent.click(button);
    expect(await screen.findByText('Too many attempts. Wait a minute and try again.')).toBeInTheDocument();
  });
});

describe('registering', () => {
  it('sends the invitation and shows a problem with it, although it is not a field', async () => {
    const { sent } = mockApi({
      'GET /api/user': { status: 401 },
      'POST /api/register': {
        status: 422,
        body: { message: 'x', errors: { invitation: ['You need a valid invitation to create an account.'] } },
      },
    });
    open('/register?invitation=abc', <RegisterView invitation="abc" />);

    await screen.findByRole('heading', { name: 'Create your account' });
    fill({
      Name: 'Sam',
      Email: 'sam@example.com',
      Password: 'correct-horse',
      'Repeat password': 'correct-horse',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('You need a valid invitation to create an account.')).toBeInTheDocument();
    expect(JSON.parse(sent('POST /api/register')[0].body as string)).toMatchObject({ invitation: 'abc' });
  });
});

describe('resetting a password', () => {
  it('changes the password and goes to the sign-in page', async () => {
    const { sent } = mockApi({
      'GET /api/user': { status: 401 },
      'POST /api/reset-password': { status: 200, body: { message: 'ok' } },
    });
    open('/reset-password?token=t', <ResetPasswordView token="t" email="sam@example.com" />);

    await screen.findByRole('heading', { name: 'Choose a new password' });
    fill({ Password: 'new-password', 'Repeat password': 'new-password' });
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));

    await waitFor(() =>
      expect(navigation.router.replace).toHaveBeenCalledWith('/login?password-changed=1', undefined)
    );
    expect(JSON.parse(sent('POST /api/reset-password')[0].body as string)).toMatchObject({
      token: 't',
      email: 'sam@example.com',
    });
  });

  it('asks a signed-in person to sign out first', async () => {
    mockApi({ ...TWO_WORKSPACES, 'POST /api/logout': { status: 204 } });
    open('/reset-password?token=t', <ResetPasswordView token="t" email="sam@example.com" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out and continue' }));

    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument();
  });
});

describe('invitations', () => {
  const invitation = {
    status: 200,
    body: { data: { workspace_name: 'Agency', invited_by: 'Olive', role: 'member', expires_at: '2026-12-22' } },
  };

  it('lets a signed-out person register or sign in, keeping the invitation', async () => {
    mockApi({ 'GET /api/user': { status: 401 }, 'GET /api/invitations/abc': invitation });
    open('/invite/abc', <InviteView token="abc" />);

    expect(await screen.findByRole('heading', { name: 'Join Agency' })).toBeInTheDocument();
    expect(screen.getByText('Olive invited you to join as a member.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register?invitation=abc'
    );
    expect(screen.getByRole('link', { name: 'I already have an account' })).toHaveAttribute(
      'href',
      '/login?next=%2Finvite%2Fabc'
    );
  });

  it('lets a signed-in person join', async () => {
    const { sent } = mockApi({
      ...TWO_WORKSPACES,
      'GET /api/invitations/abc': invitation,
      'POST /api/invitations/abc/accept': ok({ workspace_id: 2 }),
    });
    open('/invite/abc', <InviteView token="abc" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Join workspace' }));

    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith('/', undefined));
    expect(sent('POST /api/invitations/abc/accept')).toHaveLength(1);
    expect(window.localStorage.getItem('ordexa-active-workspace')).toBe('2');
  });

  it('explains an invitation that no longer works', async () => {
    mockApi({
      'GET /api/user': { status: 401 },
      'GET /api/invitations/abc': {
        status: 404,
        body: { message: 'This invitation is no longer valid. Ask for a new one.' },
      },
    });
    open('/invite/abc', <InviteView token="abc" />);

    expect(await screen.findByText('This invitation is no longer valid. Ask for a new one.')).toBeInTheDocument();
  });
});
