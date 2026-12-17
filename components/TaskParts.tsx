'use client';

import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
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
import { timeLabel } from '@/lib/tasks';
import type { Subtask, TaskComment, TaskItem } from '@/types/ordexa';

/** Whether the latest changes to a task have reached the server. */
export function TaskSaveStatus({ taskKey }: { taskKey: string }) {
  const { saveStatus, retrySave } = useTasks();
  const status = saveStatus(taskKey);

  if (status.state === 'failed') {
    return (
      <span role="alert" className="inline-flex items-center gap-2 font-label text-label-sm">
        <span className="text-on-coral-container dark:text-coral" title={status.problem}>
          Not saved
        </span>
        <button
          type="button"
          onClick={() => retrySave(taskKey)}
          className="text-light-primary dark:text-dark-primary hover:underline"
        >
          Try again
        </button>
      </span>
    );
  }
  return (
    <span
      className={`font-label text-label-sm whitespace-nowrap ${
        status.state === 'saved'
          ? 'text-on-mint-container dark:text-mint'
          : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
      }`}
    >
      {status.state === 'saved' ? 'Saved' : 'Saving…'}
    </span>
  );
}

/** Shown in place of the parts of a task that are loaded when it is opened. */
export function TaskDetailsPlaceholder({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 py-2 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
    >
      <span>{failed ? "Couldn't load the rest of this task." : 'Loading…'}</span>
      {failed && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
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

export function DeleteTaskButton({ task, onDeleted }: { task: TaskItem; onDeleted: () => void }) {
  const { deleteTask } = useTasks();
  const { showToast } = useOrdexa();
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>
        <Trash2 aria-hidden="true" />
        <span className="max-sm:sr-only">Delete</span>
      </Button>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title={`Delete ${task.key}?`}
        confirmLabel="Delete task"
        confirmingLabel="Deleting…"
        onConfirm={async () => {
          await deleteTask(task.key);
          showToast(`Deleted ${task.key}`);
          onDeleted();
        }}
      >
        “{task.title}” will be deleted for everyone, with its page, subtasks and comments. You can&apos;t undo this.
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
            <span className="font-label text-label-sm">{comment.author?.name ?? 'Deleted account'}</span>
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
                  aria-label="Edit comment"
                  autoFocus={mode === 'edited'}
                  onClick={() => setMode('edit')}
                >
                  <Pencil className="size-3.5" />
                </Button>
              )}
              {canDelete && (
                <Button variant="ghost" size="icon-sm" aria-label="Delete comment" onClick={() => setDeleting(true)}>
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
              submitLabel="Save"
              submittingLabel="Saving…"
              onCancel={() => setMode('edited')}
              onSubmit={async (data) => {
                await editComment(taskKey, comment.id, String(data.get('body')));
                setMode('edited');
              }}
            >
              {(errors) => (
                <ApiFieldLayout label="Edit comment" error={errors.body}>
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
        title="Delete this comment?"
        confirmLabel="Delete comment"
        confirmingLabel="Deleting…"
        onConfirm={() => deleteComment(taskKey, comment.id)}
      >
        It will be deleted for everyone. You can&apos;t undo this.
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
