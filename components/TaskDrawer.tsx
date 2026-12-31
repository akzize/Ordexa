'use client';

import React from 'react';
import { CircleDot, Flag, Maximize2, Tag, X } from 'lucide-react';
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
import { TagInput } from '@/components/TagInput';
import { priorityOptions, statusOptions } from '@/components/TaskSignals';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StyledSelect } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useOrdexa } from '@/context/OrdexaContext';
import { useOpenTask, useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useT } from '@/lib/i18n';
import { dueLabel } from '@/lib/tasks';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import { useReturnFocus } from '@/hooks/use-return-focus';
import type { TaskPriority, TaskStatus } from '@/types/ordexa';

export function TaskDrawer() {
  const t = useT();
  const { selectedTaskKey, closeTaskDrawer } = useOrdexa();
  const returnFocus = useReturnFocus();

  return (
    <Sheet open={selectedTaskKey !== null} onOpenChange={(open) => !open && closeTaskDrawer()}>
      <SheetContent hideClose aria-label={t('Task detail drawer')} {...returnFocus}>
        {selectedTaskKey !== null && <DrawerContent key={selectedTaskKey} taskKey={selectedTaskKey} />}
      </SheetContent>
    </Sheet>
  );
}

function DrawerContent({ taskKey }: { taskKey: string }) {
  const t = useT();
  const router = useTransitionRouter();
  const { closeTaskDrawer } = useOrdexa();
  const { updateTask, updateTaskStatus, toggleTaskComplete, toggleSubtask, addComment } = useTasks();
  const { projects } = useWorkspaces();
  const { task, missing, failed, reload } = useOpenTask(taskKey);
  const commentForm = useTextForm((text) => addComment(taskKey, text));

  const openPage = () => {
    closeTaskDrawer();
    router.push(`/tasks/${taskKey}`);
  };

  if (!task) {
    return (
      <div className="flex flex-col gap-4">
        <SheetTitle>{taskKey}</SheetTitle>
        {missing ? (
          <SheetDescription>{t('This task was deleted, or it belongs to another workspace.')}</SheetDescription>
        ) : (
          <TaskDetailsPlaceholder failed={failed} onRetry={reload} />
        )}
        <Button variant="outline" className="self-start" onClick={closeTaskDrawer}>
          {t('Close')}
        </Button>
      </div>
    );
  }

  const { details } = task;

  return (
    <>
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
          <div className="flex items-center gap-2">
            <span className="font-mono text-mono-sm text-muted-foreground">{task.key}</span>
            {task.kind === 'bug' && <Badge variant="coral">{t('Bug')}</Badge>}
            <TaskSaveStatus taskKey={task.key} />
          </div>
          <div className="flex items-center gap-1.5">
            <CopyBranchButton task={task} compact />
            <Button variant="ghost" size="sm" onClick={openPage}>
              <Maximize2 aria-hidden="true" />
              {t('Open as page')}
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={closeTaskDrawer} aria-label={t('Close detail drawer')}>
              <X />
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <SheetTitle className="sr-only">{task.title}</SheetTitle>
          <Input variant="inline"
            type="text"
            value={task.title}
            maxLength={500}
            onChange={(e) => updateTask(task.key, { title: e.target.value })}
            aria-label={t('Task title')}
            className="w-full bg-transparent border-0 font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
          />
          <SheetDescription>
            {projects.find((p) => p.id === task.projectId)?.name} ·{' '}
            {task.dueDate ? t('Due: {date}', { date: dueLabel(task.dueDate) }) : t('No due date')}
          </SheetDescription>
        </div>

        <div className="flex flex-col gap-0.5">
          <PropertyRow icon={CircleDot} label={t('Status')}>
            <StyledSelect
              quiet
              ariaLabel={t('Task status')}
              value={task.status}
              onValueChange={(v) => updateTaskStatus(task.key, v as TaskStatus)}
              className="w-full"
              options={statusOptions()}
            />
          </PropertyRow>
          <PropertyRow icon={Flag} label={t('Priority')}>
            <StyledSelect
              quiet
              ariaLabel={t('Task priority')}
              value={task.priority}
              onValueChange={(v) => updateTask(task.key, { priority: v as TaskPriority })}
              className="w-full"
              options={priorityOptions()}
            />
          </PropertyRow>
          <PropertyRow icon={Tag} label={t('Tags')}>
            <TagInput tags={task.tags} onChange={(tags) => updateTask(task.key, { tags })} />
          </PropertyRow>
          <PullRequestsRow pullRequests={details?.pullRequests} />
        </div>

        <Textarea
          rows={3}
          value={task.description}
          maxLength={20000}
          onChange={(e) => updateTask(task.key, { description: e.target.value })}
          aria-label={t('Task summary')}
          placeholder={t('Details or acceptance criteria...')}
          className="resize-none border-border bg-transparent shadow-none"
        />

        {!details && <TaskDetailsPlaceholder failed={failed} onRetry={reload} />}

        {/* Subtasks */}
        {details && details.subtasks.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {t('Subtasks')} ({details.subtasks.filter((s) => s.done).length}/{details.subtasks.length})
            </span>
            <div className="flex flex-col gap-1.5">
              {details.subtasks.map((st) => (
                <SubtaskRow key={st.id} subtask={st} onToggle={() => toggleSubtask(task.key, st.id)} />
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        {details && (
          <div className="flex flex-col gap-2.5">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {t('Comments')}
            </span>
            {details.comments.map((c) => (
              <CommentRow
                key={c.id}
                taskKey={task.key}
                comment={c}
                className="p-2.5 rounded-lg bg-light-surface-container/60 dark:bg-dark-surface-container/60"
              />
            ))}
            <form onSubmit={commentForm.onSubmit} className="flex items-center gap-2">
              <Input
                {...commentForm.input}
                aria-label={t('Comment')}
                placeholder={t('Add a comment...')}
                className="flex-1 h-8 text-body-sm"
              />
              <Button type="submit" variant="outline" size="sm" disabled={commentForm.submitting}>
                {t('Post')}
              </Button>
            </form>
          </div>
        )}
      </div>

      <div className="pt-4 mt-4 border-t border-light-border dark:border-dark-border flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto">
          <DeleteTaskButton task={task} onDeleted={closeTaskDrawer} />
        </span>
        <Button variant="outline" onClick={closeTaskDrawer}>
          {t('Close')}
        </Button>
        <Button
          onClick={() => {
            toggleTaskComplete(task.key);
            closeTaskDrawer();
          }}
        >
          {task.status === 'done' ? t('Reopen task') : t('Mark complete')}
        </Button>
      </div>
    </>
  );
}
