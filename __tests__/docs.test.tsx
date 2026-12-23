import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectDocsView } from '@/components/ProjectDocsView';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { AppProviders, mockApi, ok, TWO_WORKSPACES, type Answer } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/docs',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const LIST = 'GET /api/workspaces/1/docs';
const DOC = 'GET /api/workspaces/1/docs/5';
const PATCH = 'PATCH /api/workspaces/1/docs/5';

const apiDoc = (id: number, changes: Record<string, unknown> = {}) => ({
  id,
  workspace_id: 1,
  kind: 'doc',
  title: `Doc ${id}`,
  badge: null,
  linked_info: null,
  version: 1,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
  ...changes,
});

const withBlocks = (id: number, changes: Record<string, unknown> = {}) =>
  apiDoc(id, { content: [{ id: 'blk-1', type: 'paragraph', content: 'Hello' }], ...changes });

const ONE_DOC = { ...TWO_WORKSPACES, [LIST]: ok([apiDoc(5, { title: 'Release plan' })]), [DOC]: ok(withBlocks(5, { title: 'Release plan' })) };

async function open(answers: Record<string, Answer | Answer[]>) {
  const { sent } = mockApi(answers);
  function Page() {
    return useWorkspaces().status === 'ready' ? <ProjectDocsView /> : null;
  }
  render(
    <AppProviders>
      <Page />
    </AppProviders>
  );
  return { bodies: (key: string) => sent(key).map((request) => JSON.parse(request.body as string)), sent };
}

/** Let time pass, including the requests that this starts. */
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function type(label: string, value: string) {
  fireEvent.change(await screen.findByRole('textbox', { name: label }), { target: { value } });
}

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('docs on the server', () => {
  it('lists the docs and journal entries, and loads the blocks of the open one before showing the editor', async () => {
    const { sent } = await open({
      ...ONE_DOC,
      [LIST]: ok([apiDoc(5, { title: 'Release plan' }), apiDoc(6, { kind: 'journal', title: 'Monday notes' })]),
    });

    const sidebar = await screen.findByRole('complementary', { name: 'Documentation and journal pages' });
    expect(await within(sidebar).findByRole('button', { name: 'Monday notes' })).toBeInTheDocument();
    expect(await screen.findByDisplayValue('Release plan')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('Hello')).toBeInTheDocument();
    expect(sent(DOC)).toHaveLength(1);
  });

  it('ignores the docs that were kept in this browser before', async () => {
    window.localStorage.setItem(
      'ordexa-app-state-v2',
      JSON.stringify({ docs: [{ id: 'doc-1', workspaceId: '1', title: 'Old browser doc', blocks: [] }] })
    );
    await open({ ...TWO_WORKSPACES, [LIST]: ok([]) });

    expect(await screen.findByText('No documentation pages yet')).toBeInTheDocument();
    expect(screen.queryByText('Old browser doc')).not.toBeInTheDocument();
  });

  it('offers to try again when the list could not load', async () => {
    await open({ ...ONE_DOC, [LIST]: [{ status: 500 }, ok([apiDoc(5, { title: 'Release plan' })])] });

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByDisplayValue('Release plan')).toBeInTheDocument();
  });

  it('saves after a pause in typing, from the version it was loaded at', async () => {
    const { bodies } = await open({
      ...ONE_DOC,
      [PATCH]: [ok(withBlocks(5, { title: 'Launch plan', version: 2 })), ok(withBlocks(5, { title: 'Launch plan v2', version: 3 }))],
    });
    await screen.findByDisplayValue('Hello');

    await type('Document title', 'Launch plan');
    expect(screen.getByText('Saving…')).toBeInTheDocument();
    await wait(800);
    await waitFor(() => expect(screen.getByText('Saved')).toBeInTheDocument());

    await type('Document title', 'Launch plan v2');
    await wait(800);

    await waitFor(() => expect(bodies(PATCH)).toHaveLength(2));
    expect(bodies(PATCH)).toEqual([
      { version: 1, title: 'Launch plan' },
      { version: 2, title: 'Launch plan v2' },
    ]);
  });

  it('warns instead of overwriting when someone else saved the page in between', async () => {
    const theirs = withBlocks(5, { title: 'Their title', version: 2, updated_by: 2 });
    const { bodies } = await open({
      ...ONE_DOC,
      [DOC]: [ok(withBlocks(5, { title: 'Release plan' })), ok(theirs)],
      [PATCH]: [
        { status: 409, body: { message: 'Someone else changed this page since you opened it.' } },
        ok(withBlocks(5, { title: 'My title', version: 3 })),
      ],
    });
    await screen.findByDisplayValue('Hello');

    await type('Document title', 'My title');
    await wait(800);

    const warning = await screen.findByRole('alert');
    expect(warning).toHaveTextContent('Olive Hart saved this page while you were editing it.');
    // What was typed stays on screen, and nothing more is sent until a choice is made.
    expect(screen.getByDisplayValue('My title')).toBeInTheDocument();
    await type('Document title', 'My title!');
    await wait(800);
    expect(bodies(PATCH)).toHaveLength(1);

    fireEvent.click(within(warning).getByRole('button', { name: 'Keep my version' }));

    await waitFor(() => expect(bodies(PATCH)).toHaveLength(2));
    expect(bodies(PATCH)[1]).toEqual({ version: 2, title: 'My title!' });
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('drops what was typed when taking the other person\'s version', async () => {
    const theirs = withBlocks(5, { title: 'Their title', version: 2, updated_by: 2 });
    await open({
      ...ONE_DOC,
      [DOC]: [ok(withBlocks(5, { title: 'Release plan' })), ok(theirs)],
      [PATCH]: { status: 409, body: { message: 'Someone else changed this page since you opened it.' } },
    });
    await screen.findByDisplayValue('Hello');

    await type('Document title', 'My title');
    await wait(800);
    fireEvent.click(await screen.findByRole('button', { name: 'Use their version' }));

    expect(await screen.findByDisplayValue('Their title')).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('creates a page on the server and opens it', async () => {
    const { bodies } = await open({
      ...TWO_WORKSPACES,
      [LIST]: ok([]),
      'POST /api/workspaces/1/docs': { status: 201, body: { data: withBlocks(9, { title: 'Getting Started' }) } },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Create first doc' }));

    expect(await screen.findByDisplayValue('Getting Started')).toBeInTheDocument();
    expect(bodies('POST /api/workspaces/1/docs')[0]).toMatchObject({
      kind: 'doc',
      title: 'Getting Started',
      linked_info: 'Website',
    });
  });

  it('asks before deleting a page, then removes it', async () => {
    const { sent } = await open({ ...ONE_DOC, 'DELETE /api/workspaces/1/docs/5': { status: 204 } });
    await screen.findByDisplayValue('Hello');

    fireEvent.click(screen.getByRole('button', { name: 'Delete page' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete “Release plan”?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete page' }));

    expect(await screen.findByText('No documentation pages yet')).toBeInTheDocument();
    expect(sent('DELETE /api/workspaces/1/docs/5')).toHaveLength(1);
  });

  it('shows the delete button only to the author and the owners', async () => {
    // Sam is a member of Studio, and Olive wrote the page.
    window.localStorage.setItem('ordexa-active-workspace', '2');
    await open({
      ...TWO_WORKSPACES,
      'GET /api/workspaces/2/docs': ok([apiDoc(7, { workspace_id: 2, created_by: 2 })]),
      'GET /api/workspaces/2/docs/7': ok(withBlocks(7, { workspace_id: 2, created_by: 2 })),
    });
    await screen.findByDisplayValue('Hello');

    expect(screen.queryByRole('button', { name: 'Delete page' })).not.toBeInTheDocument();
  });
});
