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
  TaskItem,
  TaskKind,
  TaskPriority,
  TaskStatus,
  ThemeMode,
  TimeEntry,
} from '@/types/ordexa';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaces } from '@/context/WorkspaceContext';

interface PersistedState {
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

// Version 1 held the sample workspaces. Nothing reads it any more.
const STORAGE_KEY = 'ordexa-app-state-v2';

const DEFAULT_STATE: PersistedState = {
  tasks: [],
  docs: [],
  activeDocId: '',
  timeEntries: [],
  calendarEvents: [],
  notifications: [],
  activities: [],
  timerSeconds: 0,
  timerRunning: false,
  timerProjectName: '',
  timerTaskTitle: '',
};

// Every list is limited to the active workspace.
interface OrdexaContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  density: InterfaceDensity;
  setDensity: (d: InterfaceDensity) => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;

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
  }) => void;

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

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const OrdexaContext = createContext<OrdexaContextValue | null>(null);

function nextTaskNumber(tasks: TaskItem[], prefix: string): number {
  const used = tasks.filter((t) => t.key.startsWith(`${prefix}-`)).map((t) => Number(t.key.slice(prefix.length + 1)));
  return Math.max(0, ...used) + 1;
}

export function OrdexaProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { activeWorkspace, projects } = useWorkspaces();
  const workspaceId = activeWorkspace?.id ?? '';
  const userId = user ? String(user.id) : '';
  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';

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
          setState((prev) => ({ ...prev, ...parsed }));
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

  const workspaceTasks = useMemo(
    () => state.tasks.filter((t) => t.workspaceId === workspaceId),
    [state.tasks, workspaceId]
  );

  const workspaceDocs = useMemo(
    () => state.docs.filter((d) => d.workspaceId === workspaceId),
    [state.docs, workspaceId]
  );

  const timeEntries = useMemo(
    () => state.timeEntries.filter((e) => e.workspaceId === workspaceId),
    [state.timeEntries, workspaceId]
  );

  const calendarEvents = useMemo(
    () => state.calendarEvents.filter((e) => e.workspaceId === workspaceId),
    [state.calendarEvents, workspaceId]
  );

  const notifications = useMemo(
    () => state.notifications.filter((n) => n.workspaceId === workspaceId),
    [state.notifications, workspaceId]
  );

  const activities = useMemo(
    () => state.activities.filter((a) => a.workspaceId === workspaceId),
    [state.activities, workspaceId]
  );

  const activeDoc = useMemo(
    () => workspaceDocs.find((d) => d.id === state.activeDocId) || workspaceDocs[0] || null,
    [workspaceDocs, state.activeDocId]
  );

  // Two workspaces can hold the same task key.
  const isTask = useCallback(
    (task: TaskItem, idOrKey: string) =>
      task.id === idOrKey || (task.key === idOrKey && task.workspaceId === workspaceId),
    [workspaceId]
  );

  const toggleTaskComplete = useCallback(
    (taskIdOrKey: string) => {
      let targetKey = taskIdOrKey;
      let becameDone = false;
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (isTask(task, taskIdOrKey)) {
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
    [isTask, showToast]
  );

  const updateTaskStatus = useCallback(
    (taskIdOrKey: string, status: TaskStatus) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          isTask(task, taskIdOrKey)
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
    [isTask, showToast]
  );

  const updateTaskPriority = useCallback((taskIdOrKey: string, priority: TaskPriority) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        isTask(task, taskIdOrKey) ? { ...task, priority } : task
      ),
    }));
  }, [isTask]);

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
          if (!isTask(task, taskIdOrKey)) return task;
          const nextProj = patch.projectId
            ? projects.find((p) => p.id === patch.projectId)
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
    [isTask, projects]
  );

  const updateTaskBlocks = useCallback((taskIdOrKey: string, blocks: DocBlock[]) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        isTask(task, taskIdOrKey)
          ? { ...task, blocks, updatedAtLabel: 'Edited just now' }
          : task
      ),
    }));
  }, [isTask]);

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
                authorId: userId,
                text: clean,
                timestamp: 'Just now',
              },
            ],
          };
        }),
      }));
      showToast('Comment added');
    },
    [userId, showToast]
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
      const project = projects.find((p) => p.id === input.projectId);
      if (!project) return;
      const key = `${project.prefix}-${nextTaskNumber(workspaceTasks, project.prefix)}`;
      const desc = input.description.trim() || 'Created from Ordexa quick capture.';
      const newTask: TaskItem = {
        id: `task-${Date.now()}`,
        key,
        title: input.title.trim(),
        subtitle: input.kind === 'bug' ? `Bug report · ${project.name}` : project.name,
        description: desc,
        workspaceId: workspaceId,
        projectId: project.id,
        projectName: project.name,
        projectShortName: project.name.split(' ').slice(0, 2).join(' '),
        projectTone: project.tone,
        status: 'todo',
        priority: input.priority,
        kind: input.kind,
        dueLabel: input.dueLabel || 'Today',
        dueDetail: input.dueLabel === 'Today' ? 'Today, 17:00' : input.dueLabel,
        dueToday: input.dueLabel.toLowerCase() === 'today',
        assigneeId: userId,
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
            workspaceId: workspaceId,
            actorId: userId,
            actionPrefix: input.kind === 'bug' ? `${firstName} logged bug` : `${firstName} created`,
            highlight: newTask.key,
            actionSuffix: `in ${newTask.projectName}`,
            highlightTone: 'primary',
            timeAgo: 'Just now',
          },
          ...prev.activities,
        ],
      }));
      showToast(`${input.kind === 'bug' ? 'Bug' : 'Task'} ${key} created!`);
    },
    [projects, workspaceTasks, workspaceId, userId, firstName, showToast]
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
        workspaceId: workspaceId,
        projectId: projects[0]?.id ?? '',
        docKind: kind,
        title: pageTitle,
        subtitle: isJournal ? 'Engineering log · Live notes' : 'Draft document',
        badgeText: isJournal ? 'Dev Journal · Dec 2026' : 'Draft Note · Live',
        linkedInfo: projects[0]?.name ?? '',
        icon: isJournal ? 'book' : 'article',
        authorId: userId,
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
    [workspaceDocs.length, workspaceId, projects, userId, showToast]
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
            ? 'Linked task:'
            : 'Start typing paragraph text...',
        calloutTitle: type === 'callout' ? 'Engineering note' : undefined,
        language: type === 'code' ? 'typescript' : undefined,
        embeddedTaskKey: type === 'task-embed' ? workspaceTasks[0]?.key : undefined,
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
        workspaceId,
        projectId: projects[0]?.id ?? '',
        projectName: projects[0]?.name ?? '',
        taskTitle: prev.timerTaskTitle,
        durationSeconds: Math.max(60, prev.timerSeconds),
        billable: true,
        dateLabel: 'Just now',
        tone: projects[0]?.tone ?? 'primary',
      };
      return {
        ...prev,
        timeEntries: [entry, ...prev.timeEntries],
        timerSeconds: 0,
        timerRunning: false,
      };
    });
    showToast('Time session logged!');
  }, [workspaceId, projects, showToast]);

  const addCalendarEvent = useCallback(
    (day: number, month: number, year: number, title: string, time: string) => {
      const clean = title.trim();
      if (!clean) return;
      const newEv: CalendarEvent = {
        id: `ev-${Date.now()}`,
        workspaceId: workspaceId,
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
    [workspaceId, showToast]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.workspaceId === workspaceId ? { ...n, unread: false } : n
      ),
    }));
    showToast('All inbox notifications marked read');
  }, [workspaceId, showToast]);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    }));
  }, []);

  const value: OrdexaContextValue = {
    theme,
    toggleTheme,
    density,
    setDensity,
    sidebarCollapsed,
    toggleSidebarCollapsed,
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
