import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceSettingsDialog } from '@/components/WorkspaceDialogs';
import { apiProject, AppProviders, mockApi, ok, TWO_WORKSPACES } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const LIST = 'GET /api/workspaces/1/github';
const LINK = 'PUT /api/workspaces/1/projects/10/repository';

/** The account "acme", with the repository web linked to a project, api to another project, and docs to none. */
const acme = (webProject: number | null) =>
  ok([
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
  ]);

const BASE = {
  ...TWO_WORKSPACES,
  'GET /api/workspaces/1/projects': ok([apiProject(10, 1, 'Website', 'WEB'), apiProject(11, 1, 'App', 'APP')]),
};

const open = () =>
  render(
    <AppProviders>
      <WorkspaceSettingsDialog open onClose={() => {}} />
    </AppProviders>
  );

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
