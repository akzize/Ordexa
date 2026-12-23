'use client';

import { Input } from '@/components/ui/input';

import React, { useEffect, useMemo, useState } from 'react';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import { BookOpen, FileText, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDocs } from '@/context/DocContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { Avatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/FormDialog';
import { NotionBlockEditor } from '@/components/NotionBlockEditor';
import { Button } from '@/components/ui/button';
import { StyledSelect } from '@/components/ui/select';
import { isJournal } from '@/lib/docs';
import { useT } from '@/lib/i18n';
import { timeLabel } from '@/lib/tasks';
import type { DocPage } from '@/types/ordexa';

/** Saved, saving, not saved, or the warning that someone else saved the page in between. */
function DocSaveStatus({ doc }: { doc: DocPage }) {
  const t = useT();
  const { user } = useAuth();
  const { memberName } = useWorkspaces();
  const { saveStatus, retrySave, resolveConflict } = useDocs();
  const status = saveStatus(doc.id);

  if (status.state === 'conflict') {
    const byMe = user !== null && status.byId === String(user.id);
    return (
      <div
        role="alert"
        className="w-full rounded-xl border border-amber/60 bg-amber-container/60 dark:bg-dark-surface-container p-3 flex flex-col gap-2"
      >
        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
          {byMe
            ? t('You saved this page in another window while editing it here.')
            : t('{name} saved this page while you were editing it.', {
                name: status.byId ? memberName(status.byId) : t('Someone else'),
              })}{' '}
          {t('Keeping your version replaces their changes. Using theirs drops what you typed.')}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => resolveConflict(doc.id, 'mine')}>
            {t('Keep my version')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => resolveConflict(doc.id, 'theirs')}>
            {t('Use their version')}
          </Button>
        </div>
      </div>
    );
  }
  if (status.state === 'failed') {
    return (
      <span role="alert" className="inline-flex items-center gap-2 font-label text-label-sm">
        <span className="text-on-coral-container dark:text-coral" title={status.problem}>
          {t('Not saved')}
        </span>
        <button
          type="button"
          onClick={() => retrySave(doc.id)}
          className="text-light-primary dark:text-dark-primary hover:underline"
        >
          {t('Try again')}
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
      {status.state === 'saved' ? t('Saved') : t('Saving…')}
    </span>
  );
}

function DeleteDocButton({ doc }: { doc: DocPage }) {
  const t = useT();
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspaces();
  const { deleteDoc } = useDocs();
  const { showToast } = useOrdexa();
  const [asking, setAsking] = useState(false);

  const canDelete = (user !== null && doc.authorId === String(user.id)) || activeWorkspace?.role === 'owner';
  if (!canDelete) return null;
  const title = doc.title || t('Untitled page');

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setAsking(true)} aria-label={t('Delete page')}>
        <Trash2 />
        <span className="hidden sm:inline">{t('Delete')}</span>
      </Button>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title={t('Delete “{title}”?', { title })}
        confirmLabel={t('Delete page')}
        confirmingLabel={t('Deleting…')}
        onConfirm={async () => {
          await deleteDoc(doc.id);
          showToast(t('Deleted “{title}”', { title }));
        }}
      >
        {t("The page will be deleted for everyone in the workspace. You can't undo this.")}
      </ConfirmDialog>
    </>
  );
}

function CenteredNote({ children }: { children: React.ReactNode }) {
  return <main className="flex-1 p-8 flex flex-col items-center justify-center gap-3">{children}</main>;
}

export function ProjectDocsView() {
  const t = useT();
  const router = useTransitionRouter();
  const {
    docs,
    listStatus,
    reloadList,
    activeDoc,
    setActiveDocId,
    loadDoc,
    createDocPage,
    updateDoc,
  } = useDocs();
  const { openTaskDrawer, showToast } = useOrdexa();
  const { memberName } = useWorkspaces();
  const { tasks } = useTasks();

  const [slashSignal, setSlashSignal] = useState(0);
  // The page whose blocks could not be loaded.
  const [failedId, setFailedId] = useState<string | null>(null);

  const activeId = activeDoc?.id ?? null;
  const needsBlocks = activeDoc !== null && activeDoc.blocks === null;

  // The list comes without the blocks. The editor waits for them: what it saved would replace the real ones.
  useEffect(() => {
    if (!activeId || !needsBlocks) return;
    let cancelled = false;
    loadDoc(activeId).then(
      () => {
        if (!cancelled) setFailedId(null);
      },
      () => {
        if (!cancelled) setFailedId(activeId);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [activeId, needsBlocks, loadDoc]);

  const { docPages, journalPages } = useMemo(
    () => ({ docPages: docs.filter((d) => !isJournal(d)), journalPages: docs.filter(isJournal) }),
    [docs]
  );

  const blocks = activeDoc?.blocks ?? null;

  const wordStats = useMemo(() => {
    if (!activeDoc) return { words: 0, readMin: 1 };
    const text = [
      activeDoc.title,
      ...(blocks ?? []).map((b) =>
        [b.content, b.calloutTitle || '', ...(b.checklistItems?.map((i) => i.text) || [])].join(' ')
      ),
    ].join(' ');
    const words = Math.max(1, text.trim().split(/\s+/).filter(Boolean).length);
    const readMin = Math.max(1, Math.ceil(words / 220));
    return { words, readMin };
  }, [activeDoc, blocks]);

  const outlineHeadings = useMemo(
    () =>
      (blocks ?? []).filter((b) => (b.type === 'heading1' || b.type === 'heading2') && b.content.trim().length > 0),
    [blocks]
  );

  if (!activeDoc) {
    if (listStatus === 'loading') {
      return (
        <CenteredNote>
          <p role="status" className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {t('Loading…')}
          </p>
        </CenteredNote>
      );
    }
    if (listStatus === 'failed') {
      return (
        <CenteredNote>
          <p role="alert" className="font-title text-title-lg">
            {t("Couldn't load the docs.")}
          </p>
          <Button variant="outline" onClick={reloadList}>
            {t('Try again')}
          </Button>
        </CenteredNote>
      );
    }
    return (
      <CenteredNote>
        <p className="font-title text-title-lg">{t('No documentation pages yet')}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void createDocPage(t('Getting Started'), 'doc')}
            className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            {t('Create first doc')}
          </button>
          <button
            type="button"
            onClick={() => void createDocPage(t('Engineering Log'), 'journal')}
            className="px-4 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
          >
            {t('Create journal entry')}
          </button>
        </div>
      </CenteredNote>
    );
  }

  const journal = isJournal(activeDoc);
  const pageButton = (doc: DocPage) => {
    const isSelected = doc.id === activeDoc.id;
    const Icon = isJournal(doc) ? BookOpen : FileText;
    return (
      <button
        key={doc.id}
        type="button"
        onClick={() => setActiveDocId(doc.id)}
        aria-current={isSelected ? 'page' : undefined}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
          isSelected
            ? 'bg-primary-container text-on-primary-container font-label text-label-md'
            : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-body text-body-sm'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{doc.title || t('Untitled page')}</span>
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row">
      {/* Nested Docs & Developer Journal Sidebar (Desktop) */}
      <aside
        aria-label={t('Documentation and journal pages')}
        className="hidden md:flex w-64 border-r border-light-border dark:border-dark-border bg-light-surface/60 dark:bg-dark-surface/60 p-4 flex-col gap-5 shrink-0"
      >
        {/* Developer Journal Section */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide">
              {t('Developer Journal')}
            </span>
            <button
              type="button"
              onClick={() => void createDocPage(undefined, 'journal')}
              aria-label={t('Add journal entry')}
              title={t('New Dev Journal entry')}
              className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <nav className="flex flex-col gap-1">{journalPages.map(pageButton)}</nav>
        </div>

        {/* Project Docs Section */}
        <div className="flex flex-col gap-2 pt-3 border-t border-light-border dark:border-dark-border">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide">
              {t('Project Docs')}
            </span>
            <button
              type="button"
              onClick={() => void createDocPage(undefined, 'doc')}
              aria-label={t('Add doc page')}
              title={t('New documentation page')}
              className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <nav className="flex flex-col gap-1">{docPages.map(pageButton)}</nav>
        </div>
      </aside>

      {/* Notion / BlockNote Editor Main Canvas */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 lg:px-8 py-6 pb-24 lg:pb-12 flex flex-col gap-5">
        {/* Mobile Page Switcher */}
        <div className="md:hidden flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <StyledSelect
              ariaLabel={t('Select documentation or journal page')}
              value={activeDoc.id}
              onValueChange={setActiveDocId}
              className="w-full"
              groups={[
                ...(journalPages.length > 0
                  ? [
                      {
                        label: t('Developer Journal'),
                        options: journalPages.map((d) => ({ value: d.id, label: d.title || t('Untitled page') })),
                      },
                    ]
                  : []),
                {
                  label: t('Project Docs'),
                  options: docPages.map((d) => ({ value: d.id, label: d.title || t('Untitled page') })),
                },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => void createDocPage(undefined, journal ? 'journal' : 'doc')}
            aria-label={t('New page')}
            className="px-3 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
          >
            + {journal ? t('Journal') : t('Page')}
          </button>
        </div>

        {/* Playful Pastel Cover Header (Editable Meta) */}
        <div
          className={`rounded-2xl border border-light-border dark:border-dark-border p-4 flex flex-wrap items-center justify-between gap-3 ${
            journal ? 'bg-amber-container/50 dark:bg-dark-surface-container' : 'bg-primary-container/60 dark:bg-dark-surface-container'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="w-11 h-11 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-primary dark:text-dark-primary inline-flex items-center justify-center shadow-sm shrink-0">
              {journal ? <BookOpen className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <Input
                variant="inline"
                type="text"
                value={activeDoc.badgeText}
                onChange={(e) => updateDoc(activeDoc.id, { badgeText: e.target.value })}
                aria-label={t('Page category badge')}
                maxLength={255}
                className="w-full bg-transparent border-0 font-label text-label-sm text-on-primary-container dark:text-dark-primary"
              />
              <Input
                variant="inline"
                type="text"
                value={activeDoc.linkedInfo}
                onChange={(e) => updateDoc(activeDoc.id, { linkedInfo: e.target.value })}
                aria-label={t('Linked project or task')}
                maxLength={255}
                className="w-full bg-transparent border-0 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSlashSignal((s) => s + 1)}
            disabled={blocks === null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface hover:border-lavender transition-colors shrink-0 disabled:opacity-50"
          >
            <span>/ {t('Insert block')}</span>
          </button>
        </div>

        {/* Document / Journal Title & Author Meta */}
        <header className="flex flex-col gap-2.5">
          <Input
            variant="inline"
            type="text"
            value={activeDoc.title}
            onChange={(e) => updateDoc(activeDoc.id, { title: e.target.value })}
            aria-label={t('Document title')}
            placeholder={t('Untitled page')}
            maxLength={500}
            className="w-full bg-transparent border-0 font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface"
          />
          <div className="flex flex-wrap items-center gap-2.5 text-light-on-surface-muted dark:text-dark-on-surface-muted">
            <div className="flex items-center gap-1.5">
              <Avatar memberId={activeDoc.authorId ?? ''} size="sm" />
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {memberName(activeDoc.authorId ?? '')}
              </span>
            </div>
            <span aria-hidden="true">·</span>
            <span className="font-body text-body-sm">{timeLabel(activeDoc.updatedAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-mono-sm tabular-nums">
              {t.count(wordStats.words, '{count} word', '{count} words')} ·{' '}
              {t('{count} min read', { count: wordStats.readMin })}
            </span>
            <span aria-hidden="true">·</span>
            <DocSaveStatus doc={activeDoc} />
            <span className="ml-auto">
              <DeleteDocButton doc={activeDoc} />
            </span>
          </div>
        </header>

        {/* Full Notion-style Block Editor */}
        {blocks === null ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 py-2 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            <span>{failedId === activeDoc.id ? t("Couldn't load this page.") : t('Loading…')}</span>
            {failedId === activeDoc.id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFailedId(null);
                  loadDoc(activeDoc.id).catch(() => setFailedId(activeDoc.id));
                }}
              >
                {t('Try again')}
              </Button>
            )}
          </div>
        ) : (
          <NotionBlockEditor
            blocks={blocks}
            onChange={(nextBlocks) => updateDoc(activeDoc.id, { blocks: nextBlocks })}
            tasks={tasks}
            onOpenTaskDrawer={openTaskDrawer}
            onNavigateTaskPage={(key) => router.push(`/tasks/${key}`)}
            externalSlashSignal={slashSignal}
            showToast={showToast}
          />
        )}
      </main>

      {/* Right Table of Contents (xl desktop) */}
      <aside aria-label={t('Document outline')} className="hidden xl:flex w-56 p-6 flex-col gap-3 shrink-0">
        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide">
          {t('On this page')}
        </span>
        <nav className="flex flex-col gap-1.5 border-l border-light-border dark:border-dark-border pl-3">
          {outlineHeadings.length === 0 ? (
            <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t('Add headings to generate an outline')}
            </span>
          ) : (
            outlineHeadings.map((h, idx) => (
              <a
                key={h.id}
                href={`#heading-${h.id}`}
                className={
                  idx === 0
                    ? 'font-label text-label-md text-light-primary dark:text-dark-primary truncate'
                    : 'font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface truncate'
                }
              >
                {h.content}
              </a>
            ))
          )}
        </nav>
      </aside>
    </div>
  );
}
