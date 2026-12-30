import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceSettingsDialog } from '@/components/WorkspaceDialogs';
import { apiProject, AppProviders, mockApi, ok, TWO_WORKSPACES } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const LIST = 'GET /api/workspaces/1/github';
const LINK = 'PUT /api/workspaces/1/projects/10/repository';

/**
 * The account "acme", with the repository web linked to a project, api to
 * another project, and docs to none.
 */
const acme = (webProject: number | null, canConnect = false) => ({
  status: 200,
  body: {
    data: [
      {
        id: 5,
        account: 'acme',
        url: 'https://github.com/organizations/acme/settings/installations/77',
        suspended: false,
        repositories: [
          { id: 50, full_name: 'acme/web', project_id: webProject },
          { id: 51, full_name: 'acme/api', project_id: 11 },
          { id: 52, full_name: 'acme/docs', project_id: null },
        ],
      },
    ],
    meta: { can_connect: canConnect },
  },
});

const BASE = {
  ...TWO_WORKSPACES,
  'GET /api/workspaces/1/projects': ok([apiProject(10, 1, 'Website', 'WEB'), apiProject(11, 1, 'App', 'APP')]),
};

/** No account connected yet, on a server where owners can connect one. */
const CONNECTABLE = { status: 200, body: { data: [], meta: { can_connect: true } } };

const open = (path = '/') => {
  window.history.replaceState(null, '', path);
  return render(
    <AppProviders>
      <WorkspaceSettingsDialog open onClose={() => {}} />
    </AppProviders>
  );
};

async function choose(label: string, option: string) {
  fireEvent.keyDown(await screen.findByLabelText(label), { key: 'Enter' });
  fireEvent.keyDown(await screen.findByRole('option', { name: option }), { key: 'Enter' });
}

beforeEach(() => window.localStorage.clear());

describe('GitHub repositories', () => {
  it('links a project to a repository that no other project uses', async () => {
    const { sent } = mockApi({ ...BASE, [LIST]: [acme(null), acme(10)], [LINK]: { status: 204 } });
    open();

    const select = await screen.findByLabelText('Repository of Website');
    expect(select).toHaveTextContent('No repository');
    expect(screen.getByLabelText('Repository of App')).toHaveTextContent('acme/api');

    fireEvent.keyDown(select, { key: 'Enter' });
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      'No repository',
      'acme/web',
      'acme/docs',
    ]);
    fireEvent.keyDown(screen.getByRole('option', { name: 'acme/web' }), { key: 'Enter' });

    await waitFor(() => expect(screen.getByLabelText('Repository of Website')).toHaveTextContent('acme/web'));
    expect(JSON.parse(sent(LINK)[0].body as string)).toEqual({ repository_id: 50 });
  });

  it('unlinks a project', async () => {
    const { sent } = mockApi({ ...BASE, [LIST]: [acme(10), acme(null)], [LINK]: { status: 204 } });
    open();

    await choose('Repository of Website', 'No repository');

    await waitFor(() => expect(screen.getByLabelText('Repository of Website')).toHaveTextContent('No repository'));
    expect(JSON.parse(sent(LINK)[0].body as string)).toEqual({ repository_id: null });
  });

  it('shows the real situation again when the server refuses', async () => {
    const { sent } = mockApi({ ...BASE, [LIST]: acme(null), [LINK]: { status: 409, body: { message: 'Taken.' } } });
    open();

    await choose('Repository of Website', 'acme/docs');

    await waitFor(() => expect(sent(LIST)).toHaveLength(2));
    await waitFor(() => expect(screen.getByLabelText('Repository of Website')).toBeEnabled());
    expect(screen.getByLabelText('Repository of Website')).toHaveTextContent('No repository');
  });

  it.each([
    ['no account is connected', ok([])],
    ['the server does not offer it yet', { status: 404 }],
  ])('is hidden when %s', async (_, answer) => {
    const { sent } = mockApi({ ...BASE, [LIST]: answer });
    open();

    await waitFor(() => expect(sent(LIST)).toHaveLength(1));
    await screen.findByText('Unused invitations', {}, { timeout: 50 }).catch(() => {});
    expect(screen.queryByText('GitHub repositories')).not.toBeInTheDocument();
  });

  it('offers to try again when loading fails', async () => {
    mockApi({ ...BASE, [LIST]: [{ status: 500 }, acme(10)] });
    open();

    await screen.findByText("Couldn't load the GitHub repositories.");
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('Repository of Website')).toHaveTextContent('acme/web');
  });
});

describe('connecting GitHub', () => {
  it('leaves for GitHub from the settings', async () => {
    // jsdom can't leave the page, but it can follow a link within it.
    const { sent } = mockApi({ ...BASE, [LIST]: CONNECTABLE, 'POST /api/github/workspaces/1': ok({ url: '#github' }) });
    open();

    fireEvent.click(await screen.findByRole('button', { name: 'Connect GitHub' }));

    await waitFor(() => expect(window.location.hash).toBe('#github'));
    expect(sent('POST /api/github/workspaces/1')).toHaveLength(1);
  });

  it('says once how connecting went', async () => {
    mockApi({ ...BASE, [LIST]: CONNECTABLE });
    open('/?github=connected-to-another-workspace');

    expect(
      await screen.findByText('This GitHub account is already connected to another workspace.')
    ).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  describe('choosing an account', () => {
    const ACCOUNTS = 'GET /api/github/workspaces/1/accounts';
    const accounts = {
      status: 200,
      body: {
        data: [
          { id: 78, account: 'acme', connected: 'elsewhere', workspace: 'Agency', can_connect: true },
          { id: 79, account: 'other', connected: 'elsewhere', workspace: null, can_connect: false },
          { id: 77, account: 'sam', connected: 'free', workspace: null, can_connect: true },
        ],
        meta: { install_url: 'https://github.com/apps/ordexa-app/installations/new?state=abc' },
      },
    };

    it('connects only the chosen account', async () => {
      const { sent } = mockApi({
        ...BASE,
        [LIST]: [CONNECTABLE, acme(null, true)],
        [ACCOUNTS]: accounts,
        'PUT /api/github/workspaces/1/accounts/77': { status: 204 },
      });
      open('/?github=choose');

      const dialog = await screen.findByRole('dialog', { name: 'Which GitHub account?' });
      expect(await within(dialog).findByRole('button', { name: 'Move acme here' })).toBeInTheDocument();
      expect(within(dialog).getByText('Connected to Agency')).toBeInTheDocument();
      expect(within(dialog).queryByRole('button', { name: /other/ })).not.toBeInTheDocument();
      expect(within(dialog).getByRole('link', { name: 'Add an account that is not listed' })).toHaveAttribute(
        'href',
        'https://github.com/apps/ordexa-app/installations/new?state=abc'
      );
      fireEvent.click(within(dialog).getByRole('button', { name: 'Connect sam' }));

      expect(await screen.findByText('GitHub is connected. Link each project to its repository below.')).toBeInTheDocument();
      expect(await screen.findByLabelText('Repository of Website')).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: 'Which GitHub account?' })).not.toBeInTheDocument();
      expect(sent('PUT /api/github/workspaces/1/accounts/77')).toHaveLength(1);
    });

    it('stays open and says why when the server refuses', async () => {
      mockApi({
        ...BASE,
        [LIST]: CONNECTABLE,
        [ACCOUNTS]: accounts,
        'PUT /api/github/workspaces/1/accounts/78': { status: 409, body: { message: 'Taken.' } },
      });
      open('/?github=choose');

      fireEvent.click(await screen.findByRole('button', { name: 'Move acme here' }));

      expect(await screen.findByText('Taken.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Move acme here' })).toBeEnabled();
    });

    it('asks to start again when the server no longer knows the accounts', async () => {
      mockApi({ ...BASE, [LIST]: CONNECTABLE, [ACCOUNTS]: { status: 404 } });
      open('/?github=choose');

      expect(await screen.findByText('Something went wrong with GitHub. Try again.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Connect GitHub' })).toBeInTheDocument();
    });
  });

  it('offers another account once one is connected', async () => {
    mockApi({ ...BASE, [LIST]: acme(10, true) });
    open();

    expect(await screen.findByRole('button', { name: 'Connect another GitHub account' })).toBeInTheDocument();
  });

  it('asks before disconnecting an account', async () => {
    const { sent } = mockApi({ ...BASE, [LIST]: [acme(10), CONNECTABLE], 'DELETE /api/workspaces/1/github/5': { status: 204 } });
    open();

    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect acme' }));
    const dialog = await screen.findByRole('dialog', { name: 'Disconnect acme?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Disconnect' }));

    expect(await screen.findByRole('button', { name: 'Connect GitHub' })).toBeInTheDocument();
    expect(sent('DELETE /api/workspaces/1/github/5')).toHaveLength(1);
    expect(screen.queryByLabelText('Repository of Website')).not.toBeInTheDocument();
  });
});
