'use client';

import React from 'react';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useT } from '@/lib/i18n';

const SIZE_CLASSES = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-7 h-7 text-[11px]',
  lg: 'w-8 h-8 text-[12px]',
};

const COLOR_CLASSES = [
  'bg-primary-container text-on-primary-container',
  'bg-sky-container text-on-sky-container',
  'bg-mint-container text-on-mint-container',
  'bg-amber-container text-on-amber-container',
];

const UNKNOWN_COLOR_CLASS =
  'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted';

interface AvatarStyleProps {
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
}

/** A person's initials. Each id always gets the same colour. */
export function PersonAvatar({
  id,
  name,
  size = 'md',
  className = '',
}: AvatarStyleProps & { id: string; name: string | null }) {
  const t = useT();
  const colorClass = name ? COLOR_CLASSES[Number(id) % COLOR_CLASSES.length] : UNKNOWN_COLOR_CLASS;

  return (
    <span
      title={name ?? t('Former member')}
      className={`${SIZE_CLASSES[size]} ${colorClass} border border-light-border dark:border-dark-border rounded-full inline-flex items-center justify-center font-label font-semibold shrink-0 ${className}`}
    >
      {name ? initialsOf(name) : '?'}
    </span>
  );
}

/** Someone in the active workspace. */
export function Avatar({ memberId, ...style }: AvatarStyleProps & { memberId: string }) {
  const { members } = useWorkspaces();
  const member = members.find((m) => m.id === memberId);
  return <PersonAvatar id={memberId} name={member?.name ?? null} {...style} />;
}
