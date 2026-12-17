'use client';

import { Input } from '@/components/ui/input';

import React, { useMemo, useState } from 'react';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import {
  BookOpen,
  Container,
  Database,
  FileText,
  Plus,
  Route,
  Terminal,
} from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { Avatar } from '@/components/Avatar';
import { NotionBlockEditor } from '@/components/NotionBlockEditor';
import { StyledSelect } from '@/components/ui/select';
import { useT, type Message } from '@/lib/i18n';

export function ProjectDocsView() {
  const t = useT();
  const router = useTransitionRouter();
  const {
    workspaceDocs,
    activeDoc,
    setActiveDocId,
    createDocPage,
    updateDocTitle,
    updateDocMeta,
    updateDocBlocks,
    openTaskDrawer,
    showToast,
  } = useOrdexa();
  const { memberName } = useWorkspaces();
  const { tasks } = useTasks();

  const [slashSignal, setSlashSignal] = useState(0);

  const { docPages, journalPages } = useMemo(() => {
    const journal = workspaceDocs.filter((d) => d.docKind === 'journal' || d.icon === 'book');
    const docs = workspaceDocs.filter((d) => d.docKind !== 'journal' && d.icon !== 'book');
    return { docPages: docs, journalPages: journal };
  }, [workspaceDocs]);

  const wordStats = useMemo(() => {
    if (!activeDoc) return { words: 0, readMin: 1 };
    const text = [
      activeDoc.title,
      ...activeDoc.blocks.map((b) =>
        [
          b.content,
          b.calloutTitle || '',
          ...(b.checklistItems?.map((i) => i.text) || []),
        ].join(' ')
      ),
    ].join(' ');
    const words = Math.max(1, text.trim().split(/\s+/).filter(Boolean).length);
    const readMin = Math.max(1, Math.ceil(words / 220));
    return { words, readMin };
  }, [activeDoc]);

  const outlineHeadings = useMemo(() => {
    if (!activeDoc) return [];
    return activeDoc.blocks.filter(
      (b) => (b.type === 'heading1' || b.type === 'heading2') && b.content.trim().length > 0
    );
  }, [activeDoc]);

  if (!activeDoc) {
    return (
      <main className="flex-1 p-8 flex flex-col items-center justify-center gap-3">
        <p className="font-title text-title-lg">{t('No documentation pages yet')}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => createDocPage(t('Getting Started'), 'doc')}
            className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            {t('Create first doc')}
          </button>
          <button
            type="button"
            onClick={() => createDocPage(t('Engineering Log'), 'journal')}
            className="px-4 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
          >
            {t('Create journal entry')}
          </button>
        </div>
      </main>
    );
  }

  const isJournal = activeDoc.docKind === 'journal' || activeDoc.icon === 'book';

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
              onClick={() => createDocPage(undefined, 'journal')}
              aria-label={t('Add journal entry')}
              title={t('New Dev Journal entry')}
              className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <nav className="flex flex-col gap-1">
            {journalPages.map((doc) => {
              const isSelected = doc.id === activeDoc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveDocId(doc.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-primary-container text-on-primary-container font-label text-label-md'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-body text-body-sm'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Project Docs Section */}
        <div className="flex flex-col gap-2 pt-3 border-t border-light-border dark:border-dark-border">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide">
              {t('Project Docs')}
            </span>
            <button
              type="button"
              onClick={() => createDocPage(undefined, 'doc')}
              aria-label={t('Add doc page')}
              title={t('New documentation page')}
              className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {docPages.map((doc) => {
              const isSelected = doc.id === activeDoc.id;
              const IconComp =
                doc.icon === 'terminal'
                  ? Terminal
                  : doc.icon === 'route'
                  ? Route
                  : doc.icon === 'container'
                  ? Container
                  : doc.icon === 'database'
                  ? Database
                  : FileText;

              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveDocId(doc.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-primary-container text-on-primary-container font-label text-label-md'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-body text-body-sm'
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </button>
              );
            })}
          </nav>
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
                        options: journalPages.map((d) => ({ value: d.id, label: d.title })),
                      },
                    ]
                  : []),
                {
                  label: t('Project Docs'),
                  options: docPages.map((d) => ({ value: d.id, label: d.title })),
                },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => createDocPage(undefined, isJournal ? 'journal' : 'doc')}
            aria-label={t('New page')}
            className="px-3 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
          >
            + {isJournal ? t('Journal') : t('Page')}
          </button>
        </div>

        {/* Playful Pastel Cover Header (Editable Meta) */}
        <div
          className={`rounded-2xl border border-light-border dark:border-dark-border p-4 flex flex-wrap items-center justify-between gap-3 ${
            isJournal
              ? 'bg-amber-container/50 dark:bg-dark-surface-container'
              : 'bg-primary-container/60 dark:bg-dark-surface-container'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="w-11 h-11 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-primary dark:text-dark-primary inline-flex items-center justify-center shadow-sm shrink-0">
              {isJournal ? <BookOpen className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <Input variant="inline"
                type="text"
                value={activeDoc.badgeText}
                onChange={(e) => updateDocMeta(activeDoc.id, { badgeText: e.target.value })}
                aria-label={t('Page category badge')}
                className="w-full bg-transparent border-0 font-label text-label-sm text-on-primary-container dark:text-dark-primary"
              />
              <Input variant="inline"
                type="text"
                value={activeDoc.linkedInfo}
                onChange={(e) => updateDocMeta(activeDoc.id, { linkedInfo: e.target.value })}
                aria-label={t('Linked project or task')}
                className="w-full bg-transparent border-0 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSlashSignal((s) => s + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface hover:border-lavender transition-colors shrink-0"
          >
            <span>/ {t('Insert block')}</span>
          </button>
        </div>

        {/* Document / Journal Title & Author Meta */}
        <header className="flex flex-col gap-2.5">
          <Input variant="inline"
            type="text"
            value={activeDoc.title}
            onChange={(e) => updateDocTitle(activeDoc.id, e.target.value)}
            aria-label={t('Document title')}
            placeholder={t('Untitled page')}
            className="w-full bg-transparent border-0 font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface"
          />
          <div className="flex flex-wrap items-center gap-2.5 text-light-on-surface-muted dark:text-dark-on-surface-muted">
            <div className="flex items-center gap-1.5">
              <Avatar memberId={activeDoc.authorId} size="sm" />
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {memberName(activeDoc.authorId)}
              </span>
            </div>
            <span aria-hidden="true">·</span>
            <span className="font-body text-body-sm">{t(activeDoc.updatedAtLabel as Message)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-mono-sm tabular-nums">
              {t.count(wordStats.words, '{count} word', '{count} words')} ·{' '}
              {t('{count} min read', { count: wordStats.readMin })}
            </span>
          </div>
        </header>

        {/* Full Notion-style Block Editor */}
        <NotionBlockEditor
          blocks={activeDoc.blocks}
          onChange={(nextBlocks) => updateDocBlocks(activeDoc.id, nextBlocks)}
          tasks={tasks}
          onOpenTaskDrawer={openTaskDrawer}
          onNavigateTaskPage={(key) => router.push(`/tasks/${key}`)}
          externalSlashSignal={slashSignal}
          showToast={showToast}
        />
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
