'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import {
  ArrowLeft,
  Bug,
  Calendar,
  Check,
  CheckCircle2,
  Folder,
  Layers,
  Plus,
  User,
} from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { useOpenTask, useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { Avatar } from '@/components/Avatar';
import { NotionBlockEditor } from '@/components/NotionBlockEditor';
import {
  CommentRow,
  DeleteTaskButton,
  SubtaskRow,
  TaskDetailsPlaceholder,
  TaskSaveStatus,
  useTextForm,
} from '@/components/TaskParts';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { StyledSelect } from '@/components/ui/select';
import { DocBlock, TaskKind, TaskPriority, TaskStatus } from '@/types/ordexa';

const NOBODY = 'nobody';

interface TaskPageViewProps {
  taskKey: string;
}

/** Keys are in capitals, but people also type addresses. */
export function TaskPageView({ taskKey }: TaskPageViewProps) {
  const key = taskKey.toUpperCase();
  return <TaskPage key={key} taskKey={key} />;
}

function TaskPage({ taskKey }: TaskPageViewProps) {
  const router = useTransitionRouter();
  const { openTaskDrawer, showToast } = useOrdexa();
  const { tasks, updateTask, toggleTaskComplete, toggleSubtask, addSubtask, addComment } = useTasks();
  const { projects, members, memberName } = useWorkspaces();
  const { task, missing, failed, reload } = useOpenTask(taskKey);

  const [slashSignal, setSlashSignal] = useState(0);
  const subtaskForm = useTextForm((title) => addSubtask(taskKey, title));
  const commentForm = useTextForm((text) => addComment(taskKey, text));

  const details = task?.details ?? null;

  const pageBlocks: DocBlock[] = useMemo(() => {
    if (!task?.details) return [];
    if (task.details.blocks && task.details.blocks.length > 0) return task.details.blocks;
    const derived: DocBlock[] = [
      {
        id: `tb-${task.id}-desc`,
        type: 'paragraph',
        content: task.description || '',
      },
      {
        id: `tb-${task.id}-empty`,
        type: 'paragraph',
        content: '',
      },
    ];
    return derived;
  }, [task]);

  const outlineHeadings = useMemo(
    () =>
      pageBlocks.filter(
        (b) => (b.type === 'heading1' || b.type === 'heading2') && b.content.trim().length > 0
      ),
    [pageBlocks]
  );

  if (!task && !missing) {
    return (
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <TaskDetailsPlaceholder failed={failed} onRetry={reload} />
      </main>
    );
  }

  if (!task) {
    return (
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12 flex flex-col items-center text-center gap-4">
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Task {taskKey} not found
        </h1>
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          This task was deleted, or it belongs to another workspace.
        </p>
        <Link
          href="/tasks"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My tasks</span>
        </Link>
      </main>
    );
  }

  const assigneeOptions = [
    { value: NOBODY, label: 'Nobody' },
    ...members.map((m) => ({ value: m.id, label: m.name })),
  ];
  if (task.assigneeId && !members.some((m) => m.id === task.assigneeId)) {
    assigneeOptions.push({ value: task.assigneeId, label: memberName(task.assigneeId) });
  }

  return (
    <div className="flex-1 flex flex-col xl:flex-row">
      {/* Main Notion-Style Task Page Canvas */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 lg:px-8 py-6 pb-24 lg:pb-12 flex flex-col gap-6">
        {/* Top Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>My tasks</span>
            </Link>
            <span className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-container font-mono text-mono-sm">
              {task.key}
            </span>
            {task.kind === 'bug' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-coral-container text-on-coral-container font-label text-label-sm">
                <Bug className="w-3.5 h-3.5" />
                <span>Bug</span>
              </span>
            )}
            {/* The desktop header already shows this. */}
            <span className="lg:hidden">
              <TaskSaveStatus taskKey={task.key} />
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Replaces the page, so that Back doesn't return to a deleted task. */}
            <DeleteTaskButton task={task} onDeleted={() => router.replace('/tasks')} />
            <button
              type="button"
              disabled={!details}
              onClick={() => setSlashSignal((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface hover:border-lavender transition-colors"
            >
              <span>/ Insert block</span>
            </button>
            <button
              type="button"
              onClick={() => toggleTaskComplete(task.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-label text-label-md transition-colors ${
                task.status === 'done'
                  ? 'bg-mint-container text-on-mint-container'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{task.status === 'done' ? 'Completed' : 'Mark complete'}</span>
            </button>
          </div>
        </div>

        {/* Editable Task Title */}
        <header>
          <Input variant="inline"
            type="text"
            value={task.title}
            maxLength={500}
            onChange={(e) => updateTask(task.key, { title: e.target.value })}
            aria-label="Task title"
            placeholder="Untitled task"
            className="w-full bg-transparent border-0 font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface"
          />
        </header>

        {/* Notion-style Task Properties Grid */}
        <section
          aria-label="Task properties"
          className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
            <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Status</span>
            </span>
            <StyledSelect
              ariaLabel="Status"
              size="sm"
              value={task.status}
              onValueChange={(v) => updateTask(task.key, { status: v as TaskStatus })}
              className="min-w-[116px] bg-light-surface-container dark:bg-dark-surface-container"
              options={[
                { value: 'todo', label: 'Todo' },
                { value: 'in-progress', label: 'In progress' },
                { value: 'in-review', label: 'In review' },
                { value: 'done', label: 'Done' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
            <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              <Layers className="w-3.5 h-3.5" />
              <span>Priority</span>
            </span>
            <StyledSelect
              ariaLabel="Priority"
              size="sm"
              value={task.priority}
              onValueChange={(v) => updateTask(task.key, { priority: v as TaskPriority })}
              className="min-w-[104px] bg-light-surface-container dark:bg-dark-surface-container"
              options={[
                { value: 'Urgent', label: 'Urgent' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
            <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              <User className="w-3.5 h-3.5" />
              <span>Assignee</span>
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              {task.assigneeId && <Avatar memberId={task.assigneeId} size="xs" />}
              <StyledSelect
                ariaLabel="Assignee"
                size="sm"
                value={task.assigneeId ?? NOBODY}
                onValueChange={(v) => updateTask(task.key, { assigneeId: v === NOBODY ? null : v })}
                className="min-w-0 bg-light-surface-container dark:bg-dark-surface-container"
                options={assigneeOptions}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
            <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              <Folder className="w-3.5 h-3.5" />
              <span>Project</span>
            </span>
            <StyledSelect
              ariaLabel="Project"
              size="sm"
              value={task.projectId}
              onValueChange={(v) => updateTask(task.key, { projectId: v })}
              className="max-w-[144px] bg-light-surface-container dark:bg-dark-surface-container"
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>

          <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
            <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              <Calendar className="w-3.5 h-3.5" />
              <span>Due</span>
            </span>
            <DatePicker
              aria-label="Due date"
              value={task.dueDate}
              onValueChange={(dueDate) => updateTask(task.key, { dueDate })}
              className="w-36 h-8"
            />
          </label>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
            <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              <Bug className="w-3.5 h-3.5" />
              <span>Type</span>
            </span>
            <StyledSelect
              ariaLabel="Type"
              size="sm"
              value={task.kind}
              onValueChange={(v) => updateTask(task.key, { kind: v as TaskKind })}
              className="min-w-[92px] bg-light-surface-container dark:bg-dark-surface-container"
              options={[
                { value: 'task', label: 'Task' },
                { value: 'bug', label: 'Bug' },
              ]}
            />
          </div>
        </section>

        {/* Full Notion-Style Block Editor Canvas */}
        <section aria-label="Task page content" className="pt-1">
          {details ? (
            <NotionBlockEditor
              blocks={pageBlocks}
              onChange={(blocks) => updateTask(task.key, { blocks })}
              tasks={tasks}
              onOpenTaskDrawer={openTaskDrawer}
              onNavigateTaskPage={(key) => router.push(`/tasks/${key}`)}
              externalSlashSignal={slashSignal}
              showToast={showToast}
            />
          ) : (
            <TaskDetailsPlaceholder failed={failed} onRetry={reload} />
          )}
        </section>

        {/* Subtasks & Comments Footer */}
        {details && (
          <section className="pt-6 border-t border-light-border dark:border-dark-border grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Subtasks */}
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Subtasks ({details.subtasks.filter((s) => s.done).length}/{details.subtasks.length})
              </h2>
              <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-3.5 flex flex-col gap-2">
                {details.subtasks.length === 0 ? (
                  <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    No subtasks yet.
                  </span>
                ) : (
                  details.subtasks.map((st) => (
                    <SubtaskRow key={st.id} subtask={st} onToggle={() => toggleSubtask(task.key, st.id)} />
                  ))
                )}
                <form
                  onSubmit={subtaskForm.onSubmit}
                  className="flex items-center gap-2 pt-1 border-t border-light-border/60 dark:border-dark-border/60"
                >
                  <Input variant="inline"
                    {...subtaskForm.input}
                    aria-label="New subtask"
                    placeholder="Add a subtask..."
                    className="flex-1 bg-transparent border-0 font-body text-body-sm py-1"
                  />
                  <button
                    type="submit"
                    disabled={subtaskForm.submitting}
                    aria-label="Add subtask"
                    className="p-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container hover:text-light-primary dark:hover:text-dark-primary"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>

            {/* Activity & Comments */}
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Comments ({details.comments.length})
              </h2>
              <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-3.5 flex flex-col gap-3">
                {details.comments.length === 0 ? (
                  <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    No comments yet. Start a thread below.
                  </span>
                ) : (
                  details.comments.map((c) => <CommentRow key={c.id} taskKey={task.key} comment={c} />)
                )}
                <form
                  onSubmit={commentForm.onSubmit}
                  className="flex items-center gap-2 pt-1 border-t border-light-border/60 dark:border-dark-border/60"
                >
                  <Input variant="inline"
                    {...commentForm.input}
                    aria-label="Comment"
                    placeholder="Write a comment..."
                    className="flex-1 bg-transparent border-0 font-body text-body-sm py-1"
                  />
                  <button
                    type="submit"
                    disabled={commentForm.submitting}
                    className="px-2.5 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border font-label text-label-sm hover:border-lavender"
                  >
                    Post
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Right Table of Contents (xl desktop) */}
      <aside aria-label="Task page outline" className="hidden xl:flex w-56 p-6 flex-col gap-3 shrink-0">
        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide">
          On this page
        </span>
        <nav className="flex flex-col gap-1.5 border-l border-light-border dark:border-dark-border pl-3">
          {outlineHeadings.length === 0 ? (
            <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Type /h1 or /h2 to add sections
            </span>
          ) : (
            outlineHeadings.map((h, idx) => (
              <a
                key={h.id}
                href={`#heading-${h.id}`}
                className={
                  idx === 0
                    ? 'font-label text-label-md text-light-primary dark:text-dark-primary truncate'
                    : 'font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface truncate'
                }
              >
                {h.content}
              </a>
            ))
          )}
        </nav>
      </aside>
    </div>
  );
}
