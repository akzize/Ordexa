'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { fetchTasks } from '@/lib/tasks';
import type { Member, ProjectItem, TaskItem, WorkspaceCategory, WorkspaceItem, WorkspaceRole } from '@/types/ordexa';

const ACTIVE_WORKSPACE_KEY = 'ordexa-active-workspace';

const WORKSPACE_LOOKS: Record<WorkspaceCategory, Pick<WorkspaceItem, 'icon' | 'tone'>> = {
  Professional: { icon: 'rocket', tone: 'primary' },
  Freelance: { icon: 'briefcase', tone: 'sky' },
  Personal: { icon: 'terminal', tone: 'mint' },
};

// New projects take turns, so neighbours in the sidebar look different.
const PROJECT_LOOKS: Pick<ProjectItem, 'icon' | 'tone'>[] = [
  { icon: 'rocket', tone: 'primary' },
  { icon: 'globe', tone: 'sky' },
  { icon: 'terminal', tone: 'mint' },
  { icon: 'file', tone: 'amber' },
];

interface ApiWorkspace {
  id: number;
  name: string;
  category: WorkspaceCategory;
  description: string | null;
  icon: WorkspaceItem['icon'];
  tone: WorkspaceItem['tone'];
  role: WorkspaceRole;
  projects_count: number;
  members_count: number;
}

interface ApiProject {
  id: number;
  workspace_id: number;
  name: string;
  prefix: string;
  description: string | null;
  icon: ProjectItem['icon'];
  tone: ProjectItem['tone'];
}

interface ApiMember {
  id: number;
  name: string;
  email: string;
  role: WorkspaceRole;
}

function toWorkspace(workspace: ApiWorkspace): WorkspaceItem {
  return {
    id: String(workspace.id),
    name: workspace.name,
    category: workspace.category,
    description: workspace.description ?? '',
    icon: workspace.icon,
    tone: workspace.tone,
    role: workspace.role,
    projectsCount: workspace.projects_count,
    membersCount: workspace.members_count,
  };
}

function toProject(project: ApiProject): ProjectItem {
  return {
    id: String(project.id),
    workspaceId: String(project.workspace_id),
    name: project.name,
    prefix: project.prefix,
    description: project.description ?? '',
    icon: project.icon,
    tone: project.tone,
  };
}

function toMember(member: ApiMember): Member {
  return { id: String(member.id), name: member.name, email: member.email, role: member.role };
}

interface WorkspaceData {
  workspaces: WorkspaceItem[];
  /** Null only when the person has no workspaces. AuthGate then shows the workspace page. */
  activeWorkspace: WorkspaceItem | null;
  /** The projects and members of the active workspace. */
  projects: ProjectItem[];
  members: Member[];
  /** The tasks as they were when the workspace was loaded. Use `useTasks()` for the current ones. */
  initialTasks: TaskItem[];
}

const NO_DATA: WorkspaceData = { workspaces: [], activeWorkspace: null, projects: [], members: [], initialTasks: [] };

/** What was loaded, and for whom: after switching accounts, the previous person's data no longer counts. */
interface Loaded {
  userId: number | undefined;
  data: WorkspaceData | 'unavailable';
}

interface WorkspaceContextValue extends WorkspaceData {
  status: 'loading' | 'ready' | 'unavailable';
  memberName: (id: string) => string;
  /** Load everything again and open a workspace. When that fails, the status becomes `unavailable`. */
  reload: (workspaceId?: string) => Promise<void>;
  /** Throws an ApiError and stays in the current workspace when the other one can't be loaded. */
  switchWorkspace: (id: string) => Promise<void>;
  createWorkspace: (input: { name: string; category: WorkspaceCategory; description: string }) => Promise<void>;
  createProject: (input: { name: string; prefix: string; description: string }) => Promise<void>;
  /** Returns the link. It can't be shown again later. */
  createInvitation: (role: WorkspaceRole) => Promise<string>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

async function fetchWorkspaceData(preferredId: string | null): Promise<WorkspaceData> {
  const { data } = await api<{ data: ApiWorkspace[] }>('GET', '/api/workspaces');
  const workspaces = data.map(toWorkspace);
  const activeWorkspace = workspaces.find((w) => w.id === preferredId) ?? workspaces[0] ?? null;
  if (!activeWorkspace) return NO_DATA;

  const [projects, members, initialTasks] = await Promise.all([
    api<{ data: ApiProject[] }>('GET', `/api/workspaces/${activeWorkspace.id}/projects`),
    api<{ data: ApiMember[] }>('GET', `/api/workspaces/${activeWorkspace.id}/members`),
    fetchTasks(activeWorkspace.id),
  ]);
  return {
    workspaces,
    activeWorkspace,
    projects: projects.data.map(toProject),
    members: members.data.map(toMember),
    initialTasks,
  };
}

function readActiveWorkspaceId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_WORKSPACE_KEY);
  } catch {
    return null;
  }
}

function rememberActiveWorkspaceId(id: string) {
  try {
    localStorage.setItem(ACTIVE_WORKSPACE_KEY, id);
  } catch {
    // Ignore storage write errors
  }
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const latestRequest = useRef(0);

  // Signing in again starts from fresh data, also for the same person.
  if (userId === undefined && loaded !== null) setLoaded(null);

  /** Nothing changes until everything has arrived. Only the latest request counts. */
  const load = useCallback(
    async (preferredId: string | null) => {
      const request = ++latestRequest.current;
      try {
        const data = await fetchWorkspaceData(preferredId);
        if (request !== latestRequest.current) return;
        if (data.activeWorkspace) rememberActiveWorkspaceId(data.activeWorkspace.id);
        setLoaded({ userId, data });
      } catch (error) {
        if (request === latestRequest.current) throw error;
      }
    },
    [userId]
  );

  const reload = useCallback(
    (workspaceId?: string) =>
      load(workspaceId ?? readActiveWorkspaceId()).catch(() => setLoaded({ userId, data: 'unavailable' })),
    [load, userId]
  );

  useEffect(() => {
    if (userId === undefined) return;
    void Promise.resolve().then(() => reload());
  }, [userId, reload]);

  const current = userId !== undefined && loaded?.userId === userId ? loaded.data : null;
  const data = current === null || current === 'unavailable' ? NO_DATA : current;
  const status = current === null ? 'loading' : current === 'unavailable' ? 'unavailable' : 'ready';
  const activeId = data.activeWorkspace?.id;
  const projectCount = data.projects.length;

  const createWorkspace = useCallback<WorkspaceContextValue['createWorkspace']>(
    async (input) => {
      const created = await api<{ data: ApiWorkspace }>('POST', '/api/workspaces', {
        ...input,
        ...WORKSPACE_LOOKS[input.category],
      });
      await reload(String(created.data.id));
    },
    [reload]
  );

  const createProject = useCallback<WorkspaceContextValue['createProject']>(
    async (input) => {
      const created = await api<{ data: ApiProject }>('POST', `/api/workspaces/${activeId}/projects`, {
        ...input,
        ...PROJECT_LOOKS[projectCount % PROJECT_LOOKS.length],
      });
      const project = toProject(created.data);
      setLoaded((previous) => {
        if (!previous || previous.data === 'unavailable') return previous;
        const { data } = previous;
        if (data.activeWorkspace?.id !== project.workspaceId) return previous;
        return {
          ...previous,
          data: {
            ...data,
            projects: [...data.projects, project].sort((a, b) => a.name.localeCompare(b.name)),
            workspaces: data.workspaces.map((w) =>
              w.id === project.workspaceId ? { ...w, projectsCount: w.projectsCount + 1 } : w
            ),
          },
        };
      });
    },
    [activeId, projectCount]
  );

  const createInvitation = useCallback<WorkspaceContextValue['createInvitation']>(
    async (role) => {
      const { url } = await api<{ url: string }>('POST', `/api/workspaces/${activeId}/invitations`, { role });
      return url;
    },
    [activeId]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      ...data,
      status,
      memberName: (id) => data.members.find((m) => m.id === id)?.name ?? 'Former member',
      reload,
      switchWorkspace: load,
      createWorkspace,
      createProject,
      createInvitation,
    }),
    [data, status, reload, load, createWorkspace, createProject, createInvitation]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspaces(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspaces must be used within a WorkspaceProvider');
  return context;
}
