'use client';

import React from 'react';
import Link from 'next/link';
import { Hexagon } from 'lucide-react';
import { LanguageSelect } from '@/components/LanguageSelect';
import { useT } from '@/lib/i18n';

interface AuthCardProps {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** For a page of text instead of a form. */
  wide?: boolean;
}

/** The centred card shared by every page outside the app shell. */
export function AuthCard({ title, description, children, footer, wide = false }: AuthCardProps) {
  const t = useT();
  const width = wide ? 'max-w-2xl' : 'max-w-[400px]';

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 px-4 py-10">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center">
          <Hexagon className="w-4 h-4 stroke-[2.2]" />
        </span>
        <span className="font-headline text-title-lg">Ordexa</span>
      </div>

      <div className={`w-full ${width} bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-6 md:p-8 flex flex-col gap-6`}>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-lg text-balance">{title}</h1>
          {description && (
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
              {description}
            </p>
          )}
        </div>
        {children}
      </div>

      {footer && (
        <div className={`${width} flex flex-col gap-2 text-center font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty`}>
          {footer}
        </div>
      )}

      <div className="flex items-center gap-4">
        <LanguageSelect />
        {!wide && (
          <Link
            href="/privacy"
            className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:underline"
          >
            {t('Privacy')}
          </Link>
        )}
      </div>
    </main>
  );
}

export const AUTH_LINK_CLASS = 'font-semibold text-light-primary dark:text-dark-primary hover:underline';

export function FormMessage({ tone, children }: { tone: 'error' | 'success'; children: React.ReactNode }) {
  const toneClass =
    tone === 'error'
      ? 'bg-destructive/10 text-destructive'
      : 'bg-mint-container text-on-mint-container';
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`px-3 py-2.5 rounded-lg font-body text-body-md ${toneClass}`}>
      {children}
    </p>
  );
}
