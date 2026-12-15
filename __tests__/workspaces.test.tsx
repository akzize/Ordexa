import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
import { apiProject, AppProviders, mockApi, ok, TWO_WORKSPACES } from './helpers';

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

const TASK = { title: 'A', description: '', projectId: '10', priority: 'High', kind: 'task', dueLabel: 'Today' } as const;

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
  it('belong to the open workspace and the signed-in person', async () => {
    mockApi(TWO_WORKSPACES);
    const now = await open();
    act(() => now().app.createTask(TASK));
    act(() => now().app.createTask(TASK));
    act(() => now().app.addCalendarEvent(5, 11, 2026, 'Client call', '09:00'));

    expect(now().app.workspaceTasks.map((t) => [t.key, t.assigneeId])).toEqual([
      ['WEB-2', '1'],
      ['WEB-1', '1'],
    ]);
    expect(now().app.activities[0].actionPrefix).toBe('Sam created');

    await act(() => now().ws.switchWorkspace('2'));
    expect(now().app.workspaceTasks).toEqual([]);
    expect(now().app.calendarEvents).toEqual([]);
    expect(now().app.activities).toEqual([]);
    expect(now().app.activeDoc).toBeNull();
  });

  it('change only in the open workspace when two tasks share a key', async () => {
    mockApi(TWO_WORKSPACES);
    const now = await open();
    act(() => now().app.createTask(TASK));
    await act(() => now().ws.switchWorkspace('2'));
    act(() => now().app.createTask({ ...TASK, projectId: '20' }));
    act(() => now().app.updateTaskStatus('WEB-1', 'done'));
    expect(now().app.workspaceTasks[0].status).toBe('done');

    await act(() => now().ws.switchWorkspace('1'));
    expect(now().app.workspaceTasks[0].status).toBe('todo');
  });

  it('cannot be a task in a project of another workspace', async () => {
    mockApi(TWO_WORKSPACES);
    const now = await open();
    act(() => now().app.createTask({ ...TASK, projectId: '20' }));
    expect(now().app.workspaceTasks).toEqual([]);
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
        body: { data: {}, url: 'http://localhost:3000/invite/abc' },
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
