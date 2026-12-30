'use client';

import React from 'react';
import {
  Check,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleEllipsis,
  Flag,
  type LucideIcon,
} from 'lucide-react';
import { getT, useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { dueLabel, needsAttention, PRIORITIES, STATUS_LABELS } from '@/lib/tasks';
import type { TaskItem, TaskPriority, TaskStatus } from '@/types/ordexa';

const STATUS_ICONS: Record<TaskStatus, [LucideIcon, string]> = {
  backlog: [CircleDashed, 'text-muted-foreground'],
  todo: [Circle, 'text-muted-foreground'],
  'in-progress': [CircleDot, 'text-primary'],
  'in-review': [CircleEllipsis, 'text-amber-600 dark:text-amber'],
  done: [CircleCheck, 'text-emerald-600 dark:text-mint'],
};

const PRIORITY_TONES: Record<TaskPriority, string> = {
  Urgent: 'fill-current text-rose-600 dark:text-coral',
  High: 'text-rose-600 dark:text-coral',
  Medium: 'text-amber-600 dark:text-amber',
  Low: 'text-muted-foreground',
};

export function StatusIcon({ status }: { status: TaskStatus }) {
  const [Icon, tone] = STATUS_ICONS[status];
  return <Icon aria-hidden="true" className={cn('size-4 shrink-0', tone)} />;
}

function PriorityIcon({ priority }: { priority: TaskPriority }) {
  return <Flag aria-hidden="true" className={cn('size-3.5 shrink-0', PRIORITY_TONES[priority])} />;
}

const signalStyles = 'inline-flex items-center gap-1.5 whitespace-nowrap align-middle font-body text-body-sm';

export function StatusLabel({ status }: { status: TaskStatus }) {
  const t = useT();
  return (
    <span className={signalStyles}>
      <StatusIcon status={status} />
      {t(STATUS_LABELS[status])}
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: TaskPriority }) {
  const t = useT();
  return (
    <span className={signalStyles}>
      <PriorityIcon priority={priority} />
      {t(priority)}
    </span>
  );
}

export function DueLabel({ task }: { task: TaskItem }) {
  return (
    <span
      className={cn(
        'whitespace-nowrap align-middle font-body text-body-sm tabular-nums',
        needsAttention(task) ? 'text-destructive' : 'text-muted-foreground'
      )}
    >
      {dueLabel(task.dueDate)}
    </span>
  );
}

export function CompleteButton({ task, onToggle }: { task: TaskItem; onToggle: () => void }) {
  const t = useT();
  const done = task.status === 'done';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={t('Complete {key}', { key: task.key })}
      className={cn(
        'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        done ? 'animate-check border-mint bg-mint text-dark-on-primary' : 'border-input hover:border-primary'
      )}
    >
      {done && <Check aria-hidden="true" className="size-3 stroke-[3]" />}
    </button>
  );
}

/** For a select. The component must also call `useT`, as with the labels in `lib/tasks.ts`. */
export function statusOptions() {
  const t = getT();
  return (Object.keys(STATUS_LABELS) as TaskStatus[]).map((status) => ({
    value: status,
    label: t(STATUS_LABELS[status]),
    icon: <StatusIcon status={status} />,
  }));
}

export function priorityOptions() {
  const t = getT();
  return PRIORITIES.map((priority) => ({
    value: priority,
    label: t(priority),
    icon: <PriorityIcon priority={priority} />,
  }));
}
