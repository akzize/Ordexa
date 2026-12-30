'use client';

import React, { useId, useState } from 'react';
import { X } from 'lucide-react';
import { useTasks } from '@/context/TaskContext';
import { useT } from '@/lib/i18n';
import { allTags, tagTone } from '@/lib/tasks';
import { cn } from '@/lib/utils';

// As in the API.
const MAX_TAGS = 10;
const MAX_LENGTH = 30;

const DOTS: Record<ReturnType<typeof tagTone>, string> = {
  default: 'bg-lavender',
  sky: 'bg-sky',
  mint: 'bg-mint',
  amber: 'bg-amber',
  coral: 'bg-coral',
};

const isSameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const chipStyles =
  'inline-flex h-5 min-w-0 max-w-full items-center gap-1.5 rounded-md bg-muted px-1.5 font-body text-body-sm text-muted-foreground';

function TagName({ tag }: { tag: string }) {
  return (
    <>
      <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', DOTS[tagTone(tag)])} />
      <span className="truncate">{tag}</span>
    </>
  );
}

/** With `max`, the tags stay on one line, and the ones that are left out are counted. */
export function TagList({ tags, max, className }: { tags: string[]; max?: number; className?: string }) {
  const t = useT();
  if (tags.length === 0) return null;
  const hidden = max === undefined ? [] : tags.slice(max);
  return (
    <ul aria-label={t('Tags')} className={cn('flex min-w-0 gap-1', max === undefined && 'flex-wrap', className)}>
      {tags.slice(0, max).map((tag) => (
        <li key={tag} title={tag} className="flex min-w-0 max-w-full">
          <span className={chipStyles}>
            <TagName tag={tag} />
          </span>
        </li>
      ))}
      {hidden.length > 0 && (
        <li title={hidden.join(', ')} className="shrink-0">
          <span className={chipStyles}>+{hidden.length}</span>
        </li>
      )}
    </ul>
  );
}

/** Tags with a box to add one, together in one field. It suggests the tags that other tasks in the workspace have. */
export function TagInput({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const t = useT();
  const { tasks } = useTasks();
  const [text, setText] = useState('');
  const listId = useId();
  const known = allTags(tasks);

  const add = (value: string) => {
    setText('');
    const tag = value.trim();
    if (!tag || tags.some((other) => isSameTag(other, tag))) return;
    // The spelling that is already in use, so that "design" and "Design" don't become two tags.
    onChange([...tags, known.find((other) => isSameTag(other, tag)) ?? tag]);
  };

  return (
    <div className="flex min-h-8 w-full min-w-0 flex-wrap items-center gap-1 rounded-lg px-2 py-1 transition-colors focus-within:outline-2 focus-within:outline-ring/60 hover:bg-muted/60">
      {tags.map((tag) => (
        <span key={tag} className={cn(chipStyles, 'pr-0.5')}>
          <TagName tag={tag} />
          <button
            type="button"
            onClick={() => onChange(tags.filter((other) => other !== tag))}
            aria-label={t('Remove tag {tag}', { tag })}
            className="-ml-1 shrink-0 rounded p-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      {tags.length < MAX_TAGS && (
        <>
          <input
            type="text"
            value={text}
            list={listId}
            maxLength={MAX_LENGTH}
            aria-label={t('Add a tag')}
            placeholder={t('Add a tag')}
            onChange={(event) => {
              const { value } = event.target;
              // Browsers report a suggestion that was picked from the list as a replacement.
              const isPicked = (event.nativeEvent as InputEvent).inputType === 'insertReplacementText';
              if (isPicked || value.endsWith(',')) add(value.replace(/,$/, ''));
              else setText(value);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'Enter') {
                // It would send the form around it.
                event.preventDefault();
                add(text);
              } else if (event.key === 'Backspace' && text === '' && tags.length > 0) {
                onChange(tags.slice(0, -1));
              }
            }}
            onBlur={() => add(text)}
            className="no-list-arrow h-5 w-28 min-w-0 flex-1 bg-transparent font-body text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <datalist id={listId}>
            {known
              .filter((tag) => !tags.some((other) => isSameTag(other, tag)))
              .map((tag) => (
                <option key={tag} value={tag} />
              ))}
          </datalist>
        </>
      )}
    </div>
  );
}
