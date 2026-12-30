import React from 'react';
import { vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { DocProvider } from '@/context/DocContext';
import { OrdexaProvider } from '@/context/OrdexaContext';
import { TaskProvider } from '@/context/TaskContext';
import { WorkspaceProvider } from '@/context/WorkspaceContext';

export type Answer = { status: number; body?: unknown } | 'offline';

/** Answers by "METHOD /path". A list is used up in order, and its last answer repeats. */
export function mockApi(answers: Record<string, Answer | Answer[]>) {
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const key = `${init.method ?? 'GET'} ${new URL(url).pathname}`;
    if (key === 'GET /sanctum/csrf-cookie') {
      document.cookie = 'XSRF-TOKEN=fresh%3D';
      return new Response(null, { status: 204 });
    }
    const entry = answers[key];
    if (!entry) throw new Error(`Unexpected request: ${key}`);
    const answer = Array.isArray(entry) ? (entry.length > 1 ? entry.shift()! : entry[0]) : entry;
    if (answer === 'offline') throw new TypeError('Failed to fetch');
    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), { status: answer.status });
  });
  vi.stubGlobal('fetch', fetchMock);

  return {
    sent: (key: string) =>
      fetchMock.mock.calls
        .filter(([url, init]) => `${init?.method ?? 'GET'} ${new URL(url).pathname}` === key)
        .map(([, init]) => init!),
  };
}

export const ok = (data: unknown): Answer => ({ status: 200, body: { data } });

/** One page of the task list. */
export const taskPage = (tasks: unknown[], lastPage = 1): Answer => ({
  status: 200,
  body: { data: tasks, meta: { last_page: lastPage } },
});

export const apiTask = (id: number, key: string, changes: Record<string, unknown> = {}) => ({
  id,
  key,
  workspace_id: 1,
  project_id: 10,
  title: `Task ${id}`,
  description: null,
  status: 'todo',
  priority: 'Medium',
  kind: 'task',
  tags: [],
  assignee_id: null,
  due_date: null,
  ...changes,
});

export const apiInvitation = (id: number, changes: Record<string, unknown> = {}) => ({
  id,
  role: 'member',
  invited_by: 'Sam Reed',
  created_at: '2026-12-01T10:00:00Z',
  expires_at: '2026-12-08T10:00:00Z',
  ...changes,
});

export const SAM = ok({ id: 1, name: 'Sam Reed', email: 'sam@example.com', avatar_url: null, connections: [] });

export const apiWorkspace = (id: number, name: string, role = 'owner') => ({
  id,
  name,
  category: 'Professional',
  description: null,
  icon: 'rocket',
  tone: 'primary',
  role,
  projects_count: 1,
  members_count: 2,
});

export const apiProject = (id: number, workspaceId: number, name: string, prefix: string) => ({
  id,
  workspace_id: workspaceId,
  name,
  prefix,
  description: null,
  icon: 'rocket',
  tone: 'primary',
});

export const MEMBERS = [
  { id: 1, name: 'Sam Reed', email: 'sam@example.com', role: 'owner' },
  { id: 2, name: 'Olive Hart', email: 'olive@example.com', role: 'member' },
];

/** Sam is signed in, with the workspaces Agency (project Website) and Studio (project Posters). */
export const TWO_WORKSPACES: Record<string, Answer> = {
  'GET /api/user': SAM,
  'GET /api/workspaces': ok([apiWorkspace(1, 'Agency'), apiWorkspace(2, 'Studio', 'member')]),
  'GET /api/workspaces/1/projects': ok([apiProject(10, 1, 'Website', 'WEB')]),
  'GET /api/workspaces/1/members': ok(MEMBERS),
  'GET /api/workspaces/1/tasks': taskPage([]),
  'GET /api/workspaces/1/invitations': ok([]),
  'GET /api/workspaces/1/github': ok([]),
  'GET /api/workspaces/1/docs': ok([]),
  'GET /api/workspaces/2/docs': ok([]),
  'GET /api/workspaces/2/projects': ok([apiProject(20, 2, 'Posters', 'WEB')]),
  'GET /api/workspaces/2/members': ok([MEMBERS[0]]),
  'GET /api/workspaces/2/tasks': taskPage([]),
};

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <OrdexaProvider>
          <TaskProvider>
            <DocProvider>{children}</DocProvider>
          </TaskProvider>
        </OrdexaProvider>
      </WorkspaceProvider>
    </AuthProvider>
  );
}
