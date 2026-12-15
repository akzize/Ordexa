'use client';

import React, { useState } from 'react';
import { PersonAvatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { ApiError } from '@/lib/api';
import { timeLabel } from '@/lib/tasks';
import type { Subtask, TaskComment } from '@/types/ordexa';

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

export function CommentRow({ comment, className = '' }: { comment: TaskComment; className?: string }) {
  return (
    <div className={`flex items-start gap-2.5 ${className}`}>
      <PersonAvatar id={comment.author?.id ?? ''} name={comment.author?.name ?? null} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-label text-label-sm">{comment.author?.name ?? 'Deleted account'}</span>
          <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {timeLabel(comment.createdAt)}
          </span>
        </div>
        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5 break-words">
          {comment.text}
        </p>
      </div>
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
      showToast(error instanceof ApiError ? error.message : 'Something went wrong. Try again.');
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
