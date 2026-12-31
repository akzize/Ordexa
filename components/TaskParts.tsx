'use client';

import React, { useState } from 'react';
import {
  GitBranch,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  Pencil,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { ApiFieldLayout, ApiForm } from '@/components/ApiForm';
import { PersonAvatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/FormDialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { errorMessage } from '@/lib/api';
import { useT, type Message } from '@/lib/i18n';
import { branchName, timeLabel } from '@/lib/tasks';
import { cn } from '@/lib/utils';
import type { PullRequest, Subtask, TaskComment, TaskItem } from '@/types/ordexa';

/** Whether the latest changes to a task have reached the server. */
export function TaskSaveStatus({ taskKey }: { taskKey: string }) {
  const t = useT();
  const { saveStatus, retrySave } = useTasks();
  const status = saveStatus(taskKey);

  if (status.state === 'failed') {
    return (
      <span role="alert" className="inline-flex items-center gap-2 font-label text-label-sm">
        <span className="text-on-coral-container dark:text-coral" title={status.problem}>
          {t('Not saved')}
        </span>
        <button
          type="button"
          onClick={() => retrySave(taskKey)}
          className="text-light-primary dark:text-dark-primary hover:underline"
        >
          {t('Try again')}
        </button>
      </span>
    );
  }
  return (
    <span
      className="whitespace-nowrap font-body text-body-sm text-muted-foreground"
    >
      {status.state === 'saved' ? t('Saved') : t('Saving…')}
    </span>
  );
}

/** One property of a task: its name with an icon, and the control that changes it. */
export function PropertyRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <span className="flex h-8 w-28 shrink-0 items-center gap-2 font-body text-[13px] text-muted-foreground">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
    </div>
  );
}

const PULL_REQUEST_STATES: Record<PullRequest['state'], [LucideIcon, string, Message]> = {
  draft: [GitPullRequestDraft, 'text-muted-foreground', 'Draft'],
  open: [GitPullRequest, 'text-emerald-600 dark:text-mint', 'Ready for review'],
  merged: [GitMerge, 'text-primary', 'Merged'],
  closed: [GitPullRequestClosed, 'text-rose-600 dark:text-coral', 'Closed without merging'],
};

/** The property with the task's pull requests on GitHub. Left out while there are none. */
export function PullRequestsRow({ pullRequests = [] }: { pullRequests?: PullRequest[] }) {
  const t = useT();
  if (pullRequests.length === 0) return null;

  return (
    <PropertyRow icon={GitPullRequest} label={t('Pull requests')}>
      <ul className="flex min-w-0 flex-1 flex-col">
        {pullRequests.map(({ id, repository, number, title, state, url }) => {
          const [Icon, tone, label] = PULL_REQUEST_STATES[state];
          return (
            <li key={id}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Icon aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', tone)} />
                <span className="flex min-w-0 flex-col">
                  <span className="break-words font-body text-[13px] leading-5">{title}</span>
                  <span className="break-words font-body text-body-sm text-muted-foreground">
                    {`${t(label)} · ${repository} #${number}`}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </PropertyRow>
  );
}

/** Shown in place of the parts of a task that are loaded when it is opened. */
export function TaskDetailsPlaceholder({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const t = useT();

  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 py-2 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
    >
      <span>{failed ? t("Couldn't load the rest of this task.") : t('Loading…')}</span>
      {failed && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t('Try again')}
        </Button>
      )}
    </div>
  );
}

export function SubtaskRow({ subtask, onToggle }: { subtask: Subtask; onToggle: () => void }) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer">
      <Checkbox checked={subtask.done} onCheckedChange={onToggle} className="mt-0.5" />
      <span
        className={`font-body text-body-sm ${
          subtask.done
            ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
            : 'text-light-on-surface dark:text-dark-on-surface'
        }`}
      >
        {subtask.title}
      </span>
    </label>
  );
}

/** `compact` shows only the icon, also on large screens. */
export function CopyBranchButton({ task, compact = false }: { task: TaskItem; compact?: boolean }) {
  const t = useT();
  const { showToast } = useOrdexa();

  const copy = async () => {
    const branch = branchName(task);
    try {
      // Browsers only offer the clipboard on https and localhost.
      await navigator.clipboard.writeText(branch);
      showToast(t('Copied {text}', { text: branch }));
    } catch {
      showToast(t("Couldn't copy {text}", { text: branch }));
    }
  };

  return (
    <Button variant="ghost" size="sm" title={t('Copy branch name')} onClick={copy}>
      <GitBranch aria-hidden="true" />
      <span className={compact ? 'sr-only' : 'max-sm:sr-only'}>{t('Copy branch name')}</span>
    </Button>
  );
}

export function DeleteTaskButton({ task, onDeleted }: { task: TaskItem; onDeleted: () => void }) {
  const t = useT();
  const { deleteTask } = useTasks();
  const { showToast } = useOrdexa();
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>
        <Trash2 aria-hidden="true" />
        <span className="max-sm:sr-only">{t('Delete')}</span>
      </Button>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title={t('Delete {key}?', { key: task.key })}
        confirmLabel={t('Delete task')}
        confirmingLabel={t('Deleting…')}
        onConfirm={async () => {
          await deleteTask(task.key);
          showToast(t('Deleted {key}', { key: task.key }));
          onDeleted();
        }}
      >
        {t("“{title}” will be deleted for everyone, with its page, subtasks and comments. You can't undo this.", {
          title: task.title,
        })}
      </ConfirmDialog>
    </>
  );
}

interface CommentRowProps {
  taskKey: string;
  comment: TaskComment;
  className?: string;
}

export function CommentRow({ taskKey, comment, className = '' }: CommentRowProps) {
  const t = useT();
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspaces();
  const { editComment, deleteComment } = useTasks();
  // `edited` puts the focus back on the edit button, which is not there while editing.
  const [mode, setMode] = useState<'read' | 'edit' | 'edited'>('read');
  const [deleting, setDeleting] = useState(false);

  const isMine = user !== null && comment.author?.id === String(user.id);
  const canDelete = isMine || activeWorkspace?.role === 'owner';

  return (
    <div className={`flex items-start gap-2.5 ${className}`}>
      <PersonAvatar id={comment.author?.id ?? ''} name={comment.author?.name ?? null} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
            <span className="font-label text-label-sm">{comment.author?.name ?? t('Deleted account')}</span>
            <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {timeLabel(comment.createdAt)}
            </span>
          </div>
          {mode !== 'edit' && (
            <div className="-my-1 flex shrink-0">
              {isMine && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('Edit comment')}
                  autoFocus={mode === 'edited'}
                  onClick={() => setMode('edit')}
                >
                  <Pencil className="size-3.5" />
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('Delete comment')}
                  onClick={() => setDeleting(true)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
        {mode === 'edit' ? (
          <div className="mt-2">
            <ApiForm
              fields={['body']}
              submitLabel={t('Save')}
              submittingLabel={t('Saving…')}
              onCancel={() => setMode('edited')}
              onSubmit={async (data) => {
                await editComment(taskKey, comment.id, String(data.get('body')));
                setMode('edited');
              }}
            >
              {(errors) => (
                <ApiFieldLayout label={t('Edit comment')} error={errors.body}>
                  {(attributes) => (
                    <Textarea
                      {...attributes}
                      name="body"
                      required
                      autoFocus
                      maxLength={20000}
                      defaultValue={comment.text}
                      className="field-sizing-content max-h-60"
                    />
                  )}
                </ApiFieldLayout>
              )}
            </ApiForm>
          </div>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5 break-words whitespace-pre-wrap">
            {comment.text}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={t('Delete this comment?')}
        confirmLabel={t('Delete comment')}
        confirmingLabel={t('Deleting…')}
        onConfirm={() => deleteComment(taskKey, comment.id)}
      >
        {t("It will be deleted for everyone. You can't undo this.")}
      </ConfirmDialog>
    </div>
  );
}

/** For a form with one text field. The text is only cleared once the server has accepted it. */
export function useTextForm(submit: (text: string) => Promise<void>) {
  const { showToast } = useOrdexa();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await submit(clean);
      setText('');
    } catch (error) {
      showToast(errorMessage(error));
    }
    setSubmitting(false);
  };

  return {
    onSubmit,
    submitting,
    input: {
      type: 'text',
      value: text,
      readOnly: submitting,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setText(event.target.value),
    },
  };
}
