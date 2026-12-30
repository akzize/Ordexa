'use client';

import dynamic from 'next/dynamic';
import { useT } from '@/lib/i18n';
import type { DocBlock } from '@/types/ordexa';

export interface BlockEditorProps {
  /** Only for an opened page: give the editor a `key`, so that another page gets an editor of its own. */
  blocks: DocBlock[];
  onChange: (blocks: DocBlock[]) => void;
  /** Raise it to open the menu for a new block at the end of the page. */
  insertSignal?: number;
}

function EditorLoading() {
  const t = useT();
  return (
    <p role="status" className="py-2 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
      {t('Loading…')}
    </p>
  );
}

/** The editor for docs and task pages. It is large and needs a browser, so it is loaded when a page opens. */
export const BlockEditor = dynamic<BlockEditorProps>(() => import('@/components/BlockEditorCanvas'), {
  ssr: false,
  loading: EditorLoading,
});
