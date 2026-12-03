'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  Hexagon,
  KeyRound,
  Moon,
  Plus,
  Rocket,
  Search,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { Avatar } from '@/components/Avatar';
import { FolderDoodleIllustration } from '@/components/Doodles';
import { WorkspaceCategory } from '@/types/ordexa';

export function WorkspaceSelectionView() {
  const router = useRouter();
  const { theme, toggleTheme, workspaces, switchWorkspace, createWorkspace, joinWorkspaceByCode, showToast } =
    useOrdexa();

  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const [wsName, setWsName] = useState('');
  const [wsCategory, setWsCategory] = useState<WorkspaceCategory>('Professional');
  const [wsDesc, setWsDesc] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const filteredWorkspaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
    );
  }, [workspaces, query]);

  const handleOpenWorkspace = (id: string) => {
    switchWorkspace(id);
    router.push('/');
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
            <Link
              href="/"
              className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap"
            >
              Global overview
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="font-label text-label-md">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <div className="flex items-center gap-2 pl-2 border-l border-light-border dark:border-dark-border">
              <Avatar memberId="maya" size="lg" />
              <span className="hidden sm:inline font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                Maya Lin
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Centered Workspace Picker */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-8 flex flex-col gap-6">
        {/* Hero Banner with Folder Doodle */}
        <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-6 md:p-8 flex items-center justify-between gap-6">
          <div className="flex flex-col gap-2.5 max-w-xl">
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
              {workspaces.length} workspaces available · Self-hosted edition
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Choose a workspace
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
              Jump back into your self-hosted teams, freelance client portals, or personal developer lab.
            </p>
          </div>

          <div className="hidden md:flex items-center justify-center shrink-0">
            <FolderDoodleIllustration />
          </div>
        </section>

        {/* Search + Create Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter workspaces..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted focus:outline-none focus:border-lavender"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4" />
              <span className="font-label text-label-lg">Join with code</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="font-label text-label-lg">Create workspace</span>
            </button>
          </div>
        </div>

        {/* Workspace Cards Grid */}
        {filteredWorkspaces.length === 0 ? (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-10 text-center flex flex-col items-center gap-3">
            <p className="font-title text-title-lg">No matching workspaces</p>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Try a different filter term or create a new workspace.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-4 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {filteredWorkspaces.map((ws) => {
              const IconComp =
                ws.icon === 'rocket' ? Rocket : ws.icon === 'briefcase' ? Briefcase : Terminal;
              const iconTone =
                ws.tone === 'primary'
                  ? 'bg-primary-container text-on-primary-container'
                  : ws.tone === 'sky'
                  ? 'bg-sky-container text-on-sky-container'
                  : 'bg-mint-container text-on-mint-container';
              const statusTone =
                ws.statusTone === 'mint'
                  ? 'bg-mint-container text-on-mint-container'
                  : ws.statusTone === 'sky'
                  ? 'bg-sky-container text-on-sky-container'
                  : 'bg-amber-container text-on-amber-container';

              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => handleOpenWorkspace(ws.id)}
                  className="text-left h-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 flex flex-col justify-between gap-5 hover:-translate-y-0.5 hover:border-lavender transition-all"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`w-12 h-12 rounded-xl inline-flex items-center justify-center shrink-0 ${iconTone}`}>
                        <IconComp className="w-6 h-6" />
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-md font-label text-label-sm whitespace-nowrap ${statusTone}`}>
                        {ws.statusLabel}
                      </span>
                    </div>
                    <div>
                      <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {ws.name}
                      </h2>
                      <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {ws.lastActiveLabel}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {ws.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-light-border dark:border-dark-border w-full">
                    <div className="flex -space-x-2">
                      {ws.memberIds.map((mId) => (
                        <Avatar key={mId} memberId={mId} size="md" ring />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary">
                      <span>Open</span>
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
            Ordexa Workspace Suite · Self-hosted team planning & documentation
          </span>
          <div className="flex items-center gap-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            <Link href="/" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Dashboard
            </Link>
            <Link href="/tasks" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Tasks
            </Link>
            <Link href="/docs" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Docs
            </Link>
          </div>
        </div>
      </footer>

      {/* Create Workspace Modal */}
      {createOpen && (
        <div
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create workspace"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-2xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md">Create workspace</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!wsName.trim()) return;
                createWorkspace(wsName, wsCategory, wsDesc);
                setCreateOpen(false);
                setWsName('');
                setWsDesc('');
                router.push('/');
              }}
              className="flex flex-col gap-3"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Workspace name</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder="e.g. Studio Violet"
                  className="px-3 py-2 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Category</span>
                <select
                  value={wsCategory}
                  onChange={(e) => setWsCategory(e.target.value as WorkspaceCategory)}
                  className="px-3 py-2 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-body text-body-md"
                >
                  <option value="Professional">Professional</option>
                  <option value="Freelance">Freelance</option>
                  <option value="Personal">Personal</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Description</span>
                <input
                  type="text"
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                  placeholder="Optional focus area..."
                  className="px-3 py-2 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-body text-body-md"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-border dark:border-dark-border">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Create workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join with Invite Code Modal */}
      {joinOpen && (
        <div
          onClick={() => setJoinOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Join workspace with invite code"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-2xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md">Join with invite code</h2>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinWorkspaceByCode(inviteCode)) {
                  setJoinOpen(false);
                  setInviteCode('');
                  router.push('/');
                } else {
                  showToast('Enter at least 4 characters');
                }
              }}
              className="flex flex-col gap-3"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Invite code</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Try ACME-2026 or NORTH-88"
                  className="px-3 py-2 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-mono text-mono-md uppercase"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-border dark:border-dark-border">
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="px-3 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Join workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
