import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyTasksView } from '@/components/MyTasksView';
import { TagInput, TagList } from '@/components/TagInput';
import { TaskDrawer } from '@/components/TaskDrawer';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { tagTone } from '@/lib/tasks';
import { apiTask, AppProviders, mockApi, ok, taskPage, TWO_WORKSPACES } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/tasks',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const TASKS = [
  apiTask(1, 'WEB-1', { title: 'Draw logo', tags: ['design'] }),
  apiTask(2, 'WEB-2', { title: 'Fix login', tags: ['urgent fix'] }),
  apiTask(3, 'WEB-3', { title: 'Someday', status: 'backlog' }),
];

async function open(page: React.ReactNode) {
  const { sent } = mockApi({
    ...TWO_WORKSPACES,
    'GET /api/workspaces/1/tasks': taskPage(TASKS),
    'GET /api/workspaces/1/tasks/WEB-1': ok({ ...TASKS[0], content: null, subtasks: [], comments: [] }),
    'PATCH /api/workspaces/1/tasks/WEB-1': ok({ ...TASKS[0], tags: ['design', 'v2'] }),
  });
  function Page() {
    return useWorkspaces().status === 'ready' ? page : null;
  }
  render(
    <AppProviders>
      <Page />
    </AppProviders>
  );
  return { bodies: (key: string) => sent(key).map((request) => JSON.parse(request.body as string)) };
}

function Tags({ first }: { first: string[] }) {
  const [tags, setTags] = useState(first);
  return (
    <>
      <TagInput tags={tags} onChange={setTags} />
      <output>{JSON.stringify(tags)}</output>
    </>
  );
}

const shown = () => JSON.parse(screen.getByRole('status').textContent!);

beforeEach(() => {
  window.localStorage.clear();
});

describe('TagInput', () => {
  const type = (value: string) => fireEvent.change(screen.getByLabelText('Add a tag'), { target: { value } });

  it('adds a tag on Enter, on a comma and when leaving the box', async () => {
    await open(<Tags first={[]} />);
    await screen.findByLabelText('Add a tag');
    type(' one ');
    fireEvent.keyDown(screen.getByLabelText('Add a tag'), { key: 'Enter' });
    type('two,');
    type('three');
    fireEvent.blur(screen.getByLabelText('Add a tag'));
    expect(shown()).toEqual(['one', 'two', 'three']);
  });

  it('uses the spelling of other tasks, and never adds a tag twice', async () => {
    await open(<Tags first={[]} />);
    await screen.findByLabelText('Add a tag');
    type('DESIGN,');
    type('Design,');
    expect(shown()).toEqual(['design']);
  });

  it('removes a tag, and stops at the 10 that the API allows', async () => {
    await open(<Tags first={Array.from({ length: 10 }, (_, i) => `tag ${i}`)} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove tag tag 3' }));
    expect(shown()).toHaveLength(9);
    type('last,');
    expect(shown()).toHaveLength(10);
    expect(screen.queryByLabelText('Add a tag')).not.toBeInTheDocument();
  });
});

it('saves the tags of an open task', async () => {
  window.localStorage.clear();
  const { bodies } = await open(
    <>
      <MyTasksView />
      <TaskDrawer />
    </>
  );
  fireEvent.click((await screen.findAllByRole('button', { name: 'Draw logo' }))[0]);
  const drawer = await screen.findByRole('dialog');
  fireEvent.change(within(drawer).getByLabelText('Add a tag'), { target: { value: 'v2,' } });
  await waitFor(() => expect(bodies('PATCH /api/workspaces/1/tasks/WEB-1')).toEqual([{ tags: ['design', 'v2'] }]));
});

it('finds tasks by tag, and gives Backlog its own column', async () => {
  await open(<MyTasksView />);
  await screen.findAllByText('Draw logo');
  fireEvent.click(screen.getByRole('tab', { name: 'Kanban' }));
  expect(screen.getByText('Backlog')).toBeInTheDocument();
  expect(screen.getByText('Someday')).toBeInTheDocument();

  fireEvent.change(screen.getByPlaceholderText('Search tasks...'), { target: { value: 'urgent' } });
  expect(screen.getByText('Fix login')).toBeInTheDocument();
  expect(screen.queryByText('Draw logo')).not.toBeInTheDocument();
});

it('counts the tags that do not fit on one line', () => {
  render(<TagList tags={['one', 'two', 'three', 'four', 'five']} max={3} />);
  expect(screen.getByText('three')).toBeInTheDocument();
  expect(screen.queryByText('four')).not.toBeInTheDocument();
  expect(screen.getByText('+2')).toBeInTheDocument();
});

it('gives a tag the same colour, whatever its capitals', () => {
  expect(tagTone('Design')).toBe(tagTone('design'));
});
