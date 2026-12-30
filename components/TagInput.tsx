'use client';

import React, { useId, useState } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useTasks } from '@/context/TaskContext';
import { useT } from '@/lib/i18n';
import { allTags, tagTone } from '@/lib/tasks';

// As in the API.
const MAX_TAGS = 10;
const MAX_LENGTH = 30;

const isSameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function TagList({ tags, className = '' }: { tags: string[]; className?: string }) {
  const t = useT();
  if (tags.length === 0) return null;
  return (
    <ul aria-label={t('Tags')} className={`flex flex-wrap gap-1 ${className}`}>
      {tags.map((tag) => (
        <li key={tag} className="min-w-0 max-w-full">
          <Badge variant={tagTone(tag)} className="max-w-full">
            <span className="truncate">{tag}</span>
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** Tags as badges, with a box to add one. It suggests the tags that other tasks in the workspace have. */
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
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <Badge key={tag} variant={tagTone(tag)} className="max-w-full">
          <span className="truncate">{tag}</span>
          <button
            type="button"
            onClick={() => onChange(tags.filter((other) => other !== tag))}
            aria-label={t('Remove tag {tag}', { tag })}
            className="-mr-1 rounded p-0.5 hover:opacity-70"
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      {tags.length < MAX_TAGS && (
        <>
          <Input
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
            className="h-8 w-32 text-body-sm"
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
