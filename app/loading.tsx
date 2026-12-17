'use client';

import { Loader2 } from 'lucide-react';
import { useT } from '@/lib/i18n';

export default function Loading() {
  const t = useT();
  return (
    <div className="flex-1 flex items-center justify-center min-h-[55vh] px-4">
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-lg">
        <span className="w-8 h-8 rounded-lg bg-primary-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
          <Loader2 className="w-4 h-4 animate-spin" />
        </span>
        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
          {t('Loading page')}
        </span>
      </div>
    </div>
  );
}
