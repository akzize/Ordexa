import React from 'react';
import { cleanup, act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/AppShell';
import { CommandPalette } from '@/components/CommandPalette';
import { CreateTaskDialog } from '@/components/CreateTaskDialog';
import { MyTasksView } from '@/components/MyTasksView';
import { RoutePageViewport, RouteTransitionProvider } from '@/components/RouteTransitionManager';
import { TaskDrawer } from '@/components/TaskDrawer';
import { TaskPageView } from '@/components/TaskPageView';
import { TaskSaveStatus } from '@/components/TaskParts';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { branchName, compareDueDates, dueLabel, toDateString } from '@/lib/tasks';
import type { TaskItem } from '@/types/ordexa';
import { apiProject, apiTask, AppProviders, mockApi, ok, SAM, taskPage, TWO_WORKSPACES, type Answer } from './helpers';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  usePathname: () => '/tasks',
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const LIST = 'GET /api/workspaces/1/tasks';
const TASK = 'GET /api/workspaces/1/tasks/WEB-1';
const PATCH = 'PATCH /api/workspaces/1/tasks/WEB-1';

const withDetails = (changes: Record<string, unknown> = {}) =>
  ok({ ...apiTask(1, 'WEB-1'), content: null, subtasks: [], comments: [], ...changes });

const ONE_TASK = { ...TWO_WORKSPACES, [LIST]: taskPage([apiTask(1, 'WEB-1')]), [TASK]: withDetails() };

function useEverything() {
  return { auth: useAuth(), ws: useWorkspaces(), app: useOrdexa(), ...useTasks() };
}

async function open(answers: Record<string, Answer | Answer[]>, children?: React.ReactNode) {
  const { sent } = mockApi(answers);
  const ref: { current: ReturnType<typeof useEverything> | null } = { current: null };
  function Probe() {
    const value = useEverything();
    React.useEffect(() => {
      ref.current = value;
    });
    return value.ws.status === 'ready' ? <>{children}</> : null;
  }
  render(
    <AppProviders>
      <Probe />
    </AppProviders>
  );
  await waitFor(() => expect(ref.current!.ws.status).toBe('ready'));
  return {
    now: () => ref.current!,
    task: () => ref.current!.tasks[0],
    bodies: (key: string) => sent(key).map((request) => JSON.parse(request.body as string)),
    sent,
  };
}

/** Let time pass, including the requests that this starts. */
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/tasks');
  router.push.mockClear();
  router.replace.mockClear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('loading tasks', () => {
  it('fetches every page and shows a task only once', async () => {
    const { now, sent } = await open({
      ...TWO_WORKSPACES,
      [LIST]: [
        taskPage([apiTask(1, 'WEB-1'), apiTask(2, 'WEB-2')], 2),
        taskPage([apiTask(2, 'WEB-2'), apiTask(3, 'WEB-3')], 2),
      ],
    });
    expect(now().tasks.map((t) => t.key)).toEqual(['WEB-1', 'WEB-2', 'WEB-3']);
    expect(sent(LIST)).toHaveLength(2);
  });

  it('shows only the tasks of the open workspace', async () => {
    const { now } = await open({
      ...ONE_TASK,
      'GET /api/workspaces/2/tasks': taskPage([apiTask(9, 'WEB-1', { workspace_id: 2, title: 'Poster' })]),
    });
    await act(() => now().ws.switchWorkspace('2'));
    expect(now().tasks.map((t) => t.title)).toEqual(['Poster']);
  });
});

describe('choices such as status and priority', () => {
  it('change at once and are then saved', async () => {
    const { now, task, bodies } = await open({ ...ONE_TASK, [PATCH]: ok(apiTask(1, 'WEB-1', { status: 'done' })) });

    act(() => now().updateTaskStatus('WEB-1', 'done'));
    expect(task().status).toBe('done');
    expect(now().saveStatus('WEB-1').state).toBe('saving');

    await waitFor(() => expect(now().saveStatus('WEB-1').state).toBe('saved'));
    expect(task().status).toBe('done');
    expect(bodies(PATCH)).toEqual([{ status: 'done' }]);
  });

  it('are undone when saving fails, without losing what was typed', async () => {
    const { now, task } = await open({
      ...ONE_TASK,
      [PATCH]: [{ status: 500 }, ok(apiTask(1, 'WEB-1', { title: 'Typed' }))],
    });

    act(() => now().updateTask('WEB-1', { title: 'Typed' }));
    act(() => now().updateTask('WEB-1', { priority: 'Urgent' }));
    await waitFor(() => expect(now().saveStatus('WEB-1').state).toBe('saved'));

    expect(task()).toMatchObject({ priority: 'Medium', title: 'Typed' });
    expect(now().app.toastMessage).toMatch(/^Change undone/);
  });

  it('can remove the assignee and the due date', async () => {
    const { now, bodies } = await open({
      ...ONE_TASK,
      [LIST]: taskPage([apiTask(1, 'WEB-1', { assignee_id: 2, due_date: '2026-12-04' })]),
      [PATCH]: ok(apiTask(1, 'WEB-1')),
    });
    act(() => now().updateTask('WEB-1', { assigneeId: null, dueDate: null }));
    await wait(1000);
    expect(bodies(PATCH)).toEqual([{ assignee_id: null, due_date: null }]);
  });
});

describe('text', () => {
  it('is saved once, after a pause in typing', async () => {
    const { now, task, bodies } = await open({ ...ONE_TASK, [PATCH]: ok(apiTask(1, 'WEB-1', { title: 'Abc' })) });

    for (const title of ['A', 'Ab', 'Abc ']) act(() => now().updateTask('WEB-1', { title }));
    expect(bodies(PATCH)).toEqual([]);
    await wait(1000);

    expect(bodies(PATCH)).toEqual([{ title: 'Abc ' }]);
    // The API removes the space, but that must not happen while someone is typing.
    expect(task().title).toBe('Abc ');
    expect(now().saveStatus('WEB-1').state).toBe('saved');
  });

  it('typed during a request is sent afterwards, and not replaced by the answer', async () => {
    const { now, task, bodies } = await open({ ...ONE_TASK, [PATCH]: ok(apiTask(1, 'WEB-1', { title: 'First' })) });

    act(() => now().updateTask('WEB-1', { title: 'First' }));
    await act(async () => {
      vi.advanceTimersByTime(800);
      while (bodies(PATCH).length === 0) await Promise.resolve();
      now().updateTask('WEB-1', { title: 'First and second' });
    });
    expect(task().title).toBe('First and second');
    expect(now().saveStatus('WEB-1').state).toBe('saving');

    await wait(1000);
    expect(bodies(PATCH)).toEqual([{ title: 'First' }, { title: 'First and second' }]);
  });

  it('stays after a failure and is sent again by itself', async () => {
    const { now, task, bodies } = await open(
      { ...ONE_TASK, [PATCH]: ['offline', ok(apiTask(1, 'WEB-1', { title: 'Kept' }))] },
      <TaskSaveStatus taskKey="WEB-1" />
    );
    act(() => now().updateTask('WEB-1', { title: 'Kept' }));
    await wait(1000);

    expect(task().title).toBe('Kept');
    expect(screen.getByText('Not saved')).toBeInTheDocument();

    await wait(10_000);
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(bodies(PATCH)).toHaveLength(2);
  });

  it('is never saved as an empty title', async () => {
    const { now, sent } = await open(ONE_TASK);
    act(() => now().updateTask('WEB-1', { title: ' ' }));
    await wait(1000);

    expect(now().saveStatus('WEB-1')).toEqual({ state: 'failed', problem: 'A task needs a title.' });
    expect(sent(PATCH)).toEqual([]);
  });

  it('is sent after signing in again when the session ended', async () => {
    const { now, task, bodies } = await open({
      ...ONE_TASK,
      'GET /api/user': SAM,
      'POST /api/login': { status: 200, body: {} },
      [PATCH]: [{ status: 401 }, ok(apiTask(1, 'WEB-1', { title: 'Kept' }))],
    });
    act(() => now().updateTask('WEB-1', { title: 'Kept' }));
    await wait(1000);
    expect(now().auth.status).toBe('signed-out');
    expect(now().tasks).toEqual([]);

    await act(() => now().auth.login({ email: 'sam@example.com', password: 'x', remember: false }));
    await wait(1000);
    expect(task().title).toBe('Kept');
    expect(bodies(PATCH)).toHaveLength(2);
    expect(now().saveStatus('WEB-1').state).toBe('saved');
  });

  it('never reaches the next person who signs in', async () => {
    const { now, task, bodies } = await open({
      ...ONE_TASK,
      'GET /api/user': [SAM, ok({ id: 2, name: 'Olive Hart', email: 'olive@example.com', avatar_url: null })],
      'POST /api/login': { status: 200, body: {} },
      [PATCH]: { status: 401 },
    });
    act(() => now().updateTask('WEB-1', { title: 'Private' }));
    await wait(1000);
    await act(() => now().auth.login({ email: 'olive@example.com', password: 'x', remember: false }));
    await wait(20_000);

    expect(now().auth.user?.name).toBe('Olive Hart');
    expect(task().title).toBe('Task 1');
    expect(bodies(PATCH)).toHaveLength(1);
  });
});

describe('the task page', () => {
  const PAGE = withDetails({
    content: [{ id: 'a', type: 'paragraph', content: 'Plan' }],
    subtasks: [{ id: 5, title: 'Write copy', done: false, position: 1 }],
    comments: [{ id: 7, body: 'Looks good', author: null, created_at: '2026-12-01T10:00:00Z' }],
  });

  it('loads the content, subtasks and comments', async () => {
    await open({ ...ONE_TASK, [TASK]: PAGE }, <TaskPageView taskKey="web-1" />);

    expect(await screen.findByText('Plan')).toBeInTheDocument();
    expect(screen.getByText('Write copy')).toBeInTheDocument();
    expect(screen.getByText('Deleted account')).toBeInTheDocument();
  });

  it('cannot be written on until the content is there, so nothing is overwritten', async () => {
    await open({ ...ONE_TASK, [TASK]: [{ status: 500 }, PAGE] }, <TaskPageView taskKey="WEB-1" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Plan')).toBeInTheDocument();
  });

  it('saves the blocks', async () => {
    const { bodies } = await open(
      { ...ONE_TASK, [TASK]: PAGE, [PATCH]: ok(apiTask(1, 'WEB-1')) },
      <TaskPageView taskKey="WEB-1" />
    );
    fireEvent.paste(await screen.findByText('Plan'), {
      clipboardData: { types: ['text/plain'], getData: (type: string) => (type === 'text/plain' ? 'New ' : '') },
    });
    await wait(1000);

    expect(bodies(PATCH)).toHaveLength(1);
    expect(bodies(PATCH)[0].content).toMatchObject([
      { id: 'a', type: 'paragraph', content: [{ type: 'text', text: expect.stringContaining('New') }] },
    ]);
  });

  it('opens a task that a teammate created after the list was loaded', async () => {
    await open(
      {
        ...ONE_TASK,
        'GET /api/workspaces/1/tasks/WEB-2': ok({
          ...apiTask(2, 'WEB-2', { title: 'Brand new' }),
          content: null,
          subtasks: [],
          comments: [],
        }),
      },
      <TaskPageView taskKey="WEB-2" />
    );
    expect(await screen.findByDisplayValue('Brand new')).toBeInTheDocument();
  });

  it('says so when the task is gone, and drops it from the list', async () => {
    const { now } = await open({ ...ONE_TASK, [TASK]: { status: 404 } }, <TaskPageView taskKey="WEB-1" />);

    expect(await screen.findByText('Task WEB-1 not found')).toBeInTheDocument();
    expect(now().tasks).toEqual([]);
  });

  it('undoes a subtask that could not be saved', async () => {
    const { now } = await open(
      { ...ONE_TASK, [TASK]: PAGE, 'PATCH /api/workspaces/1/tasks/WEB-1/subtasks/5': { status: 500 } },
      <TaskPageView taskKey="WEB-1" />
    );
    const checkbox = await screen.findByRole('checkbox', { name: 'Write copy' });
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(now().app.toastMessage).toMatch(/^Change undone/);
  });
});

describe('the task drawer', () => {
  it('keeps a comment that could not be sent', async () => {
    const POST = 'POST /api/workspaces/1/tasks/WEB-1/comments';
    const comment = { id: 8, body: 'Hello', author: { id: 1, name: 'Sam Reed' }, created_at: new Date().toISOString() };
    const { now } = await open(
      { ...ONE_TASK, [POST]: ['offline', { status: 201, body: { data: comment } }] },
      <TaskDrawer />
    );
    act(() => now().app.openTaskDrawer('WEB-1'));

    const field = await screen.findByLabelText('Comment');
    fireEvent.change(field, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));
    await waitFor(() => expect(now().app.toastMessage).toMatch(/Can't reach the server/));
    expect(field).toHaveValue('Hello');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Post' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));
    expect(await screen.findByText('Sam Reed')).toBeInTheDocument();
    expect(field).toHaveValue('');
  });
});

describe('deleting a task', () => {
  const DELETE = 'DELETE /api/workspaces/1/tasks/WEB-1';
  const confirm = async () => {
    const dialog = await screen.findByRole('dialog', { name: 'Delete WEB-1?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete task' }));
    return dialog;
  };

  it('asks first, then removes it and leaves its page', async () => {
    const { now, sent } = await open({ ...ONE_TASK, [DELETE]: { status: 204 } }, <TaskPageView taskKey="WEB-1" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await screen.findByText(/“Task 1” will be deleted for everyone/);
    expect(sent(DELETE)).toEqual([]);
    await confirm();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/tasks', undefined));
    expect(now().tasks).toEqual([]);
    expect(now().app.toastMessage).toBe('Deleted WEB-1');
  });

  it('keeps the task open when it fails, and closes the drawer when it works', async () => {
    const { now } = await open({ ...ONE_TASK, [DELETE]: ['offline', { status: 204 }] }, <TaskDrawer />);
    act(() => now().app.openTaskDrawer('WEB-1'));

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await confirm();
    expect(await within(dialog).findByText(/Can't reach the server/)).toBeInTheDocument();
    expect(now().tasks).toHaveLength(1);

    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Delete task' })).toBeEnabled());
    await confirm();
    await waitFor(() => expect(now().app.selectedTaskKey).toBeNull());
    expect(now().tasks).toEqual([]);
  });

  it('does not send what was still being typed in it', async () => {
    const { now, sent } = await open({ ...ONE_TASK, [DELETE]: { status: 204 } });
    act(() => now().updateTask('WEB-1', { title: 'Typed' }));
    await act(() => now().deleteTask('WEB-1'));
    await wait(20_000);

    expect(sent(PATCH)).toEqual([]);
    // Unsaved text would make the browser ask before closing the page.
    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(false);
  });

  it('counts as done when a teammate was first', async () => {
    const { now } = await open({ ...ONE_TASK, [DELETE]: { status: 404, body: { message: 'No query results' } } });
    await act(() => now().deleteTask('WEB-1'));
    expect(now().tasks).toEqual([]);
  });

  it('by a teammate is explained when a change can no longer be saved', async () => {
    const { now } = await open({ ...ONE_TASK, [PATCH]: { status: 404, body: { message: 'No query results for model' } } });
    act(() => now().updateTask('WEB-1', { priority: 'High' }));
    await waitFor(() =>
      expect(now().app.toastMessage).toBe('Change undone. It was deleted, or you no longer have access to it.')
    );
  });
});

describe('comments', () => {
  const COMMENT = '/api/workspaces/1/tasks/WEB-1/comments';
  const mine = { id: 7, body: 'First line\nSecond', author: { id: 1, name: 'Sam Reed' }, created_at: '2026-12-01T10:00:00Z' };
  const theirs = { ...mine, id: 8, body: 'From Olive', author: { id: 2, name: 'Olive Hart' } };
  const answers = { ...ONE_TASK, [TASK]: withDetails({ comments: [mine, theirs] }) };

  it('can be edited by their author, and stay open when saving fails', async () => {
    const { bodies } = await open(
      { ...answers, [`PATCH ${COMMENT}/7`]: [{ status: 500 }, ok({ ...mine, body: 'Better' })] },
      <TaskPageView taskKey="WEB-1" />
    );
    // Only Sam's own comment has an edit button.
    fireEvent.click(await screen.findByRole('button', { name: 'Edit comment' }));
    const field = screen.getByLabelText('Edit comment');
    expect(field).toHaveFocus();
    expect(field).toHaveValue('First line\nSecond');

    fireEvent.change(field, { target: { value: 'Better' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/went wrong on the server/)).toBeInTheDocument();
    expect(field).toHaveValue('Better');

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Better', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit comment' })).toHaveFocus();
    expect(bodies(`PATCH ${COMMENT}/7`)[1]).toEqual({ body: 'Better' });
  });

  it('can be deleted by an owner, after asking', async () => {
    const { sent } = await open(
      { ...answers, [`DELETE ${COMMENT}/8`]: { status: 204 } },
      <TaskPageView taskKey="WEB-1" />
    );
    const [, button] = await screen.findAllByRole('button', { name: 'Delete comment' });
    button.focus();
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Delete this comment?' });
    expect(sent(`DELETE ${COMMENT}/8`)).toEqual([]);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete comment' }));

    await waitFor(() => expect(screen.queryByText('From Olive')).not.toBeInTheDocument());
    expect(screen.getByText('Comments (1)')).toBeInTheDocument();
    // Its button is gone, so the focus goes to the first one that is left.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit comment' })).toHaveFocus());
  });

  it('of other people cannot be changed by a member', async () => {
    const member = TWO_WORKSPACES['GET /api/workspaces'] as { body: { data: { role: string }[] } };
    await open(
      { ...answers, 'GET /api/workspaces': ok(member.body.data.map((w) => ({ ...w, role: 'member' }))) },
      <TaskPageView taskKey="WEB-1" />
    );
    await screen.findByText('From Olive');
    expect(screen.getAllByRole('button', { name: 'Edit comment' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Delete comment' })).toHaveLength(1);
  });
});

describe('changing the due date', () => {
  it('keeps the date when the selected day is picked again, and clears it only on request', async () => {
    const dueDate = '2026-12-16';
    const { now, bodies } = await open(
      {
        ...TWO_WORKSPACES,
        [LIST]: taskPage([apiTask(1, 'WEB-1', { due_date: dueDate })]),
        [TASK]: withDetails({ due_date: dueDate }),
        [PATCH]: [ok(apiTask(1, 'WEB-1', { due_date: dueDate })), ok(apiTask(1, 'WEB-1'))],
      },
      <TaskPageView taskKey="WEB-1" />
    );
    const trigger = await screen.findByLabelText('Due date');

    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: /December 16th, 2026/ }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Choose a date' })).toBeNull());
    expect(now().tasks[0].dueDate).toBe(dueDate);
    expect(trigger).toHaveTextContent('Dec 16, 2026');
    expect(bodies(PATCH)).not.toContainEqual({ due_date: null });

    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: 'Clear date' }));
    await waitFor(() => expect(bodies(PATCH)).toContainEqual({ due_date: null }));
    expect(trigger).toHaveTextContent('Pick a date');
  });
});

describe('creating a task', () => {
  const POST = 'POST /api/workspaces/1/tasks';

  it('submits the day selected in the calendar as a local date string', async () => {
    const { now, bodies } = await open(
      { ...TWO_WORKSPACES, [POST]: ok(apiTask(4, 'WEB-4')) },
      <CreateTaskDialog />
    );
    act(() => now().app.openCreateTaskModal('task'));
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'Scheduled task' } });
    const dateTrigger = screen.getByLabelText('Due date (optional)');
    fireEvent.click(dateTrigger);
    const picker = await screen.findByRole('dialog', { name: 'Choose a date' });
    fireEvent.keyDown(picker, { key: 'Escape' });
    await waitFor(() => expect(picker).not.toBeInTheDocument());
    expect(dateTrigger).toBeInTheDocument();

    fireEvent.click(dateTrigger);
    const selectedDate = new Date();
    const day = selectedDate.getDate() === 1 ? 2 : 1;
    selectedDate.setDate(day);
    const label = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(selectedDate);
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(`${label} ${day === 1 ? '1st' : '2nd'}`, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: 'Create task' }));

    await waitFor(() => expect(bodies(POST)).toEqual([
      expect.objectContaining({ due_date: toDateString(selectedDate) }),
    ]));
  });

  it('keeps the form open after a failure, then adds the task', async () => {
    const { now, bodies } = await open(
      {
        ...TWO_WORKSPACES,
        [POST]: [
          { status: 422, body: { message: 'x', errors: { title: ['The title field is required.'] } } },
          { status: 201, body: { data: apiTask(4, 'WEB-4', { title: 'New' }) } },
        ],
      },
      <CreateTaskDialog />
    );
    act(() => now().app.openCreateTaskModal('task'));
    const title = await screen.findByLabelText('Title');
    fireEvent.change(title, { target: { value: 'New' } });
    fireEvent.click(screen.getByLabelText('Due date (optional)'));
    fireEvent.click(await screen.findByRole('button', { name: 'Clear date' }));
    await waitFor(() => expect(screen.getByLabelText('Due date (optional)')).toHaveFocus());
    const submit = screen.getByRole('button', { name: 'Create task' });
    submit.focus();
    fireEvent.click(submit);
    await waitFor(() => expect(title).toHaveAccessibleDescription('The title field is required.'));
    await waitFor(() => expect(title).toHaveFocus());
    expect(title).toBeInvalid();
    expect(title).toHaveValue('New');

    fireEvent.click(screen.getByRole('button', { name: 'Create task' }));
    await waitFor(() => expect(now().tasks.map((t) => t.key)).toEqual(['WEB-4']));
    expect(screen.queryByLabelText('Title')).not.toBeInTheDocument();
    expect(bodies(POST)[1]).toEqual({
      title: 'New',
      description: '',
      status: 'todo',
      tags: [],
      project_id: 10,
      priority: 'Medium',
      kind: 'task',
      due_date: null,
      assignee_id: 1,
    });
    expect(now().app.activities[0]).toMatchObject({ actionPrefix: 'Sam created', highlight: 'WEB-4' });
  });
});

describe('navigation', () => {
  it('opens a matching task with the keyboard and restores focus without leaving the view', async () => {
    await open(ONE_TASK, <><button>Starting control</button><CommandPalette /><TaskDrawer /></>);
    const opener = screen.getByRole('button', { name: 'Starting control' });
    opener.focus();
    fireEvent.keyDown(opener, { key: 'k', ctrlKey: true });
    const search = await screen.findByRole('combobox', { name: 'Search commands, projects, tasks, and docs' });
    expect(search).toHaveFocus();

    fireEvent.change(search, { target: { value: 'web' } });
    const task = screen.getByRole('option', { name: 'WEB-1: Task 1' });
    const project = screen.getByRole('option', { name: 'Website' });
    expect(task).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    expect(project).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(search, { key: 'ArrowUp' });
    fireEvent.keyDown(search, { key: 'Enter' });

    const title = await screen.findByLabelText('Task title');
    fireEvent.keyDown(title, { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
    expect(screen.queryByLabelText('Task title')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/tasks');
  });

  it('shows project-scoped tasks and counts without including other projects', async () => {
    window.history.replaceState(null, '', '/tasks?project=11');
    await open({
      ...TWO_WORKSPACES,
      'GET /api/workspaces/1/projects': ok([apiProject(10, 1, 'Website', 'WEB'), apiProject(11, 1, 'Brand', 'BR')]),
      [LIST]: taskPage([apiTask(1, 'WEB-1'), apiTask(2, 'BR-2', { project_id: 11 })]),
    }, <MyTasksView />);
    expect(screen.getByText('Tasks in Brand.')).toBeInTheDocument();
    expect(screen.getByText('All (1)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Task 2' })).toBeInTheDocument();
    expect(screen.queryByText('Task 1')).not.toBeInTheDocument();
  });

  it('does not fall back to all tasks for a project outside the active workspace', async () => {
    window.history.replaceState(null, '', '/tasks?project=20');
    await open(ONE_TASK, <MyTasksView />);
    expect(screen.getByText('This project is unavailable in the active workspace.')).toBeInTheDocument();
    expect(screen.getByText('All (0)')).toBeInTheDocument();
    expect(screen.queryByText('Task 1')).not.toBeInTheDocument();
  });

  it('shows the loading overlay on Back only when the page itself changes', () => {
    render(<RouteTransitionProvider><RoutePageViewport>Page</RoutePageViewport></RouteTransitionProvider>);
    const goBackTo = (href: string) => {
      window.history.replaceState(null, '', href);
      fireEvent.popState(window);
    };

    goBackTo('/tasks?project=10');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    goBackTo('/docs');
    expect(screen.getByRole('status', { name: 'Loading Documentation' })).toBeInTheDocument();
  });

  it.each([
    ['Website', '/tasks?project=10'],
    ['New document', '/docs'],
  ])('closes the open task when the palette goes to %s', async (name, href) => {
    const { now } = await open(ONE_TASK, <><CommandPalette /><TaskDrawer /></>);
    act(() => now().app.openTaskDrawer('WEB-1'));
    const title = await screen.findByLabelText('Task title');
    fireEvent.keyDown(title, { key: 'k', ctrlKey: true });
    const search = await screen.findByRole('combobox', { name: /^Search commands/ });
    fireEvent.change(search, { target: { value: name } });
    fireEvent.keyDown(search, { key: 'Enter' });

    await waitFor(() => expect(router.push).toHaveBeenCalledWith(href, undefined));
    await waitFor(() => expect(screen.queryByLabelText('Task title')).not.toBeInTheDocument());
  });

  it('offers to reset filters only when one is set', async () => {
    await open(TWO_WORKSPACES, <MyTasksView />);
    expect(screen.getByText('No tasks here yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset filters' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Bugs (0)'));
    expect(screen.getByText('No tasks match this filter')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText('No tasks here yet')).toBeInTheDocument();
  });

  it('marks only the open project as current, and leaves it when the workspace changes', async () => {
    window.history.replaceState(null, '', '/tasks?project=10');
    const { now } = await open(ONE_TASK, <AppShell>Page</AppShell>);
    const sidebar = within(screen.getByRole('complementary', { name: 'Sidebar' }));
    expect(sidebar.getAllByRole('link', { current: 'page' }).map((link) => link.textContent)).toEqual(['Website']);

    fireEvent.click(sidebar.getByRole('button', { name: 'Switch workspace: Agency' }));
    fireEvent.click(await screen.findByRole('button', { name: /Studio/ }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/tasks', undefined));
    await waitFor(() => expect(now().ws.activeWorkspace?.name).toBe('Studio'));
  });

  it('has Sign out in the mobile menu, and returns focus there after Settings', async () => {
    await open(ONE_TASK, <AppShell>Page</AppShell>);
    const more = screen.getByRole('button', { name: 'More' });
    fireEvent.click(more);
    const menu = within(await screen.findByRole('dialog', { name: 'Workspace navigation' }));
    expect(menu.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();

    fireEvent.click(menu.getByRole('button', { name: 'Settings' }));
    const settings = await screen.findByRole('dialog', { name: 'Workspace settings' });
    fireEvent.keyDown(settings, { key: 'Escape' });
    await waitFor(() => expect(more).toHaveFocus());
  });
});

describe('task filters', () => {
  const sample = () => {
    const bug = { kind: 'bug', due_date: toDateString(new Date()) };
    return {
      ...TWO_WORKSPACES,
      [LIST]: taskPage([apiTask(1, 'WEB-1', bug), apiTask(2, 'WEB-2', bug), apiTask(3, 'WEB-3')]),
    };
  };

  it('keeps completed bugs in All and restores them to both open filters on reopening', async () => {
    await open(sample(), <MyTasksView />);
    fireEvent.click(screen.getByText('Due today (2)'));
    fireEvent.click(screen.getAllByLabelText('Complete WEB-1')[0]);
    expect(screen.queryByText('Task 1')).toBeNull();
    expect(screen.getByText('Due today (1)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Bugs (1)'));
    fireEvent.click(screen.getByRole('tab', { name: 'Kanban' }));
    expect(screen.queryByText('Task 1')).toBeNull();
    expect(screen.getByText('Task 2')).toBeInTheDocument();
    fireEvent.click(screen.getByText('All (3)'));
    expect(screen.getByText('Task 1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'List' }));
    fireEvent.click(screen.getAllByLabelText('Complete WEB-1')[0]);
    expect(screen.getByText('Due today (2)')).toBeInTheDocument();
    expect(screen.getByText('Bugs (2)')).toBeInTheDocument();
  });

  it('counts search matches by title and key across filters', async () => {
    await open(sample(), <MyTasksView />);
    const search = screen.getByPlaceholderText('Search tasks...');
    fireEvent.change(search, { target: { value: ' task 2 ' } });
    expect(screen.getByText('All (1)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Bugs (1)'));
    fireEvent.change(search, { target: { value: 'web-3' } });
    expect(screen.getByText('Bugs (0)')).toBeInTheDocument();
    expect(screen.getByText('Due today (0)')).toBeInTheDocument();
    expect(screen.getByText('No tasks match this filter')).toBeInTheDocument();
    fireEvent.click(screen.getByText('All (1)'));
    expect(screen.getAllByText('Task 3').length).toBeGreaterThan(0);
  });

  it('returns to All when navigation removes the bugs parameter', async () => {
    mockApi(sample());
    const original = window.location.href;
    try {
      window.history.replaceState(null, '', '/tasks?filter=bugs');
      const view = render(<MyTasksView />, { wrapper: AppProviders });
      await screen.findByText('Bugs (2)');
      expect(screen.queryByText('Task 3')).toBeNull();
      window.history.replaceState(null, '', '/tasks');
      view.rerender(<MyTasksView />);
      expect(screen.getAllByText('Task 3').length).toBeGreaterThan(0);
    } finally {
      window.history.replaceState(null, '', original);
    }
  });
});

describe('pull requests of a task', () => {
  const pullRequest = (id: number, state: string) => ({
    id,
    repository: 'acme/web',
    number: id * 10,
    title: `Change ${id}`,
    state,
    url: `https://github.com/acme/web/pull/${id * 10}`,
  });

  it('shows each one with its state and a link to GitHub', async () => {
    await open(
      { ...ONE_TASK, [TASK]: withDetails({ pull_requests: [pullRequest(2, 'open'), pullRequest(1, 'merged')] }) },
      <TaskPageView taskKey="WEB-1" />
    );
    const links = (await screen.findAllByRole('link', { name: /acme\/web/ })).map((link) => [
      link.textContent,
      link.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Change 2Ready for review · acme/web #20', 'https://github.com/acme/web/pull/20'],
      ['Change 1Merged · acme/web #10', 'https://github.com/acme/web/pull/10'],
    ]);
  });

  it('leaves the property out when there are none, also with an API that does not send them', async () => {
    await open(ONE_TASK, <TaskPageView taskKey="WEB-1" />);
    await screen.findByText('No subtasks yet.');
    expect(screen.queryByText('Pull requests')).not.toBeInTheDocument();
  });
});

describe('the branch name of a task', () => {
  it.each([
    ['Fix the login', 'web-12-fix-the-login'],
    ['  Intégrer l’œuvre d’été (v2) !  ', 'web-12-integrer-l-oeuvre-d-ete-v2'],
    ['../..~^: @{x}\\.lock', 'web-12-x-lock'],
    ['إصلاح', 'web-12'],
    ['A very long title that goes on and on until nobody reads it', 'web-12-a-very-long-title-that-goes-on-and-on-until'],
  ])('of "%s" is %s', (title, name) => {
    expect(branchName({ key: 'WEB-12', title })).toBe(name);
  });

  describe('button', () => {
    const writeText = vi.fn();
    beforeEach(() => {
      writeText.mockReset();
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    });
    afterEach(() => void Reflect.deleteProperty(navigator, 'clipboard'));

    it('copies it, or shows it when the browser refuses', async () => {
      writeText.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
      const { now } = await open(ONE_TASK, <TaskPageView taskKey="WEB-1" />);
      const button = await screen.findByRole('button', { name: 'Copy branch name' });

      fireEvent.click(button);
      await waitFor(() => expect(now().app.toastMessage).toBe('Copied web-1-task-1'));
      expect(writeText).toHaveBeenCalledWith('web-1-task-1');

      fireEvent.click(button);
      await waitFor(() => expect(now().app.toastMessage).toBe("Couldn't copy web-1-task-1"));
    });
  });
});

describe('sorting the list', () => {
  it('sorts by the column that is clicked, and the other way on a second click', async () => {
    await open(
      {
        ...TWO_WORKSPACES,
        [LIST]: taskPage([
          apiTask(1, 'WEB-10', { title: 'Banana', priority: 'Low', due_date: '2026-12-04' }),
          apiTask(2, 'WEB-9', { title: 'Cherry', priority: 'Urgent', due_date: null }),
          apiTask(3, 'WEB-2', { title: 'Apple', priority: 'High', due_date: '2026-12-10' }),
        ]),
      },
      <MyTasksView />
    );
    const table = screen.getByRole('table');
    const order = () => within(table).getAllByText(/^(Apple|Banana|Cherry)$/).map((title) => title.textContent);
    const click = (name: string) => fireEvent.click(within(table).getByRole('button', { name }));

    expect(order()).toEqual(['Banana', 'Apple', 'Cherry']);
    // The task without a date stays last.
    click('Due');
    expect(order()).toEqual(['Apple', 'Banana', 'Cherry']);
    expect(within(table).getByRole('columnheader', { name: 'Due' })).toHaveAttribute('aria-sort', 'descending');

    click('Key');
    expect(order()).toEqual(['Apple', 'Cherry', 'Banana']);
    expect(within(table).getByRole('columnheader', { name: 'Due' })).not.toHaveAttribute('aria-sort');
    click('Priority');
    expect(order()).toEqual(['Cherry', 'Apple', 'Banana']);
    click('Task');
    click('Task');
    expect(order()).toEqual(['Cherry', 'Banana', 'Apple']);
  });
});

describe('grouping the list by status', () => {
  it('shows each status with its tasks, and can close a group or turn grouping off', async () => {
    await open(
      {
        ...TWO_WORKSPACES,
        [LIST]: taskPage([
          apiTask(1, 'WEB-1', { title: 'Apple', status: 'done', due_date: '2026-12-01' }),
          apiTask(2, 'WEB-2', { title: 'Banana', status: 'todo', due_date: '2026-12-03' }),
          apiTask(3, 'WEB-3', { title: 'Cherry', status: 'todo', due_date: '2026-12-02' }),
        ]),
      },
      <MyTasksView />
    );
    const table = screen.getByRole('table');
    const shown = () =>
      within(table).getAllByRole('button', { name: /^(Apple|Banana|Cherry|Todo ?\d|Done ?\d)$/ }).map((row) => row.textContent);

    // Sorted inside each group, and a status without tasks is left out.
    expect(shown()).toEqual(['Todo2', 'Cherry', 'Banana', 'Done1', 'Apple']);

    const todo = within(table).getByRole('button', { name: /^Todo/ });
    fireEvent.click(todo);
    expect(todo).toHaveAttribute('aria-expanded', 'false');
    expect(shown()).toEqual(['Todo2', 'Done1', 'Apple']);
    fireEvent.click(todo);

    // Sorting by status the other way turns the groups around.
    fireEvent.click(within(table).getByRole('button', { name: 'Status' }));
    fireEvent.click(within(table).getByRole('button', { name: 'Status' }));
    expect(shown()[0]).toBe('Done1');

    fireEvent.click(within(table).getByRole('button', { name: 'Due' }));
    fireEvent.click(screen.getByRole('button', { name: 'Group by status' }));
    expect(shown()).toEqual(['Apple', 'Cherry', 'Banana']);
  });
});

describe('remembering how the list is shown', () => {
  const answers = {
    ...TWO_WORKSPACES,
    [LIST]: taskPage([apiTask(1, 'WEB-1', { status: 'todo' }), apiTask(2, 'WEB-2', { status: 'done' })]),
  };
  const table = () => within(screen.getByRole('table'));
  const grouping = () => screen.getByRole('button', { name: 'Group by status' });

  it('keeps the sort, the closed groups and the grouping for the next visit', async () => {
    await open(answers, <MyTasksView />);
    fireEvent.click(table().getByRole('button', { name: 'Priority' }));
    fireEvent.click(table().getByRole('button', { name: 'Priority' }));
    fireEvent.click(table().getByRole('button', { name: /^Done/ }));

    cleanup();
    await open(answers, <MyTasksView />);
    expect(table().getByRole('columnheader', { name: 'Priority' })).toHaveAttribute('aria-sort', 'descending');
    expect(table().getByRole('button', { name: /^Done/ })).toHaveAttribute('aria-expanded', 'false');
    expect(table().getByRole('button', { name: /^Todo/ })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(grouping());

    cleanup();
    await open(answers, <MyTasksView />);
    expect(grouping()).toHaveAttribute('aria-pressed', 'false');
  });

  it('opens on the board again after it was left there', async () => {
    await open(answers, <MyTasksView />);
    expect(screen.getByRole('tab', { name: 'List' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('tab', { name: 'Kanban' }));

    cleanup();
    await open(answers, <MyTasksView />);
    expect(screen.getByRole('tab', { name: 'Kanban' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it.each(['not json', 'null', '{"view":"gone","sort":{"by":"gone"},"collapsed":"done"}'])(
    'starts with the defaults when %s is saved',
    async (saved) => {
      window.localStorage.setItem('ordexa-task-list', saved);
      await open(answers, <MyTasksView />);
      expect(table().getByRole('columnheader', { name: 'Due' })).toHaveAttribute('aria-sort', 'ascending');
      expect(table().getByRole('button', { name: /^Done/ })).toHaveAttribute('aria-expanded', 'true');
    }
  );
});

describe('the board', () => {
  it('moves a card to the column where it is dropped', async () => {
    const { bodies } = await open(
      { ...ONE_TASK, [PATCH]: ok(apiTask(1, 'WEB-1', { status: 'in-review' })) },
      <MyTasksView />
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Kanban' }));
    const column = screen.getByText('In review').parentElement!.parentElement!;

    fireEvent.dragStart(screen.getByText('Task 1'));
    fireEvent.drop(column);

    expect(within(column).getByText('Task 1')).toBeInTheDocument();
    await waitFor(() => expect(bodies(PATCH)).toEqual([{ status: 'in-review' }]));
  });
});

describe('due dates', () => {
  const inDays = (days: number) => {
    const now = new Date();
    return toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  };

  it('are shown as a day', () => {
    expect([0, 1, -1].map((days) => dueLabel(inDays(days)))).toEqual(['Today', 'Tomorrow', 'Yesterday']);
    expect(dueLabel(null)).toBe('No date');
    expect(dueLabel('2001-02-03')).toBe('Feb 3, 2001');
  });

  it('are sorted by date, with undated tasks last', () => {
    const tasks = [null, '2027-01-04', '2026-12-10', '2026-12-04'].map((dueDate) => ({ dueDate }) as TaskItem);
    expect(tasks.sort(compareDueDates).map((t) => t.dueDate)).toEqual([
      '2026-12-04',
      '2026-12-10',
      '2027-01-04',
      null,
    ]);
  });
});
