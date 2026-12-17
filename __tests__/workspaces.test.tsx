import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Avatar } from '@/components/Avatar';
import {
  CreateProjectDialog,
  JoinWorkspaceDialog,
  WorkspaceSettingsDialog,
} from '@/components/WorkspaceDialogs';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { ApiError } from '@/lib/api';
import { invitationTokenFrom, suggestPrefix } from '@/lib/workspaces';
import { apiInvitation, apiProject, AppProviders, MEMBERS, mockApi, ok, TWO_WORKSPACES } from './helpers';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => router }));

function useEverything() {
  return { auth: useAuth(), ws: useWorkspaces(), app: useOrdexa() };
}
type Everything = ReturnType<typeof useEverything>;

async function open(children?: React.ReactNode) {
  const ref: { current: Everything | null } = { current: null };
  function Probe() {
    const value = useEverything();
    React.useEffect(() => {
      ref.current = value;
    });
    return null;
  }
  render(
    <AppProviders>
      <Probe />
      {children}
    </AppProviders>
  );
  await waitFor(() => expect(ref.current!.ws.status).not.toBe('loading'));
  return () => ref.current!;
}

beforeEach(() => {
  window.localStorage.clear();
  router.push.mockReset();
});

describe('loading workspaces', () => {
  it('opens the first workspace with its projects and members', async () => {
    mockApi(TWO_WORKSPACES);
    const now = await open();

    expect(now().ws.workspaces.map((w) => w.name)).toEqual(['Agency', 'Studio']);
    expect(now().ws.activeWorkspace?.name).toBe('Agency');
    expect(now().ws.projects.map((p) => p.name)).toEqual(['Website']);
    expect(now().ws.memberName('2')).toBe('Olive Hart');
    expect(now().ws.memberName('99')).toBe('Former member');
  });

  it('opens the workspace used last, or the first one when that is gone', async () => {
    mockApi(TWO_WORKSPACES);
    window.localStorage.setItem('ordexa-active-workspace', '2');
    expect((await open())().ws.activeWorkspace?.name).toBe('Studio');

    window.localStorage.setItem('ordexa-active-workspace', '99');
    expect((await open())().ws.activeWorkspace?.name).toBe('Agency');
  });

  it('stays in the workspace when the other one cannot be loaded', async () => {
    mockApi({ ...TWO_WORKSPACES, 'GET /api/workspaces/2/members': { status: 500 } });
    const now = await open();

    await act(async () => {
      await expect(now().ws.switchWorkspace('2')).rejects.toBeInstanceOf(ApiError);
    });
    expect(now().ws.activeWorkspace?.name).toBe('Agency');
    expect(now().ws.projects.map((p) => p.name)).toEqual(['Website']);
  });

  it('opens the workspace chosen last when the answers arrive out of order', async () => {
    mockApi(TWO_WORKSPACES);
    const now = await open();

    await act(async () => {
      await Promise.all([now().ws.switchWorkspace('2'), now().ws.switchWorkspace('1')]);
    });
    expect(now().ws.activeWorkspace?.name).toBe('Agency');
  });

  it('clears everything when the session ends', async () => {
    mockApi({ ...TWO_WORKSPACES, 'POST /api/workspaces/1/projects': { status: 401 } });
    const now = await open();

    await act(async () => {
      await now().ws.createProject({ name: 'X', prefix: 'XX', description: '' }).catch(() => {});
    });
    await waitFor(() => expect(now().auth.status).toBe('signed-out'));
    expect(now().ws.workspaces).toEqual([]);
  });
});

describe('items still kept in the browser', () => {
  it('belong to the open workspace', async () => {
    mockApi(TWO_WORKSPACES);
    const now = await open();
    act(() => now().app.addCalendarEvent(5, 11, 2026, 'Client call', '09:00'));
    act(() => now().app.addActivity({ actionPrefix: 'Sam created', highlight: 'WEB-1', actionSuffix: 'in Website' }));
    expect(now().app.calendarEvents).toHaveLength(1);
    expect(now().app.activities[0].actorId).toBe('1');

    await act(() => now().ws.switchWorkspace('2'));
    expect(now().app.calendarEvents).toEqual([]);
    expect(now().app.activities).toEqual([]);
    expect(now().app.activeDoc).toBeNull();
  });

  it('keep the tasks from before they moved to the API', async () => {
    mockApi(TWO_WORKSPACES);
    window.localStorage.setItem('ordexa-app-state-v2', JSON.stringify({ tasks: [{ key: 'WEB-1' }] }));
    const now = await open();
    await waitFor(() => expect(now().app.calendarEvents).toEqual([]));
    act(() => now().app.addCalendarEvent(5, 11, 2026, 'Client call', '09:00'));

    expect(JSON.parse(window.localStorage.getItem('ordexa-app-state-v2')!)).toMatchObject({
      tasks: [{ key: 'WEB-1' }],
      calendarEvents: [{ title: 'Client call' }],
    });
  });
});

describe('creating a project', () => {
  it('suggests a task key, shows what is wrong with it, then adds the project', async () => {
    const { sent } = mockApi({
      ...TWO_WORKSPACES,
      'POST /api/workspaces/1/projects': [
        { status: 422, body: { message: 'x', errors: { prefix: ['The prefix has already been taken.'] } } },
        { status: 201, body: { data: apiProject(11, 1, 'App', 'APPS') } },
      ],
    });
    const onClose = vi.fn();
    const now = await open(<CreateProjectDialog open onClose={onClose} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'App' } });
    expect(screen.getByLabelText('Task prefix')).toHaveValue('APP');
    const submit = screen.getByRole('button', { name: 'Create project' });
    fireEvent.click(submit);
    await waitFor(() =>
      expect(screen.getByLabelText('Task prefix')).toHaveAccessibleDescription('The prefix has already been taken.')
    );
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Task prefix'), { target: { value: 'apps' } });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(onClose).toHaveBeenCalled());

    expect(JSON.parse(sent('POST /api/workspaces/1/projects')[1].body as string)).toMatchObject({
      name: 'App',
      prefix: 'APPS',
    });
    expect(now().ws.projects.map((p) => p.name)).toEqual(['App', 'Website']);
  });
});

describe('people', () => {
  it('lets an owner create an invitation link', async () => {
    const { sent } = mockApi({
      ...TWO_WORKSPACES,
      'POST /api/workspaces/1/invitations': {
        status: 201,
        body: { data: apiInvitation(5), url: 'http://localhost:3000/invite/abc' },
      },
    });
    await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    expect(screen.getByText('olive@example.com')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create invitation link' }));

    expect(await screen.findByLabelText('Invitation link')).toHaveValue('http://localhost:3000/invite/abc');
    expect(JSON.parse(sent('POST /api/workspaces/1/invitations')[0].body as string)).toEqual({ role: 'member' });
  });

  it('does not offer invitations to a member', async () => {
    mockApi(TWO_WORKSPACES);
    window.localStorage.setItem('ordexa-active-workspace', '2');
    await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    expect(screen.getByText('People in Studio')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create invitation link' })).not.toBeInTheDocument();
  });

  it('opens a pasted invitation link and refuses anything else', async () => {
    mockApi({ 'GET /api/user': ok({ id: 1, name: 'Sam', email: 's@example.com' }), 'GET /api/workspaces': ok([]) });
    await open(<JoinWorkspaceDialog open onClose={() => {}} />);
    const field = screen.getByLabelText('Invitation link');

    fireEvent.change(field, { target: { value: 'https://example.com/other' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(field).toHaveAccessibleDescription(/isn't an invitation link/));

    fireEvent.change(field, { target: { value: ' http://localhost:3000/invite/aB3?x=1 ' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/invite/aB3', undefined));
  });

  it('shows initials, or a question mark for someone who left', async () => {
    mockApi(TWO_WORKSPACES);
    await open(
      <>
        <Avatar memberId="2" />
        <Avatar memberId="99" />
      </>
    );
    expect(screen.getByTitle('Olive Hart')).toHaveTextContent('OH');
    expect(screen.getByTitle('Former member')).toHaveTextContent('?');
  });
});

describe('managing people', () => {
  const OLIVE = '/api/workspaces/1/members/2';
  const SELF = '/api/workspaces/1/members/1';
  const LAST_OWNER = 'A workspace needs at least one owner. Make someone else an owner first.';
  const lastOwner = { status: 422, body: { message: LAST_OWNER, errors: { member: [LAST_OWNER] } } };

  const choose = async (label: string, option: string) => {
    fireEvent.keyDown(screen.getByLabelText(label), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('option', { name: option }));
  };
  const confirm = async (title: string, button: string) => {
    const dialog = await screen.findByRole('dialog', { name: title });
    fireEvent.click(within(dialog).getByRole('button', { name: button }));
    return dialog;
  };

  it('changes a role, and keeps the old one when that fails', async () => {
    const { sent } = mockApi({ ...TWO_WORKSPACES, [`PATCH ${OLIVE}`]: [{ status: 500 }, ok({})] });
    const now = await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    await choose('Role of Olive Hart', 'Owner');
    await waitFor(() => expect(now().app.toastMessage).toMatch(/went wrong/));
    expect(now().ws.members[1].role).toBe('member');

    await choose('Role of Olive Hart', 'Owner');
    await waitFor(() => expect(now().ws.members[1].role).toBe('owner'));
    expect(now().app.toastMessage).toBe('Olive Hart is now an owner');
    expect(JSON.parse(sent(`PATCH ${OLIVE}`)[1].body as string)).toEqual({ role: 'owner' });
  });

  it('asks before an owner becomes a member, then hides what only owners can do', async () => {
    const { sent } = mockApi({ ...TWO_WORKSPACES, [`PATCH ${SELF}`]: [lastOwner, ok({})] });
    const now = await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    await choose('Role of Sam Reed', 'Member');
    const dialog = await screen.findByRole('dialog', { name: 'Stop being an owner?' });
    expect(sent(`PATCH ${SELF}`)).toEqual([]);

    await confirm('Stop being an owner?', 'Become a member');
    expect(await within(dialog).findByText(LAST_OWNER)).toBeInTheDocument();
    expect(now().ws.activeWorkspace?.role).toBe('owner');

    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByLabelText('Role of Sam Reed')).toHaveFocus());

    await choose('Role of Sam Reed', 'Member');
    await confirm('Stop being an owner?', 'Become a member');
    await waitFor(() => expect(now().ws.activeWorkspace?.role).toBe('member'));
    expect(screen.queryByRole('button', { name: 'Create invitation link' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove Olive Hart' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Leave workspace' })).toBeInTheDocument();
  });

  it('removes someone, and loads the tasks that nobody has now', async () => {
    const { sent } = mockApi({
      ...TWO_WORKSPACES,
      'GET /api/workspaces/1/members': [ok(MEMBERS), ok([MEMBERS[0]])],
      [`DELETE ${OLIVE}`]: { status: 204 },
    });
    const now = await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Olive Hart' }));
    await screen.findByRole('dialog', { name: 'Remove Olive Hart?' });
    expect(sent(`DELETE ${OLIVE}`)).toEqual([]);
    await confirm('Remove Olive Hart?', 'Remove person');

    await waitFor(() => expect(now().ws.members.map((m) => m.name)).toEqual(['Sam Reed']));
    expect(now().app.toastMessage).toBe('Removed Olive Hart');
    expect(sent('GET /api/workspaces/1/tasks')).toHaveLength(2);
  });

  it('lets a member leave, and opens another workspace', async () => {
    const studio = TWO_WORKSPACES['GET /api/workspaces'];
    const agencyOnly = ok([(studio as { body: { data: unknown[] } }).body.data[0]]);
    mockApi({
      ...TWO_WORKSPACES,
      'GET /api/workspaces': [studio, agencyOnly],
      'DELETE /api/workspaces/2/members/1': { status: 204 },
    });
    window.localStorage.setItem('ordexa-active-workspace', '2');
    const onClose = vi.fn();
    const now = await open(<WorkspaceSettingsDialog open onClose={onClose} />);

    expect(screen.queryByLabelText('Role of Sam Reed')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Leave workspace' }));
    await confirm('Leave Studio?', 'Leave workspace');

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/', undefined));
    expect(now().ws.activeWorkspace?.name).toBe('Agency');
    expect(now().app.toastMessage).toBe('You left Studio');
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps the last owner in the workspace, and says why', async () => {
    mockApi({ ...TWO_WORKSPACES, [`DELETE ${SELF}`]: lastOwner });
    const now = await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Leave workspace' }));
    const dialog = await confirm('Leave Agency?', 'Leave workspace');
    expect(await within(dialog).findByText(LAST_OWNER)).toBeInTheDocument();
    expect(now().ws.members).toHaveLength(2);
  });

  it('lists the unused invitations, and deletes one together with its link', async () => {
    const { sent } = mockApi({
      ...TWO_WORKSPACES,
      'GET /api/workspaces/1/invitations': ok([apiInvitation(4, { role: 'owner', invited_by: null })]),
      'POST /api/workspaces/1/invitations': {
        status: 201,
        body: { data: apiInvitation(5), url: 'http://localhost:3000/invite/abc' },
      },
      'DELETE /api/workspaces/1/invitations/5': { status: 404, body: { message: 'No query results' } },
    });
    await open(<WorkspaceSettingsDialog open onClose={() => {}} />);
    expect(await screen.findByText('Unused invitations')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Create invitation link' }));
    await screen.findByLabelText('Invitation link');
    const buttons = screen.getAllByRole('button', { name: 'Delete invitation' });
    expect(buttons).toHaveLength(2);

    // Newest first. Someone else deleted it already, which is fine.
    fireEvent.click(buttons[0]);
    await confirm('Delete this invitation?', 'Delete invitation');
    await waitFor(() => expect(screen.queryByLabelText('Invitation link')).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Delete invitation' })).toHaveLength(1));
    expect(sent('DELETE /api/workspaces/1/invitations/5')).toHaveLength(1);
  });

  it('offers to load the invitations again after a failure', async () => {
    mockApi({ ...TWO_WORKSPACES, 'GET /api/workspaces/1/invitations': [{ status: 500 }, ok([apiInvitation(4)])] });
    await open(<WorkspaceSettingsDialog open onClose={() => {}} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Delete invitation' })).toBeInTheDocument();
  });
});

describe('helpers', () => {
  it.each([
    ['Website', 'WEB'],
    ['Mobile App', 'MA'],
    ['Équipe', 'EQU'],
    ['2026 plan', 'P'],
    ['تطبيق', ''],
  ])('suggests a task key for %s', (name, prefix) => {
    expect(suggestPrefix(name)).toBe(prefix);
  });

  it.each([
    ['http://localhost:3000/invite/abc', 'abc'],
    ['abc', 'abc'],
    ['https://example.com', null],
    ['/invite/../login', null],
    ['', null],
  ])('reads the token from %j', (input, token) => {
    expect(invitationTokenFrom(input)).toBe(token);
  });
});
