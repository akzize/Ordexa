import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginView } from '@/components/auth/LoginView';
import { RegisterView } from '@/components/auth/RegisterView';
import { ConnectedAccounts } from '@/components/auth/SocialAuth';
import { useAuth } from '@/context/AuthContext';
import { readSocialResult } from '@/lib/social-auth';
import { AppProviders, mockApi, ok, TWO_WORKSPACES } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const SIGNED_OUT = { 'GET /api/user': { status: 401 } };
const BOTH = { 'GET /api/auth': ok(['github', 'google']) };
/** jsdom can't leave the page, but it can follow a link within it. */
const GITHUB = ok({ url: '#github' });

const samWith = (connections: string[]) =>
  ok({ id: 1, name: 'Sam Reed', email: 'sam@example.com', avatar_url: null, connections });

function SignedIn({ children }: { children: React.ReactNode }) {
  return useAuth().user ? <>{children}</> : null;
}

function open(path: string, page: React.ReactNode) {
  window.history.replaceState(null, '', path);
  return render(<AppProviders>{page}</AppProviders>);
}

beforeEach(() => window.localStorage.clear());

describe('signing in with a service', () => {
  it('leaves for the service, and remembers the page to return to', async () => {
    const { sent } = mockApi({ ...SIGNED_OUT, ...BOTH, 'POST /api/auth/github': GITHUB });
    open('/login?next=%2Ftasks', <LoginView passwordChanged={false} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Continue with GitHub' }));

    await waitFor(() => expect(window.location.hash).toBe('#github'));
    expect(JSON.parse(sent('POST /api/auth/github')[0].body as string)).toEqual({ next: '/tasks' });
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();

    // The browser's back button.
    fireEvent(window, new Event('pageshow'));
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  });

  it('takes the invitation along when registering', async () => {
    const { sent } = mockApi({ ...SIGNED_OUT, ...BOTH, 'POST /api/auth/github': GITHUB });
    open('/register?invitation=abc', <RegisterView invitation="abc" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Continue with GitHub' }));

    await waitFor(() => expect(sent('POST /api/auth/github')).toHaveLength(1));
    expect(JSON.parse(sent('POST /api/auth/github')[0].body as string)).toMatchObject({ invitation: 'abc' });
  });

  it('shows what is wrong and lets you try again', async () => {
    mockApi({ ...SIGNED_OUT, ...BOTH, 'POST /api/auth/github': { status: 500 } });
    open('/login', <LoginView passwordChanged={false} />);

    const button = await screen.findByRole('button', { name: 'Continue with GitHub' });
    fireEvent.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on the server.');
    expect(button).toBeEnabled();
  });

  it.each([
    ['only the services that are set up and known', ok(['google', 'facebook']), ['Continue with Google']],
    ['no buttons when none is set up', ok([]), []],
    ['no buttons when the server does not know about them', { status: 404 }, []],
  ])('offers %s', async (_, answer, names) => {
    const { sent } = mockApi({ ...SIGNED_OUT, 'GET /api/auth': answer });
    open('/login', <LoginView passwordChanged={false} />);

    await waitFor(() => expect(sent('GET /api/auth')).toHaveLength(1));
    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: /Continue with/ }).map((button) => button.textContent)).toEqual(
        names
      )
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('asks again when loading the buttons fails', async () => {
    mockApi({ ...SIGNED_OUT, 'GET /api/auth': [{ status: 500 }, 'offline', ok(['github'])] });
    open('/login', <LoginView passwordChanged={false} />);

    expect(await screen.findByRole('button', { name: 'Continue with GitHub' }, { timeout: 6000 })).toBeInTheDocument();
  }, 10_000);

  it('explains why it was refused', () => {
    mockApi({ ...SIGNED_OUT, ...BOTH });
    const socialResult = readSocialResult({ provider: 'google', result: 'not-connected' });
    open('/login', <LoginView passwordChanged={false} socialResult={socialResult} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      "This Google account isn't connected to an Ordexa account."
    );
  });

  it.each([{}, { provider: 'github' }, { provider: 'toString', result: 'failed' }, { provider: 'github', result: 'toString' }])(
    'ignores %j in the address',
    (params) => expect(readSocialResult(params)).toBeNull()
  );
});

describe('connected accounts', () => {
  const openSettings = (path = '/') =>
    open(
      path,
      <SignedIn>
        <ConnectedAccounts />
      </SignedIn>
    );

  it('connects a service', async () => {
    const { sent } = mockApi({ ...TWO_WORKSPACES, ...BOTH, 'POST /api/auth/github': GITHUB });
    openSettings();

    fireEvent.click(await screen.findByRole('button', { name: 'Connect GitHub' }));

    await waitFor(() => expect(sent('POST /api/auth/github')).toHaveLength(1));
  });

  it('says once how connecting went', async () => {
    mockApi({ ...TWO_WORKSPACES, ...BOTH, 'GET /api/user': samWith(['github']) });
    openSettings('/?provider=github&result=connected');

    expect(await screen.findByText('GitHub is connected. You can sign in with it from now on.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Disconnect GitHub' })).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  it('asks before disconnecting, and shows why the server refuses', async () => {
    mockApi({
      ...TWO_WORKSPACES,
      ...BOTH,
      'GET /api/user': [samWith(['github']), samWith([])],
      'DELETE /api/auth/github': [
        { status: 409, body: { message: 'This is your only way to sign in.' } },
        { status: 204 },
      ],
    });
    openSettings();

    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect GitHub' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Disconnect GitHub?' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Disconnect' }));
    expect(await dialog.findByText('This is your only way to sign in.')).toBeInTheDocument();

    fireEvent.click(dialog.getByRole('button', { name: 'Disconnect' }));
    expect(await screen.findByRole('button', { name: 'Connect GitHub' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
