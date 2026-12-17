'use client';

import React from 'react';
import { Check, FolderOpen, NotebookPen, Sparkles } from 'lucide-react';
import { useT } from '@/lib/i18n';

export function FolderDoodleIllustration() {
  const t = useT();
  return (
    <div
      aria-label={t('Workspace folder illustration')}
      className="relative w-48 h-36 flex items-center justify-center select-none"
    >
      <div className="absolute right-4 top-2 w-16 h-16 rounded-full bg-primary-container dark:bg-dark-surface-container" />
      <div className="absolute left-3 bottom-3 w-10 h-10 rounded-xl bg-amber-container -rotate-12" />
      <div className="relative z-10 w-32 h-24 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border-2 border-light-on-surface dark:border-dark-on-surface flex flex-col justify-between p-3 shadow-sm">
        <div className="w-16 h-5 -mt-6 rounded-md bg-mint-container border-2 border-light-on-surface dark:border-dark-on-surface flex items-center px-2">
          <span className="w-8 h-0.5 rounded-full bg-on-mint-container" />
        </div>
        <div className="flex items-center justify-between">
          <FolderOpen className="w-6 h-6 text-light-on-surface-muted dark:text-dark-on-surface-muted" />
          <span className="w-7 h-7 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center">
            <Check className="w-4 h-4 stroke-[2.5]" />
          </span>
        </div>
      </div>
      <Sparkles className="absolute left-2 top-5 w-4 h-4 text-coral" />
    </div>
  );
}

export function WorkspaceNotebookIllustration() {
  const t = useT();
  return (
    <div
      aria-label={t('Workspace notebook illustration')}
      className="relative w-56 h-40 flex items-center justify-center select-none"
    >
      <div className="absolute right-4 top-3 w-16 h-16 rounded-full bg-primary-container dark:bg-dark-surface-container" />
      <div className="absolute left-5 bottom-3 w-11 h-11 rounded-xl bg-mint-container -rotate-12" />
      <div className="absolute left-10 top-4 w-4 h-4 rounded-full bg-amber-container" />
      <div className="relative z-10 w-28 h-32 rounded-xl bg-light-surface dark:bg-dark-surface border-2 border-light-on-surface dark:border-dark-on-surface p-3.5 flex flex-col justify-between shadow-sm">
        <div className="flex flex-col gap-2">
          <span className="w-full h-1 rounded-full bg-lavender" />
          <span className="w-4/5 h-1 rounded-full bg-light-border dark:bg-dark-border" />
          <span className="w-5/6 h-1 rounded-full bg-light-border dark:bg-dark-border" />
        </div>
        <div className="flex items-center justify-between">
          <NotebookPen className="w-5 h-5 text-light-on-surface-muted dark:text-dark-on-surface-muted" />
          <span className="w-8 h-8 -mr-5 -mb-5 rounded-full bg-mint border-2 border-light-on-surface dark:border-dark-on-surface text-dark-on-primary inline-flex items-center justify-center">
            <Check className="w-4 h-4 stroke-[2.6]" />
          </span>
        </div>
      </div>
      <Sparkles className="absolute left-4 top-12 w-4 h-4 text-coral" />
    </div>
  );
}
