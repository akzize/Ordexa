'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import {
  ArrowLeft,
  Bug,
  Calendar,
  Check,
  CircleDot,
  Flag,
  Folder,
  Plus,
  Shapes,
  Tag,
  User,
} from 'lucide-react';
import { useOpenTask, useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { Avatar } from '@/components/Avatar';
import { BlockEditor } from '@/components/BlockEditor';
import { TagInput } from '@/components/TagInput';
import { priorityOptions, statusOptions } from '@/components/TaskSignals';
import {
  CommentRow,
  CopyBranchButton,
  DeleteTaskButton,
  PropertyRow,
  PullRequestsRow,
  SubtaskRow,
  TaskDetailsPlaceholder,
  TaskSaveStatus,
  useTextForm,
} from '@/components/TaskParts';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { quietFieldStyles } from '@/components/ui/field-styles';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { StyledSelect, type StyledSelectOption } from '@/components/ui/select';
import { headings } from '@/lib/blocks';
import { useT } from '@/lib/i18n';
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
  const t = useT();
  const router = useTransitionRouter();
  const { updateTask, toggleTaskComplete, toggleSubtask, addSubtask, addComment } = useTasks();
  const { projects, members, memberName } = useWorkspaces();
  const { task, missing, failed, reload } = useOpenTask(taskKey);

  const [insertSignal, setInsertSignal] = useState(0);
  const subtaskForm = useTextForm((title) => addSubtask(taskKey, title));
  const commentForm = useTextForm((text) => addComment(taskKey, text));

  const details = task?.details ?? null;

  const pageBlocks: DocBlock[] = useMemo(() => {
    if (!task?.details) return [];
    if (task.details.blocks && task.details.blocks.length > 0) return task.details.blocks;
    const text = task.description;
    return [
      {
        id: `tb-${task.id}-desc`,
        type: 'paragraph',
        props: {},
        content: text ? [{ type: 'text', text, styles: {} }] : [],
        children: [],
      },
    ];
  }, [task]);

  const outlineHeadings = useMemo(() => headings(pageBlocks), [pageBlocks]);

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
          {t('Task {key} not found', { key: taskKey })}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {t('This task was deleted, or it belongs to another workspace.')}
        </p>
        <Link
          href="/tasks"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('Back to My tasks')}</span>
        </Link>
      </main>
    );
  }

  const assigneeOptions: StyledSelectOption[] = [
    { value: NOBODY, label: t('Nobody') },
    ...members.map((m) => ({ value: m.id, label: m.name, icon: <Avatar memberId={m.id} size="xs" /> })),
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
            <Link href="/tasks" className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-3' })}>
              <ArrowLeft aria-hidden="true" />
              {t('My tasks')}
            </Link>
            <span className="font-mono text-mono-sm text-muted-foreground">{task.key}</span>
            {task.kind === 'bug' && (
              <Badge variant="coral">
                <Bug aria-hidden="true" className="size-3.5" />
                {t('Bug')}
              </Badge>
            )}
            {/* The desktop header already shows this. */}
            <span className="lg:hidden">
              <TaskSaveStatus taskKey={task.key} />
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Replaces the page, so that Back doesn't return to a deleted task. */}
            <DeleteTaskButton task={task} onDeleted={() => router.replace('/tasks')} />
            <CopyBranchButton task={task} />
            <Button variant="ghost" size="sm" disabled={!details} onClick={() => setInsertSignal((s) => s + 1)}>
              <Plus aria-hidden="true" />
              {t('Insert block')}
            </Button>
            <Button
              size="sm"
              variant={task.status === 'done' ? 'secondary' : 'default'}
              onClick={() => toggleTaskComplete(task.key)}
            >
              <Check aria-hidden="true" />
              {task.status === 'done' ? t('Completed') : t('Mark complete')}
            </Button>
          </div>
        </div>

        {/* Editable Task Title */}
        <header>
          <Input variant="inline"
            type="text"
            value={task.title}
            maxLength={500}
            onChange={(e) => updateTask(task.key, { title: e.target.value })}
            aria-label={t('Task title')}
            placeholder={t('Untitled task')}
            className="w-full bg-transparent border-0 font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface"
          />
        </header>

        <section
          aria-label={t('Task properties')}
          className="grid grid-cols-1 gap-x-6 gap-y-0.5 border-b border-border pb-5 sm:grid-cols-2"
        >
          <PropertyRow icon={CircleDot} label={t('Status')}>
            <StyledSelect
              quiet
              ariaLabel={t('Status')}
              value={task.status}
              onValueChange={(v) => updateTask(task.key, { status: v as TaskStatus })}
              className="w-full"
              options={statusOptions()}
            />
          </PropertyRow>
          <PropertyRow icon={Flag} label={t('Priority')}>
            <StyledSelect
              quiet
              ariaLabel={t('Priority')}
              value={task.priority}
              onValueChange={(v) => updateTask(task.key, { priority: v as TaskPriority })}
              className="w-full"
              options={priorityOptions()}
            />
          </PropertyRow>
          <PropertyRow icon={User} label={t('Assignee')}>
            <StyledSelect
              quiet
              ariaLabel={t('Assignee')}
              value={task.assigneeId ?? NOBODY}
              onValueChange={(v) => updateTask(task.key, { assigneeId: v === NOBODY ? null : v })}
              className="w-full"
              options={assigneeOptions}
            />
          </PropertyRow>
          <PropertyRow icon={Folder} label={t('Project')}>
            <StyledSelect
              quiet
              ariaLabel={t('Project')}
              value={task.projectId}
              onValueChange={(v) => updateTask(task.key, { projectId: v })}
              className="w-full"
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
            />
          </PropertyRow>
          <PropertyRow icon={Calendar} label={t('Due')}>
            <DatePicker
              aria-label={t('Due date')}
              value={task.dueDate}
              onValueChange={(dueDate) => updateTask(task.key, { dueDate })}
              className={quietFieldStyles}
            />
          </PropertyRow>
          <PropertyRow icon={Shapes} label={t('Type')}>
            <StyledSelect
              quiet
              ariaLabel={t('Type')}
              value={task.kind}
              onValueChange={(v) => updateTask(task.key, { kind: v as TaskKind })}
              className="w-full"
              options={[
                { value: 'task', label: t('Task') },
                { value: 'bug', label: t('Bug') },
              ]}
            />
          </PropertyRow>
          <div className="flex flex-col gap-0.5 sm:col-span-2">
            <PropertyRow icon={Tag} label={t('Tags')}>
              <TagInput tags={task.tags} onChange={(tags) => updateTask(task.key, { tags })} />
            </PropertyRow>
            <PullRequestsRow pullRequests={details?.pullRequests} />
          </div>
        </section>

        {/* Full Notion-Style Block Editor Canvas */}
        <section aria-label={t('Task page content')} className="pt-1">
          {details ? (
            <BlockEditor
              blocks={pageBlocks}
              onChange={(blocks) => updateTask(task.key, { blocks })}
              insertSignal={insertSignal}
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
                {t('Subtasks')} ({details.subtasks.filter((s) => s.done).length}/{details.subtasks.length})
              </h2>
              <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-3.5 flex flex-col gap-2">
                {details.subtasks.length === 0 ? (
                  <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {t('No subtasks yet.')}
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
                    aria-label={t('New subtask')}
                    placeholder={t('Add a subtask...')}
                    className="flex-1 bg-transparent border-0 font-body text-body-sm py-1"
                  />
                  <button
                    type="submit"
                    disabled={subtaskForm.submitting}
                    aria-label={t('Add subtask')}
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
                {t('Comments')} ({details.comments.length})
              </h2>
              <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-3.5 flex flex-col gap-3">
                {details.comments.length === 0 ? (
                  <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {t('No comments yet. Start a thread below.')}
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
                    aria-label={t('Comment')}
                    placeholder={t('Write a comment...')}
                    className="flex-1 bg-transparent border-0 font-body text-body-sm py-1"
                  />
                  <button
                    type="submit"
                    disabled={commentForm.submitting}
                    className="px-2.5 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border font-label text-label-sm hover:border-lavender"
                  >
                    {t('Post')}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Right Table of Contents (xl desktop) */}
      <aside aria-label={t('Task page outline')} className="hidden xl:flex w-56 p-6 flex-col gap-3 shrink-0">
        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {t('On this page')}
        </span>
        <nav className="flex flex-col gap-1.5 border-l border-light-border dark:border-dark-border pl-3">
          {outlineHeadings.length === 0 ? (
            <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t('Type /h1 or /h2 to add sections')}
            </span>
          ) : (
            outlineHeadings.map((h, idx) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                className={
                  idx === 0
                    ? 'font-label text-label-md text-light-primary dark:text-dark-primary truncate'
                    : 'font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface truncate'
                }
              >
                {h.text}
              </a>
            ))
          )}
        </nav>
      </aside>
    </div>
  );
}
