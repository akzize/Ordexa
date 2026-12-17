'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import {
  ArrowRight,
  Briefcase,
  Hexagon,
  Layers,
  Link2,
  Moon,
  Plus,
  Rocket,
  Search,
  Sun,
  Terminal,
} from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { AccountBadge } from '@/components/auth/AccountBadge';
import { CreateWorkspaceDialog, JoinWorkspaceDialog } from '@/components/WorkspaceDialogs';
import { FolderDoodleIllustration } from '@/components/Doodles';
import { Input } from '@/components/ui/input';
import { useT } from '@/lib/i18n';

export function WorkspaceSelectionView() {
  const t = useT();
  const router = useTransitionRouter();
  const { theme, toggleTheme, showToast } = useOrdexa();
  const { workspaces, switchWorkspace } = useWorkspaces();

  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const [openingId, setOpeningId] = useState<string | null>(null);

  const filteredWorkspaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        t(w.category).toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
    );
  }, [workspaces, query, t]);

  const handleOpenWorkspace = async (id: string) => {
    setOpeningId(id);
    try {
      await switchWorkspace(id);
      router.push('/');
    } catch {
      showToast(t("Couldn't open that workspace. Try again."));
      setOpeningId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface">
      {/* Top Navigation Bar */}
      <header className="w-full border-b border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center justify-between gap-8">
          <Link href="/" className="flex items-center gap-2 whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center">
              <Hexagon className="w-4 h-4 stroke-[2.2]" />
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">Ordexa</span>
          </Link>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('Toggle theme')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="font-label text-label-md">{theme === 'dark' ? t('Light') : t('Dark')}</span>
            </button>
            <div className="pl-3 border-l border-light-border dark:border-dark-border">
              <AccountBadge nameClassName="hidden sm:flex" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Centered Workspace Picker */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-8 flex flex-col gap-6">
        {/* Hero Banner with Folder Doodle */}
        <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-6 md:p-8 flex items-center justify-between gap-6">
          <div className="flex flex-col gap-2.5 max-w-xl">
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {workspaces.length === 0 ? t('Create your first workspace') : t('Choose a workspace')}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
              {workspaces.length === 0
                ? t(
                    'A workspace holds your projects, tasks and the people you share them with. If someone invited you, join with the link they sent.'
                  )
                : t('Each workspace has its own projects, tasks and people.')}
            </p>
          </div>

          <div className="hidden md:flex items-center justify-center shrink-0">
            <FolderDoodleIllustration />
          </div>
        </section>

        {/* Search + Create Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {workspaces.length > 0 && (
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Filter workspaces...')}
                className="pl-9 pr-4 h-10 bg-light-surface dark:bg-dark-surface"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <Link2 className="w-4 h-4" />
              <span className="font-label text-label-lg">{t('Join with a link')}</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="font-label text-label-lg">{t('Create workspace')}</span>
            </button>
          </div>
        </div>

        {/* Workspace Cards Grid */}
        {workspaces.length === 0 ? null : filteredWorkspaces.length === 0 ? (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-10 text-center flex flex-col items-center gap-3">
            <p className="font-title text-title-lg">{t('No matching workspaces')}</p>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t('Try a different filter term or create a new workspace.')}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-4 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
            >
              {t('Clear filter')}
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {filteredWorkspaces.map((ws) => {
              const IconComp =
                ws.icon === 'rocket'
                  ? Rocket
                  : ws.icon === 'briefcase'
                  ? Briefcase
                  : ws.icon === 'layers'
                  ? Layers
                  : Terminal;
              const iconTone =
                ws.tone === 'primary'
                  ? 'bg-primary-container text-on-primary-container'
                  : ws.tone === 'sky'
                  ? 'bg-sky-container text-on-sky-container'
                  : ws.tone === 'mint'
                  ? 'bg-mint-container text-on-mint-container'
                  : 'bg-amber-container text-on-amber-container';

              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => handleOpenWorkspace(ws.id)}
                  disabled={openingId !== null}
                  className="text-left h-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 flex flex-col justify-between gap-5 hover:-translate-y-0.5 hover:border-lavender transition-all"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`w-12 h-12 rounded-xl inline-flex items-center justify-center shrink-0 ${iconTone}`}>
                        <IconComp className="w-6 h-6" />
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {ws.role === 'owner' ? t('Owner') : t('Member')}
                      </span>
                    </div>
                    <div>
                      <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {ws.name}
                      </h2>
                      <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {t(ws.category)}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {ws.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-light-border dark:border-dark-border w-full">
                    <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t.count(ws.projectsCount, '{count} project', '{count} projects')} ·{' '}
                      {t.count(ws.membersCount, '{count} person', '{count} people')}
                    </span>
                    <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary">
                      <span>{openingId === ws.id ? t('Opening…') : t('Open')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="w-full border-t border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface">
        <div className="max-w-5xl mx-auto px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {t('Ordexa Workspace Suite · Self-hosted team planning & documentation')}
          </span>
          <div className="flex items-center gap-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            <Link href="/" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              {t('Dashboard')}
            </Link>
            <Link href="/tasks" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              {t('Tasks')}
            </Link>
            <Link href="/docs" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              {t('Docs')}
            </Link>
          </div>
        </div>
      </footer>

      <CreateWorkspaceDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinWorkspaceDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
