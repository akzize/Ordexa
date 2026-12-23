'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityItem,
  CalendarEvent,
  InterfaceDensity,
  NotificationItem,
  TaskKind,
  ThemeMode,
  TimeEntry,
} from '@/types/ordexa';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { getT } from '@/lib/i18n';

interface PersistedState {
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
// Version 2 can still hold `tasks` and `docs` lists from before they moved to the API. They are kept, but not used.
const STORAGE_KEY = 'ordexa-app-state-v2';

const DEFAULT_STATE: PersistedState = {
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
  addActivity: (activity: Pick<ActivityItem, 'actionPrefix' | 'highlight' | 'actionSuffix'>) => void;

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

export function OrdexaProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { activeWorkspace, projects } = useWorkspaces();
  const workspaceId = activeWorkspace?.id ?? '';
  const userId = user ? String(user.id) : '';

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

  // Global keyboard shortcuts (Ctrl/Cmd+K, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (e.defaultPrevented || e.repeat) return;
        const activeTag = (document.activeElement?.tagName || '').toLowerCase();
        const isCodeBlock = document.activeElement?.getAttribute('data-code-editor') === 'true';
        if (isCodeBlock && activeTag === 'textarea') {
          return;
        }
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape' && !e.defaultPrevented) {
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

  const addActivity = useCallback<OrdexaContextValue['addActivity']>(
    (activity) => {
      const newActivity: ActivityItem = {
        ...activity,
        id: `act-${Date.now()}`,
        workspaceId,
        actorId: userId,
        highlightTone: 'primary',
        timeAgo: 'Just now',
      };
      setState((prev) => ({ ...prev, activities: [newActivity, ...prev.activities] }));
    },
    [workspaceId, userId]
  );

  const toggleTimer = useCallback(() => {
    setState((prev) => {
      const nextRunning = !prev.timerRunning;
      showToast(getT()(nextRunning ? 'Timer resumed' : 'Timer paused'));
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
    showToast(getT()('Time session logged!'));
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
      showToast(getT()('Scheduled “{title}”', { title: clean }));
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
    showToast(getT()('All inbox notifications marked read'));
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
    addActivity,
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
