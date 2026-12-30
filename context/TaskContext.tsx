'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { api, ApiError, errorMessage, isGone } from '@/lib/api';
import { getT } from '@/lib/i18n';
import {
  applyPatch,
  STATUS_LABELS,
  toApiPatch,
  toComment,
  toSubtask,
  toTask,
  toTaskDetails,
  type ApiComment,
  type ApiSubtask,
  type ApiTask,
  type ApiTaskWithDetails,
} from '@/lib/tasks';
import type { TaskDetails, TaskItem, TaskKind, TaskPatch, TaskPriority, TaskStatus } from '@/types/ordexa';

const SAVE_DELAY = 800;
const RETRY_DELAY = 10_000;

/** Changed on every key press, so they are saved after a pause and kept when saving fails. */
const TEXT_FIELDS = ['title', 'description', 'blocks'] as const;
/** Undone when saving fails. */
const CHOICE_FIELDS = ['projectId', 'status', 'priority', 'kind', 'tags', 'dueDate', 'assigneeId'] as const;

/** Changes that the API has not confirmed yet, shown on top of the saved task. */
interface Draft {
  patch: TaskPatch;
  /** Why the text could not be saved, or null when nothing went wrong so far. */
  problem: string | null;
}

export type SaveStatus = { state: 'saved' | 'saving' } | { state: 'failed'; problem: string };

interface TaskContextValue {
  /** Every task in the active workspace, in board order. Projects are in `useWorkspaces().projects`. */
  tasks: TaskItem[];
  /** Shows the change at once and saves it in the background. */
  updateTask: (key: string, patch: TaskPatch) => void;
  updateTaskStatus: (key: string, status: TaskStatus) => void;
  toggleTaskComplete: (key: string) => void;
  saveStatus: (key: string) => SaveStatus;
  retrySave: (key: string) => void;
  /** Load a task with its page, subtasks and comments. Throws an ApiError. */
  loadTask: (key: string) => Promise<void>;
  toggleSubtask: (key: string, subtaskId: string) => void;
  /** Throws an ApiError, like everything below. */
  addSubtask: (key: string, title: string) => Promise<void>;
  addComment: (key: string, text: string) => Promise<void>;
  /** Only for the author. */
  editComment: (key: string, commentId: string, text: string) => Promise<void>;
  /** Only for the author and workspace owners. */
  deleteComment: (key: string, commentId: string) => Promise<void>;
  /** Also drops what was typed in the task and not saved yet. */
  deleteTask: (key: string) => Promise<void>;
  createTask: (input: {
    title: string;
    description: string;
    projectId: string;
    status: TaskStatus;
    priority: TaskPriority;
    kind: TaskKind;
    tags: string[];
    dueDate: string | null;
  }) => Promise<TaskItem>;
}

const TaskContext = createContext<TaskContextValue | null>(null);

function taskUrl(workspaceId: string | undefined, key: string): string {
  return `/api/workspaces/${workspaceId}/tasks/${encodeURIComponent(key)}`;
}

function isSignedOut(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** The server may accept the same request later. */
function isTemporary(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500);
}

function pick(patch: TaskPatch, fields: readonly (keyof TaskPatch)[]): TaskPatch {
  return Object.fromEntries(fields.filter((field) => field in patch).map((field) => [field, patch[field]]));
}

function isEmpty(patch: TaskPatch): boolean {
  return Object.keys(patch).length === 0;
}

/** Drop the fields that still have the value that was sent. Newer changes stay. */
function without(patch: TaskPatch, sent: TaskPatch): TaskPatch {
  return Object.fromEntries(
    Object.entries(patch).filter(([field, value]) => !(field in sent) || sent[field as keyof TaskPatch] !== value)
  );
}

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { activeWorkspace, projects, initialTasks } = useWorkspaces();
  const { showToast, addActivity } = useOrdexa();
  const userId = user?.id;
  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';
  const workspaceId = activeWorkspace?.id;

  // The tasks as the API has them. They start over when a workspace is loaded.
  const [saved, setSaved] = useState({ source: initialTasks, tasks: initialTasks });
  if (saved.source !== initialTasks) setSaved({ source: initialTasks, tasks: initialTasks });

  // Drafts are kept by person and task address, so they outlive a workspace switch and an ended
  // session, and never reach someone else. The ref is what the requests read; the state is for display.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const draftsRef = useRef(drafts);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const queues = useRef(new Map<string, Promise<unknown>>());
  const userIdRef = useRef(userId);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  const draftId = useCallback((url: string) => `${userId} ${url}`, [userId]);

  const changeDraft = useCallback((id: string, change: (draft: Draft) => Draft) => {
    const { [id]: draft = { patch: {}, problem: null }, ...others } = draftsRef.current;
    const next = change(draft);
    draftsRef.current = isEmpty(next.patch) ? others : { ...others, [id]: next };
    setDrafts(draftsRef.current);
  }, []);

  const changeSavedTask = useCallback((url: string, change: (task: TaskItem) => TaskItem) => {
    setSaved((previous) => ({
      ...previous,
      tasks: previous.tasks.map((task) => (taskUrl(task.workspaceId, task.key) === url ? change(task) : task)),
    }));
  }, []);

  const forgetTask = useCallback(
    (url: string) => {
      const id = draftId(url);
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      changeDraft(id, (draft) => ({ ...draft, patch: {} }));
      setSaved((previous) => ({
        ...previous,
        tasks: previous.tasks.filter((task) => taskUrl(task.workspaceId, task.key) !== url),
      }));
    },
    [draftId, changeDraft]
  );

  const changeDetails = useCallback(
    (url: string, change: (details: TaskDetails) => TaskDetails) =>
      changeSavedTask(url, (task) => (task.details ? { ...task, details: change(task.details) } : task)),
    [changeSavedTask]
  );

  /** One request at a time per task, so that an older answer never replaces a newer one. */
  const enqueue = useCallback(<T,>(url: string, request: () => Promise<T>): Promise<T> => {
    const result = (queues.current.get(url) ?? Promise.resolve()).then(request);
    queues.current.set(
      url,
      result.catch(() => {})
    );
    return result;
  }, []);

  const save = useCallback(
    (url: string) => {
      const id = draftId(url);
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);

      const send = async (patch: TaskPatch) => {
        const { data } = await api<{ data: ApiTask }>('PATCH', url, toApiPatch(patch));
        // What was typed wins over the answer, where the API has removed the spaces around it.
        changeSavedTask(url, (task) => applyPatch({ ...toTask(data), details: task.details }, patch));
        changeDraft(id, (draft) => ({ ...draft, patch: without(draft.patch, patch) }));
      };
      const unsaved = (fields: readonly (keyof TaskPatch)[]) => pick(draftsRef.current[id]?.patch ?? {}, fields);

      return enqueue(url, async () => {
        // Someone else may have signed in since. The draft waits until its owner is back.
        if (userIdRef.current !== userId) return;

        const choices = unsaved(CHOICE_FIELDS);
        if (!isEmpty(choices)) {
          try {
            await send(choices);
          } catch (error) {
            if (isSignedOut(error)) return;
            changeDraft(id, (draft) => ({ ...draft, patch: without(draft.patch, choices) }));
            showToast(getT()('Change undone. {reason}', { reason: errorMessage(error) }));
          }
        }

        const { title, ...text } = unsaved(TEXT_FIELDS);
        const hasTitle = Boolean(title?.trim());
        if (hasTitle) Object.assign(text, { title });
        let problem = title !== undefined && !hasTitle ? getT()('A task needs a title.') : null;
        if (!isEmpty(text)) {
          try {
            await send(text);
          } catch (error) {
            if (isSignedOut(error)) return;
            problem = errorMessage(error);
            if (!draftsRef.current[id]?.problem) {
              showToast(getT()("Your text isn't saved yet. {reason}", { reason: problem }));
            }
            if (isTemporary(error) && !timers.current.has(id)) {
              timers.current.set(
                id,
                setTimeout(() => saveRef.current(url), RETRY_DELAY)
              );
            }
          }
        }
        changeDraft(id, (draft) => ({ ...draft, problem }));
      });
    },
    [draftId, userId, changeSavedTask, changeDraft, enqueue, showToast]
  );

  // Timers outlive a render, so they always call the latest version.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const saveAll = useCallback(() => {
    const mine = draftId('');
    for (const id of Object.keys(draftsRef.current)) {
      if (id.startsWith(mine)) void saveRef.current(id.slice(mine.length));
    }
  }, [draftId]);

  // After signing in again, or coming back to a workspace, send what could not be saved before.
  // This waits for the tasks: a list requested before the save would bring the old text back.
  useEffect(() => {
    if (workspaceId !== undefined) saveAll();
  }, [workspaceId, initialTasks, saveAll]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') saveAll();
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      const mine = draftId('');
      if (Object.keys(draftsRef.current).some((id) => id.startsWith(mine))) event.preventDefault();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [draftId, saveAll]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const updateTask = useCallback<TaskContextValue['updateTask']>(
    (key, patch) => {
      const url = taskUrl(workspaceId, key);
      const id = draftId(url);
      changeDraft(id, (draft) => ({ ...draft, patch: { ...draft.patch, ...patch } }));

      // A date field also changes while someone types in it.
      const waits = [...TEXT_FIELDS, 'dueDate' as const].some((field) => field in patch);
      clearTimeout(timers.current.get(id));
      if (waits) {
        timers.current.set(
          id,
          setTimeout(() => saveRef.current(url), SAVE_DELAY)
        );
      } else {
        void save(url);
      }
    },
    [workspaceId, draftId, changeDraft, save]
  );

  const updateTaskStatus = useCallback<TaskContextValue['updateTaskStatus']>(
    (key, status) => {
      updateTask(key, { status });
      showToast(getT()('Moved to {status}', { status: getT()(STATUS_LABELS[status]) }));
    },
    [updateTask, showToast]
  );

  const tasks = useMemo(
    () =>
      saved.tasks.map((task) => {
        const draft = drafts[draftId(taskUrl(task.workspaceId, task.key))];
        return draft ? applyPatch(task, draft.patch) : task;
      }),
    [saved.tasks, drafts, draftId]
  );

  const toggleTaskComplete = useCallback<TaskContextValue['toggleTaskComplete']>(
    (key) => {
      const done = tasks.find((task) => task.key === key)?.status === 'done';
      updateTask(key, { status: done ? 'in-progress' : 'done' });
      showToast(getT()(done ? 'Reopened {key}' : 'Completed {key}!', { key }));
    },
    [tasks, updateTask, showToast]
  );

  const saveStatus = useCallback<TaskContextValue['saveStatus']>(
    (key) => {
      const draft = drafts[draftId(taskUrl(workspaceId, key))];
      if (!draft) return { state: 'saved' };
      return draft.problem ? { state: 'failed', problem: draft.problem } : { state: 'saving' };
    },
    [drafts, draftId, workspaceId]
  );

  const retrySave = useCallback((key: string) => void save(taskUrl(workspaceId, key)), [save, workspaceId]);

  const loadTask = useCallback<TaskContextValue['loadTask']>(
    (key) => {
      const url = taskUrl(workspaceId, key);
      return enqueue(url, async () => {
        try {
          const { data } = await api<{ data: ApiTaskWithDetails }>('GET', url);
          const loaded = { ...toTask(data), details: toTaskDetails(data) };
          setSaved((previous) => {
            // The person may have opened another workspace in the meantime.
            if (previous.source !== initialTasks) return previous;
            const known = previous.tasks.some((task) => task.id === loaded.id);
            return {
              ...previous,
              tasks: known
                ? previous.tasks.map((task) => (task.id === loaded.id ? loaded : task))
                : [...previous.tasks, loaded],
            };
          });
        } catch (error) {
          if (isGone(error)) forgetTask(url);
          throw error;
        }
      });
    },
    [workspaceId, initialTasks, enqueue, forgetTask]
  );

  const toggleSubtask = useCallback<TaskContextValue['toggleSubtask']>(
    (key, subtaskId) => {
      const url = taskUrl(workspaceId, key);
      const subtask = tasks.find((task) => task.key === key)?.details?.subtasks.find((s) => s.id === subtaskId);
      if (!subtask) return;
      const done = !subtask.done;
      const show = (value: boolean) =>
        changeDetails(url, (details) => ({
          ...details,
          subtasks: details.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: value } : s)),
        }));

      show(done);
      enqueue(url, () => api('PATCH', `${url}/subtasks/${subtaskId}`, { done })).then(
        () => show(done),
        (error) => {
          show(!done);
          showToast(getT()('Change undone. {reason}', { reason: errorMessage(error) }));
        }
      );
    },
    [workspaceId, tasks, changeDetails, enqueue, showToast]
  );

  const addSubtask = useCallback<TaskContextValue['addSubtask']>(
    (key, title) => {
      const url = taskUrl(workspaceId, key);
      return enqueue(url, async () => {
        const { data } = await api<{ data: ApiSubtask }>('POST', `${url}/subtasks`, { title });
        changeDetails(url, (details) => ({ ...details, subtasks: [...details.subtasks, toSubtask(data)] }));
      });
    },
    [workspaceId, changeDetails, enqueue]
  );

  const addComment = useCallback<TaskContextValue['addComment']>(
    (key, text) => {
      const url = taskUrl(workspaceId, key);
      return enqueue(url, async () => {
        const { data } = await api<{ data: ApiComment }>('POST', `${url}/comments`, { body: text });
        changeDetails(url, (details) => ({ ...details, comments: [...details.comments, toComment(data)] }));
      });
    },
    [workspaceId, changeDetails, enqueue]
  );

  const editComment = useCallback<TaskContextValue['editComment']>(
    (key, commentId, text) => {
      const url = taskUrl(workspaceId, key);
      return enqueue(url, async () => {
        const { data } = await api<{ data: ApiComment }>('PATCH', `${url}/comments/${commentId}`, { body: text });
        changeDetails(url, (details) => ({
          ...details,
          comments: details.comments.map((c) => (c.id === commentId ? toComment(data) : c)),
        }));
      });
    },
    [workspaceId, changeDetails, enqueue]
  );

  const deleteComment = useCallback<TaskContextValue['deleteComment']>(
    (key, commentId) => {
      const url = taskUrl(workspaceId, key);
      return enqueue(url, async () => {
        try {
          await api('DELETE', `${url}/comments/${commentId}`);
        } catch (error) {
          if (!isGone(error)) throw error;
        }
        changeDetails(url, (details) => ({
          ...details,
          comments: details.comments.filter((c) => c.id !== commentId),
        }));
      });
    },
    [workspaceId, changeDetails, enqueue]
  );

  const deleteTask = useCallback<TaskContextValue['deleteTask']>(
    (key) => {
      const url = taskUrl(workspaceId, key);
      return enqueue(url, async () => {
        try {
          await api('DELETE', url);
        } catch (error) {
          if (!isGone(error)) throw error;
        }
        forgetTask(url);
      });
    },
    [workspaceId, enqueue, forgetTask]
  );

  const createTask = useCallback<TaskContextValue['createTask']>(
    async ({ projectId, dueDate, ...fields }) => {
      const { data } = await api<{ data: ApiTask }>('POST', `/api/workspaces/${workspaceId}/tasks`, {
        ...fields,
        project_id: Number(projectId),
        due_date: dueDate,
        assignee_id: userId,
      });
      const task = toTask(data);
      const t = getT();
      const project = projects.find((p) => p.id === task.projectId)?.name ?? t('a project');
      setSaved((previous) =>
        previous.source === initialTasks ? { ...previous, tasks: [...previous.tasks, task] } : previous
      );
      addActivity({
        actionPrefix: t(task.kind === 'bug' ? '{name} logged bug' : '{name} created', { name: firstName }),
        highlight: task.key,
        actionSuffix: t('in {project}', { project }),
      });
      return task;
    },
    [workspaceId, userId, firstName, projects, initialTasks, addActivity]
  );

  const value = useMemo<TaskContextValue>(
    () => ({
      tasks,
      updateTask,
      updateTaskStatus,
      toggleTaskComplete,
      saveStatus,
      retrySave,
      loadTask,
      toggleSubtask,
      addSubtask,
      addComment,
      editComment,
      deleteComment,
      deleteTask,
      createTask,
    }),
    [
      tasks,
      updateTask,
      updateTaskStatus,
      toggleTaskComplete,
      saveStatus,
      retrySave,
      loadTask,
      toggleSubtask,
      addSubtask,
      addComment,
      editComment,
      deleteComment,
      deleteTask,
      createTask,
    ]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks(): TaskContextValue {
  const context = useContext(TaskContext);
  if (!context) throw new Error('useTasks must be used within a TaskProvider');
  return context;
}

/** A task that is open on the screen. Its details are loaded again each time, so that they are up to date. */
export function useOpenTask(key: string) {
  const { tasks, loadTask } = useTasks();
  const [problem, setProblem] = useState<{ load: typeof loadTask; key: string; missing: boolean } | null>(null);

  const reload = useCallback(
    () =>
      loadTask(key).then(
        () => setProblem(null),
        (error) =>
          setProblem({ load: loadTask, key, missing: isGone(error) })
      ),
    [loadTask, key]
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  // Ignore what went wrong with another task, or in another workspace.
  const current = problem?.key === key && problem.load === loadTask ? problem : null;
  return {
    task: tasks.find((task) => task.key === key) ?? null,
    missing: current?.missing ?? false,
    failed: current !== null,
    reload,
  };
}
