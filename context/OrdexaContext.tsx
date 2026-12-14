'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityItem,
  CalendarEvent,
  DocBlock,
  DocBlockType,
  DocPage,
  InterfaceDensity,
  NotificationItem,
  ProjectItem,
  TaskItem,
  TaskKind,
  TaskPriority,
  TaskStatus,
  ThemeMode,
  TimeEntry,
  WorkspaceCategory,
  WorkspaceItem,
} from '@/types/ordexa';
import {
  INITIAL_ACTIVITY,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_DOCS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_TIME_ENTRIES,
  INITIAL_WORKSPACES,
} from '@/lib/seed-data';

interface PersistedState {
  activeWorkspaceId: string;
  workspaces: WorkspaceItem[];
  projects: ProjectItem[];
  tasks: TaskItem[];
  docs: DocPage[];
  activeDocId: string;
  timeEntries: TimeEntry[];
  calendarEvents: CalendarEvent[];
  notifications: NotificationItem[];
  activities: ActivityItem[];
  timerSeconds: number;
  timerRunning: boolean;
  timerProjectName: string;
  timerTaskTitle: string;
}

const STORAGE_KEY = 'ordexa-app-state-v1';

const DEFAULT_STATE: PersistedState = {
  activeWorkspaceId: 'ws-acme',
  workspaces: INITIAL_WORKSPACES,
  projects: INITIAL_PROJECTS,
  tasks: INITIAL_TASKS,
  docs: INITIAL_DOCS,
  activeDocId: 'doc-auth-rfc',
  timeEntries: INITIAL_TIME_ENTRIES,
  calendarEvents: INITIAL_CALENDAR_EVENTS,
  notifications: INITIAL_NOTIFICATIONS,
  activities: INITIAL_ACTIVITY,
  timerSeconds: 1 * 3600 + 24 * 60 + 18, // 01:24:18
  timerRunning: true,
  timerProjectName: 'Active · Core v2',
  timerTaskTitle: 'Auth middleware refactor',
};

// Notifications and activity saved before they had a workspaceId came from the demo workspace.
function withWorkspaceId<T extends { workspaceId: string }>(items: T[]): T[] {
  return items.map((item) => (item.workspaceId ? item : { ...item, workspaceId: 'ws-acme' }));
}

// timeEntries, calendarEvents, notifications and activities are limited to the active workspace.
interface OrdexaContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  density: InterfaceDensity;
  setDensity: (d: InterfaceDensity) => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;

  workspaces: WorkspaceItem[];
  activeWorkspace: WorkspaceItem;
  switchWorkspace: (id: string) => void;
  createWorkspace: (name: string, category: WorkspaceCategory, description?: string) => WorkspaceItem;
  joinWorkspaceByCode: (code: string) => boolean;

  projects: ProjectItem[];
  workspaceProjects: ProjectItem[];
  createProject: (input: { name: string; category: WorkspaceCategory; description: string }) => void;

  tasks: TaskItem[];
  workspaceTasks: TaskItem[];
  toggleTaskComplete: (taskIdOrKey: string) => void;
  updateTaskStatus: (taskIdOrKey: string, status: TaskStatus) => void;
  updateTaskPriority: (taskIdOrKey: string, priority: TaskPriority) => void;
  updateTaskMeta: (
    taskIdOrKey: string,
    patch: Partial<
      Pick<
        TaskItem,
        | 'title'
        | 'subtitle'
        | 'description'
        | 'priority'
        | 'status'
        | 'assigneeId'
        | 'projectId'
        | 'kind'
        | 'dueLabel'
        | 'dueDetail'
        | 'dueToday'
      >
    >
  ) => void;
  updateTaskBlocks: (taskIdOrKey: string, blocks: DocBlock[]) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addTaskSubtask: (taskId: string, title: string) => void;
  addTaskComment: (taskId: string, text: string) => void;
  createTask: (input: {
    title: string;
    description: string;
    projectId: string;
    priority: TaskPriority;
    kind: TaskKind;
    dueLabel: string;
  }) => TaskItem;

  docs: DocPage[];
  workspaceDocs: DocPage[];
  activeDoc: DocPage | null;
  setActiveDocId: (id: string) => void;
  createDocPage: (title?: string, kind?: 'doc' | 'journal') => DocPage;
  updateDocTitle: (docId: string, title: string) => void;
  updateDocMeta: (docId: string, patch: Partial<Pick<DocPage, 'subtitle' | 'badgeText' | 'linkedInfo'>>) => void;
  updateDocBlocks: (docId: string, blocks: DocBlock[]) => void;
  updateDocBlock: (docId: string, blockId: string, patch: Partial<DocBlock>) => void;
  addDocBlock: (docId: string, type: DocBlockType, afterBlockId?: string) => void;
  deleteDocBlock: (docId: string, blockId: string) => void;
  toggleDocChecklistItem: (docId: string, blockId: string, itemId: string) => void;
  addDocChecklistItem: (docId: string, blockId: string, text: string) => void;

  timeEntries: TimeEntry[];
  timerSeconds: number;
  timerRunning: boolean;
  timerProjectName: string;
  timerTaskTitle: string;
  toggleTimer: () => void;
  logTimerSession: () => void;

  calendarEvents: CalendarEvent[];
  addCalendarEvent: (day: number, month: number, year: number, title: string, time: string) => void;

  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  activities: ActivityItem[];

  selectedTaskKey: string | null;
  openTaskDrawer: (taskKey: string) => void;
  closeTaskDrawer: () => void;

  commandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;

  createTaskModalOpen: boolean;
  createTaskModalDefaultKind: TaskKind;
  openCreateTaskModal: (kind?: TaskKind) => void;
  closeCreateTaskModal: () => void;

  createProjectModalOpen: boolean;
  openCreateProjectModal: () => void;
  closeCreateProjectModal: () => void;

  settingsModalOpen: boolean;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
  resetDemoData: () => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const OrdexaContext = createContext<OrdexaContextValue | null>(null);

export function OrdexaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>('light');
  const [density, setDensityState] = useState<InterfaceDensity>('comfortable');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [selectedTaskKey, setSelectedTaskKey] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [createTaskModalOpen, setCreateTaskModalOpen] = useState(false);
  const [createTaskModalDefaultKind, setCreateTaskModalDefaultKind] = useState<TaskKind>('task');
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  // Hydrate from localStorage on mount
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedState = localStorage.getItem(STORAGE_KEY);
        if (savedState) {
          const parsed = JSON.parse(savedState) as Partial<PersistedState>;
          setState((prev) => {
            const merged = { ...prev, ...parsed };
            return {
              ...merged,
              notifications: withWorkspaceId(merged.notifications),
              activities: withWorkspaceId(merged.activities),
            };
          });
        }
        const savedTheme = localStorage.getItem('ordexa-theme');
        if (savedTheme === 'dark') {
          setTheme('dark');
          document.documentElement.classList.add('dark');
        } else {
          setTheme('light');
          document.documentElement.classList.remove('dark');
        }
        const savedDensity = localStorage.getItem('ordexa-density');
        if (savedDensity === 'compact') {
          setDensityState('compact');
          document.body.classList.add('density-compact');
        }
      } catch {
        // Ignore storage access errors
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }
  }, [state, hydrated]);

  // Live ticking timer
  useEffect(() => {
    if (!state.timerRunning) return;
    const interval = setInterval(() => {
      setState((prev) => ({ ...prev, timerSeconds: prev.timerSeconds + 1 }));
    }, 1000);
    return () => clearInterval(interval);
  }, [state.timerRunning]);

  // Global keyboard shortcuts (Cmd+K, Cmd+T, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const activeTag = (document.activeElement?.tagName || '').toLowerCase();
        const isCodeBlock = document.activeElement?.getAttribute('data-code-editor') === 'true';
        if (isCodeBlock && activeTag === 'textarea') {
          return;
        }
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setSelectedTaskKey(null);
        setCreateTaskModalOpen(false);
        setCreateProjectModalOpen(false);
        setSettingsModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('ordexa-theme', next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const setDensity = useCallback((next: InterfaceDensity) => {
    setDensityState(next);
    if (next === 'compact') {
      document.body.classList.add('density-compact');
    } else {
      document.body.classList.remove('density-compact');
    }
    try {
      localStorage.setItem('ordexa-density', next);
    } catch {
      // Ignore
    }
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const activeWorkspace = useMemo(
    () => state.workspaces.find((w) => w.id === state.activeWorkspaceId) || state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId]
  );

  const switchWorkspace = useCallback(
    (id: string) => {
      setState((prev) => {
        const ws = prev.workspaces.find((w) => w.id === id);
        if (!ws) return prev;
        const wsDocs = prev.docs.filter((d) => d.workspaceId === id);
        return {
          ...prev,
          activeWorkspaceId: id,
          activeDocId: wsDocs[0]?.id || prev.activeDocId,
        };
      });
      const ws = state.workspaces.find((w) => w.id === id);
      if (ws) showToast(`Switched to ${ws.name}`);
    },
    [state.workspaces, showToast]
  );

  const createWorkspace = useCallback(
    (name: string, category: WorkspaceCategory, description?: string) => {
      const cleanName = name.trim() || 'Untitled Workspace';
      const tone = category === 'Professional' ? 'primary' : category === 'Freelance' ? 'sky' : 'mint';
      const statusTone = category === 'Professional' ? 'mint' : category === 'Freelance' ? 'sky' : 'amber';
      const icon = category === 'Professional' ? 'rocket' : category === 'Freelance' ? 'briefcase' : 'terminal';
      const id = `ws-${Date.now()}`;
      const newWs: WorkspaceItem = {
        id,
        name: cleanName,
        category,
        projectsCount: 1,
        statusLabel: category === 'Professional' ? 'Active now' : category,
        statusTone,
        lastActiveLabel: `${category} · Just created`,
        description:
          description?.trim() ||
          `Dedicated ${category.toLowerCase()} workspace for sprint tasks, time logs, and technical docs.`,
        icon,
        tone,
        memberIds: ['maya'],
        inviteCode: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      };
      const starterProject: ProjectItem = {
        id: `proj-${Date.now()}`,
        workspaceId: id,
        name: `${cleanName} Core`,
        category,
        statusLabel: 'On track',
        statusTone: 'mint',
        description: 'Initial workspace project for planning tasks and documentation.',
        milestoneLabel: 'Sprint 1',
        progress: 25,
        icon: 'rocket',
        tone,
        memberIds: ['maya'],
        githubRepo: `ordexa/${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        openTasksCount: 1,
        openBugsCount: 0,
      };
      const starterDoc: DocPage = {
        id: `doc-${Date.now()}`,
        workspaceId: id,
        projectId: starterProject.id,
        title: `${cleanName} — Kickoff Notes`,
        subtitle: 'Workspace overview & goals',
        badgeText: 'Workspace Doc · Active',
        linkedInfo: starterProject.name,
        icon: 'article',
        authorId: 'maya',
        updatedAtLabel: 'Edited just now',
        blocks: [
          { id: `b-${Date.now()}-1`, type: 'heading2', content: '1. Workspace Goals' },
          {
            id: `b-${Date.now()}-2`,
            type: 'paragraph',
            content: 'Use BlockNote slash commands ("/ Insert block") to structure architecture RFCs, checklists, and snippets.',
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        workspaces: [...prev.workspaces, newWs],
        projects: [...prev.projects, starterProject],
        docs: [...prev.docs, starterDoc],
        activeWorkspaceId: id,
        activeDocId: starterDoc.id,
      }));
      showToast(`Created ${cleanName}!`);
      return newWs;
    },
    [showToast]
  );

  const joinWorkspaceByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      const found = state.workspaces.find((w) => w.inviteCode.toUpperCase() === normalized);
      if (found) {
        switchWorkspace(found.id);
        return true;
      }
      if (normalized.length >= 4) {
        createWorkspace(`Team ${normalized}`, 'Professional', 'Joined via workspace invite code.');
        return true;
      }
      return false;
    },
    [state.workspaces, switchWorkspace, createWorkspace]
  );

  const workspaceProjects = useMemo(
    () => state.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [state.projects, activeWorkspace.id]
  );

  const workspaceTasks = useMemo(
    () => state.tasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [state.tasks, activeWorkspace.id]
  );

  const workspaceDocs = useMemo(
    () => state.docs.filter((d) => d.workspaceId === activeWorkspace.id),
    [state.docs, activeWorkspace.id]
  );

  const timeEntries = useMemo(
    () => state.timeEntries.filter((e) => e.workspaceId === activeWorkspace.id),
    [state.timeEntries, activeWorkspace.id]
  );

  const calendarEvents = useMemo(
    () => state.calendarEvents.filter((e) => e.workspaceId === activeWorkspace.id),
    [state.calendarEvents, activeWorkspace.id]
  );

  const notifications = useMemo(
    () => state.notifications.filter((n) => n.workspaceId === activeWorkspace.id),
    [state.notifications, activeWorkspace.id]
  );

  const activities = useMemo(
    () => state.activities.filter((a) => a.workspaceId === activeWorkspace.id),
    [state.activities, activeWorkspace.id]
  );

  const activeDoc = useMemo(
    () => workspaceDocs.find((d) => d.id === state.activeDocId) || workspaceDocs[0] || null,
    [workspaceDocs, state.activeDocId]
  );

  const createProject = useCallback(
    (input: { name: string; category: WorkspaceCategory; description: string }) => {
      const newProj: ProjectItem = {
        id: `proj-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        name: input.name.trim(),
        category: input.category,
        statusLabel: 'On track',
        statusTone: 'mint',
        description: input.description.trim() || 'Active workspace initiative.',
        milestoneLabel: 'Sprint 1',
        progress: 15,
        icon: input.category === 'Professional' ? 'rocket' : input.category === 'Freelance' ? 'globe' : 'terminal',
        tone: input.category === 'Professional' ? 'primary' : input.category === 'Freelance' ? 'sky' : 'mint',
        memberIds: ['maya'],
        githubRepo: `ordexa/${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        openTasksCount: 0,
        openBugsCount: 0,
      };
      setState((prev) => ({
        ...prev,
        projects: [newProj, ...prev.projects],
        activities: [
          {
            id: `act-${Date.now()}`,
            workspaceId: activeWorkspace.id,
            actorId: 'maya',
            actionPrefix: 'Maya created project',
            highlight: newProj.name,
            actionSuffix: '',
            highlightTone: 'primary',
            timeAgo: 'Just now',
          },
          ...prev.activities,
        ],
      }));
      showToast(`Created project ${newProj.name}`);
    },
    [activeWorkspace.id, showToast]
  );

  const toggleTaskComplete = useCallback(
    (taskIdOrKey: string) => {
      let targetKey = taskIdOrKey;
      let becameDone = false;
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id === taskIdOrKey || task.key === taskIdOrKey) {
            targetKey = task.key;
            const nextCompleted = !task.completed;
            becameDone = nextCompleted;
            return {
              ...task,
              completed: nextCompleted,
              status: nextCompleted ? 'done' : 'in-progress',
            };
          }
          return task;
        }),
      }));
      showToast(becameDone ? `Completed ${targetKey}!` : `Reopened ${targetKey}`);
    },
    [showToast]
  );

  const updateTaskStatus = useCallback(
    (taskIdOrKey: string, status: TaskStatus) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskIdOrKey || task.key === taskIdOrKey
            ? { ...task, status, completed: status === 'done' }
            : task
        ),
      }));
      const labels: Record<TaskStatus, string> = {
        todo: 'Todo',
        'in-progress': 'In progress',
        'in-review': 'In review',
        done: 'Done',
      };
      showToast(`Moved to ${labels[status]}`);
    },
    [showToast]
  );

  const updateTaskPriority = useCallback((taskIdOrKey: string, priority: TaskPriority) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskIdOrKey || task.key === taskIdOrKey ? { ...task, priority } : task
      ),
    }));
  }, []);

  const updateTaskMeta = useCallback(
    (
      taskIdOrKey: string,
      patch: Partial<
        Pick<
          TaskItem,
          | 'title'
          | 'subtitle'
          | 'description'
          | 'priority'
          | 'status'
          | 'assigneeId'
          | 'projectId'
          | 'kind'
          | 'dueLabel'
          | 'dueDetail'
          | 'dueToday'
        >
      >
    ) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskIdOrKey && task.key !== taskIdOrKey) return task;
          const nextProj = patch.projectId
            ? prev.projects.find((p) => p.id === patch.projectId)
            : undefined;
          const nextStatus = patch.status ?? task.status;
          return {
            ...task,
            ...patch,
            completed: nextStatus === 'done',
            updatedAtLabel: 'Edited just now',
            ...(nextProj
              ? {
                  projectName: nextProj.name,
                  projectShortName: nextProj.name.split(' ').slice(0, 2).join(' '),
                  projectTone: nextProj.tone,
                }
              : {}),
          };
        }),
      }));
    },
    []
  );

  const updateTaskBlocks = useCallback((taskIdOrKey: string, blocks: DocBlock[]) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskIdOrKey || task.key === taskIdOrKey
          ? { ...task, blocks, updatedAtLabel: 'Edited just now' }
          : task
      ),
    }));
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const subtasks = task.subtasks.map((st) => (st.id === subtaskId ? { ...st, done: !st.done } : st));
        return { ...task, subtasks };
      }),
    }));
  }, []);

  const addTaskSubtask = useCallback((taskId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        return {
          ...task,
          subtasks: [...task.subtasks, { id: `st-${Date.now()}`, title: clean, done: false }],
          updatedAtLabel: 'Edited just now',
        };
      }),
    }));
  }, []);

  const addTaskComment = useCallback(
    (taskId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          return {
            ...task,
            comments: [
              ...task.comments,
              {
                id: `c-${Date.now()}`,
                authorId: 'maya',
                text: clean,
                timestamp: 'Just now',
              },
            ],
          };
        }),
      }));
      showToast('Comment added');
    },
    [showToast]
  );

  const createTask = useCallback(
    (input: {
      title: string;
      description: string;
      projectId: string;
      priority: TaskPriority;
      kind: TaskKind;
      dueLabel: string;
    }) => {
      const project = state.projects.find((p) => p.id === input.projectId) || workspaceProjects[0];
      const prefix = project?.name.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X') || 'ORD';
      const num = Math.floor(260 + Math.random() * 120);
      const key = `${prefix}-${num}`;
      const desc = input.description.trim() || 'Created from Ordexa quick capture.';
      const newTask: TaskItem = {
        id: `task-${Date.now()}`,
        key,
        title: input.title.trim(),
        subtitle: input.kind === 'bug' ? `Bug report · ${project?.name}` : `Sprint 14 · ${project?.name}`,
        description: desc,
        workspaceId: activeWorkspace.id,
        projectId: project?.id || 'proj-core',
        projectName: project?.name || 'Ordexa Core v2',
        projectShortName: project?.name.split(' ').slice(0, 2).join(' ') || 'Ordexa Core v2',
        projectTone: project?.tone || 'primary',
        status: 'todo',
        priority: input.priority,
        kind: input.kind,
        dueLabel: input.dueLabel || 'Today',
        dueDetail: input.dueLabel === 'Today' ? 'Today, 17:00' : input.dueLabel,
        dueToday: input.dueLabel.toLowerCase() === 'today',
        assigneeId: 'maya',
        completed: false,
        subtasks: [],
        comments: [],
        updatedAtLabel: 'Edited just now',
        blocks: [
          {
            id: `tb-${Date.now()}-1`,
            type: 'paragraph',
            content: desc,
          },
          {
            id: `tb-${Date.now()}-2`,
            type: 'paragraph',
            content: '',
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activities: [
          {
            id: `act-${Date.now()}`,
            workspaceId: activeWorkspace.id,
            actorId: 'maya',
            actionPrefix: input.kind === 'bug' ? 'Maya logged bug' : 'Maya created',
            highlight: newTask.key,
            actionSuffix: `in ${newTask.projectName}`,
            highlightTone: 'primary',
            timeAgo: 'Just now',
          },
          ...prev.activities,
        ],
      }));
      showToast(`${input.kind === 'bug' ? 'Bug' : 'Task'} ${key} created!`);
      return newTask;
    },
    [state.projects, workspaceProjects, activeWorkspace.id, showToast]
  );

  const setActiveDocId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeDocId: id }));
  }, []);

  const createDocPage = useCallback(
    (title?: string, kind: 'doc' | 'journal' = 'doc') => {
      const isJournal = kind === 'journal';
      const pageTitle =
        title?.trim() ||
        (isJournal ? `Dev Journal · Dec ${new Date().getDate()}` : `Untitled RFC ${workspaceDocs.length + 1}`);
      const newDoc: DocPage = {
        id: `doc-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        projectId: workspaceProjects[0]?.id || 'proj-core',
        docKind: kind,
        title: pageTitle,
        subtitle: isJournal ? 'Engineering log · Live notes' : 'Draft document · BlockNote canvas',
        badgeText: isJournal ? 'Dev Journal · Dec 2026' : 'Draft Note · Live',
        linkedInfo: workspaceProjects[0]?.name || 'Ordexa Core v2',
        icon: isJournal ? 'book' : 'article',
        authorId: 'maya',
        updatedAtLabel: 'Edited just now',
        blocks: [
          {
            id: `blk-${Date.now()}-1`,
            type: 'heading2',
            content: isJournal ? 'Today’s Engineering Notes' : '1. Context & Problem Statement',
          },
          {
            id: `blk-${Date.now()}-2`,
            type: 'paragraph',
            content: '',
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        docs: [newDoc, ...prev.docs],
        activeDocId: newDoc.id,
      }));
      showToast(`Created ${isJournal ? 'journal entry' : 'page'} "${pageTitle}"`);
      return newDoc;
    },
    [workspaceDocs.length, activeWorkspace.id, workspaceProjects, showToast]
  );

  const updateDocTitle = useCallback((docId: string, title: string) => {
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) =>
        d.id === docId ? { ...d, title, updatedAtLabel: 'Edited just now' } : d
      ),
    }));
  }, []);

  const updateDocMeta = useCallback(
    (docId: string, patch: Partial<Pick<DocPage, 'subtitle' | 'badgeText' | 'linkedInfo'>>) => {
      setState((prev) => ({
        ...prev,
        docs: prev.docs.map((d) =>
          d.id === docId ? { ...d, ...patch, updatedAtLabel: 'Edited just now' } : d
        ),
      }));
    },
    []
  );

  const updateDocBlocks = useCallback((docId: string, blocks: DocBlock[]) => {
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) =>
        d.id === docId ? { ...d, blocks, updatedAtLabel: 'Edited just now' } : d
      ),
    }));
  }, []);

  const updateDocBlock = useCallback((docId: string, blockId: string, patch: Partial<DocBlock>) => {
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== docId) return d;
        return {
          ...d,
          updatedAtLabel: 'Edited just now',
          blocks: d.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
        };
      }),
    }));
  }, []);

  const addDocBlock = useCallback(
    (docId: string, type: DocBlockType, afterBlockId?: string) => {
      const newBlock: DocBlock = {
        id: `blk-${Date.now()}`,
        type,
        content:
          type === 'heading1'
            ? 'New Section Title'
            : type === 'heading2'
            ? 'New Subsection'
            : type === 'callout'
            ? 'Highlight key architecture decisions or deployment notes here.'
            : type === 'code'
            ? `export function handler() {\n  return { ok: true };\n}`
            : type === 'task-embed'
            ? 'Linked sprint deliverable:'
            : 'Start typing paragraph text...',
        calloutTitle: type === 'callout' ? 'Engineering note' : undefined,
        language: type === 'code' ? 'typescript' : undefined,
        embeddedTaskKey: type === 'task-embed' ? workspaceTasks[0]?.key || 'ORD-251' : undefined,
        checklistItems:
          type === 'checklist'
            ? [
                { id: `chk-${Date.now()}-1`, text: 'Review implementation checklist', checked: false },
                { id: `chk-${Date.now()}-2`, text: 'Verify test coverage before merge', checked: false },
              ]
            : undefined,
      };
      setState((prev) => ({
        ...prev,
        docs: prev.docs.map((d) => {
          if (d.id !== docId) return d;
          if (!afterBlockId) {
            return { ...d, updatedAtLabel: 'Edited just now', blocks: [...d.blocks, newBlock] };
          }
          const idx = d.blocks.findIndex((b) => b.id === afterBlockId);
          const nextBlocks = [...d.blocks];
          nextBlocks.splice(idx >= 0 ? idx + 1 : nextBlocks.length, 0, newBlock);
          return { ...d, updatedAtLabel: 'Edited just now', blocks: nextBlocks };
        }),
      }));
      const names: Record<DocBlockType, string> = {
        heading1: 'Heading 1',
        heading2: 'Heading 2',
        paragraph: 'Paragraph',
        bullet: 'Bulleted List',
        checklist: 'Checklist',
        callout: 'Callout',
        quote: 'Quote',
        code: 'Code Block',
        divider: 'Divider',
        'task-embed': 'Embedded Task',
      };
      showToast(`Inserted ${names[type]}`);
    },
    [workspaceTasks, showToast]
  );

  const deleteDocBlock = useCallback((docId: string, blockId: string) => {
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== docId) return d;
        return {
          ...d,
          updatedAtLabel: 'Edited just now',
          blocks: d.blocks.filter((b) => b.id !== blockId),
        };
      }),
    }));
  }, []);

  const toggleDocChecklistItem = useCallback((docId: string, blockId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== docId) return d;
        return {
          ...d,
          updatedAtLabel: 'Edited just now',
          blocks: d.blocks.map((b) => {
            if (b.id !== blockId || !b.checklistItems) return b;
            return {
              ...b,
              checklistItems: b.checklistItems.map((item) =>
                item.id === itemId ? { ...item, checked: !item.checked } : item
              ),
            };
          }),
        };
      }),
    }));
  }, []);

  const addDocChecklistItem = useCallback((docId: string, blockId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== docId) return d;
        return {
          ...d,
          updatedAtLabel: 'Edited just now',
          blocks: d.blocks.map((b) => {
            if (b.id !== blockId) return b;
            return {
              ...b,
              checklistItems: [
                ...(b.checklistItems || []),
                { id: `chk-${Date.now()}`, text: clean, checked: false },
              ],
            };
          }),
        };
      }),
    }));
  }, []);

  const toggleTimer = useCallback(() => {
    setState((prev) => {
      const nextRunning = !prev.timerRunning;
      showToast(nextRunning ? 'Timer resumed' : 'Timer paused');
      return { ...prev, timerRunning: nextRunning };
    });
  }, [showToast]);

  const logTimerSession = useCallback(() => {
    setState((prev) => {
      const entry: TimeEntry = {
        id: `te-${Date.now()}`,
        workspaceId: prev.activeWorkspaceId,
        projectId: 'proj-core',
        projectName: 'Ordexa Core v2',
        taskTitle: prev.timerTaskTitle,
        durationSeconds: Math.max(60, prev.timerSeconds),
        billable: true,
        dateLabel: 'Just now',
        tone: 'primary',
      };
      return {
        ...prev,
        timeEntries: [entry, ...prev.timeEntries],
        timerSeconds: 0,
        timerRunning: false,
      };
    });
    showToast('Time session logged!');
  }, [showToast]);

  const addCalendarEvent = useCallback(
    (day: number, month: number, year: number, title: string, time: string) => {
      const clean = title.trim();
      if (!clean) return;
      const newEv: CalendarEvent = {
        id: `ev-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        day,
        month,
        year,
        title: clean,
        time: time || '10:00',
        tone: 'primary',
      };
      setState((prev) => ({
        ...prev,
        calendarEvents: [...prev.calendarEvents, newEv],
      }));
      showToast(`Scheduled "${clean}"`);
    },
    [activeWorkspace.id, showToast]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.workspaceId === prev.activeWorkspaceId ? { ...n, unread: false } : n
      ),
    }));
    showToast('All inbox notifications marked read');
  }, [showToast]);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    showToast('Workspace demo data restored');
  }, [showToast]);

  const value: OrdexaContextValue = {
    theme,
    toggleTheme,
    density,
    setDensity,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    workspaces: state.workspaces,
    activeWorkspace,
    switchWorkspace,
    createWorkspace,
    joinWorkspaceByCode,
    projects: state.projects,
    workspaceProjects,
    createProject,
    tasks: state.tasks,
    workspaceTasks,
    toggleTaskComplete,
    updateTaskStatus,
    updateTaskPriority,
    updateTaskMeta,
    updateTaskBlocks,
    toggleSubtask,
    addTaskSubtask,
    addTaskComment,
    createTask,
    docs: state.docs,
    workspaceDocs,
    activeDoc,
    setActiveDocId,
    createDocPage,
    updateDocTitle,
    updateDocMeta,
    updateDocBlocks,
    updateDocBlock,
    addDocBlock,
    deleteDocBlock,
    toggleDocChecklistItem,
    addDocChecklistItem,
    timeEntries,
    timerSeconds: state.timerSeconds,
    timerRunning: state.timerRunning,
    timerProjectName: state.timerProjectName,
    timerTaskTitle: state.timerTaskTitle,
    toggleTimer,
    logTimerSession,
    calendarEvents,
    addCalendarEvent,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    activities,
    selectedTaskKey,
    openTaskDrawer: (key) => setSelectedTaskKey(key),
    closeTaskDrawer: () => setSelectedTaskKey(null),
    commandPaletteOpen,
    openCommandPalette: () => setCommandPaletteOpen(true),
    closeCommandPalette: () => setCommandPaletteOpen(false),
    createTaskModalOpen,
    createTaskModalDefaultKind,
    openCreateTaskModal: (kind = 'task') => {
      setCreateTaskModalDefaultKind(kind);
      setCreateTaskModalOpen(true);
    },
    closeCreateTaskModal: () => setCreateTaskModalOpen(false),
    createProjectModalOpen,
    openCreateProjectModal: () => setCreateProjectModalOpen(true),
    closeCreateProjectModal: () => setCreateProjectModalOpen(false),
    settingsModalOpen,
    openSettingsModal: () => setSettingsModalOpen(true),
    closeSettingsModal: () => setSettingsModalOpen(false),
    resetDemoData,
    toastMessage,
    showToast,
  };

  return <OrdexaContext.Provider value={value}>{children}</OrdexaContext.Provider>;
}

export function useOrdexa() {
  const ctx = useContext(OrdexaContext);
  if (!ctx) throw new Error('useOrdexa must be used inside OrdexaProvider');
  return ctx;
}
