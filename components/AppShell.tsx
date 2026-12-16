'use client';

import { Input } from '@/components/ui/input';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  Contrast,
  FileText,
  Folder,
  Globe,
  Hexagon,
  Inbox,
  LayoutDashboard,
  Maximize2,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Rocket,
  Search,
  Settings,
  Share2,
  Sun,
  Terminal,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { AccountBadge } from '@/components/auth/AccountBadge';
import { Avatar } from '@/components/Avatar';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { RoutePageViewport } from '@/components/RouteTransitionManager';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import { CreateTaskDialog } from '@/components/CreateTaskDialog';
import { TaskDrawer } from '@/components/TaskDrawer';
import { TaskSaveStatus } from '@/components/TaskParts';
import { CreateProjectDialog, WorkspaceSettingsDialog } from '@/components/WorkspaceDialogs';

interface AppShellProps {
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Workspace Dashboard',
  '/tasks': 'My Tasks',
  '/docs': 'Documentation',
  '/calendar': 'Calendar',
  '/time': 'Time Tracking',
  '/reports': 'Reports',
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useTransitionRouter();
  const {
    theme,
    toggleTheme,
    density,
    setDensity,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    workspaceDocs,
    activeDoc,
    setActiveDocId,
    createDocPage,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    openTaskDrawer,
    commandPaletteOpen,
    openCommandPalette,
    closeCommandPalette,
    openCreateTaskModal,
    createProjectModalOpen,
    openCreateProjectModal,
    closeCreateProjectModal,
    settingsModalOpen,
    openSettingsModal,
    closeSettingsModal,
    toastMessage,
    showToast,
  } = useOrdexa();
  const { workspaces, activeWorkspace, projects, switchWorkspace } = useWorkspaces();
  const { tasks } = useTasks();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [coreExpanded, setCoreExpanded] = useState(true);
  const [commandQuery, setCommandQuery] = useState('');

  const isStandaloneWorkspacePicker = pathname === '/workspaces';

  const openTaskCount = useMemo(
    () => tasks.filter((t) => t.status !== 'done' && t.kind === 'task').length,
    [tasks]
  );

  // Command palette filtered results
  const commandResults = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    const taskMatches = tasks
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q))
      .slice(0, 4);
    const docMatches = workspaceDocs
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .slice(0, 3);
    return { taskMatches, docMatches };
  }, [commandQuery, tasks, workspaceDocs]);

  useEffect(() => {
    if (!notifOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-notif-zone="true"]')) return;
      setNotifOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  if (isStandaloneWorkspacePicker || !activeWorkspace) {
    return (
      <>
        <RoutePageViewport fullscreen>{children}</RoutePageViewport>
        <ToastBanner message={toastMessage} />
      </>
    );
  }

  const isTaskDetailRoute = pathname.startsWith('/tasks/');
  const activeTaskRouteKey = isTaskDetailRoute ? decodeURIComponent(pathname.replace('/tasks/', '')).toUpperCase() : null;
  const pageBreadcrumb = isTaskDetailRoute ? activeTaskRouteKey || 'Task' : ROUTE_TITLES[pathname] || 'Workspace';
  const isJournalDocActive =
    pathname === '/docs' && (activeDoc?.docKind === 'journal' || activeDoc?.icon === 'book');

  const handleSwitchWorkspace = async (id: string) => {
    setWsDropdownOpen(false);
    try {
      await switchWorkspace(id);
    } catch {
      showToast("Couldn't open that workspace. Try again.");
    }
  };

  const handlePrimaryCta = () => {
    if (pathname === '/tasks' || isTaskDetailRoute) {
      openCreateTaskModal('task');
    } else if (pathname === '/docs') {
      createDocPage(undefined, isJournalDocActive ? 'journal' : 'doc');
    } else {
      openCreateProjectModal();
    }
  };

  const primaryCtaLabel =
    pathname === '/tasks' || isTaskDetailRoute
      ? 'New task'
      : pathname === '/docs'
      ? isJournalDocActive
        ? 'New journal'
        : 'New page'
      : 'Create project';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface">
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center">
              <Hexagon className="w-4 h-4 stroke-[2.2]" />
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {isTaskDetailRoute
                ? activeTaskRouteKey || 'Task'
                : pathname === '/tasks'
                ? 'My tasks'
                : pathname === '/docs'
                ? isJournalDocActive
                  ? 'Dev journal'
                  : 'Ordexa Docs'
                : 'Ordexa'}
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDensity(density === 'comfortable' ? 'compact' : 'comfortable')}
            aria-label="Toggle interface density"
            title="Toggle Compact / Comfortable"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            <Zap className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Open command palette"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-notif-zone="true"
            onClick={() => setNotifOpen((p) => !p)}
            aria-label="Open notifications"
            aria-expanded={notifOpen}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-coral" />}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-light-on-surface/40 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen overflow-y-auto bg-light-sidebar dark:bg-dark-sidebar border-r border-light-border dark:border-dark-border flex flex-col justify-between transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'w-[264px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col gap-4 p-3">
          {/* Workspace Switcher & Collapse (shadcn Popover) */}
          <Popover open={wsDropdownOpen} onOpenChange={setWsDropdownOpen}>
            <div className="relative flex items-center justify-between gap-1">
              <PopoverAnchor asChild>
                <div
                  className={`flex items-center gap-2.5 px-2 py-1 flex-1 min-w-0 ${
                    sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setWsDropdownOpen((p) => !p)}
                    title={activeWorkspace.name}
                    className="w-8 h-8 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center shrink-0"
                  >
                    <Hexagon className="w-4 h-4 stroke-[2.2]" />
                  </button>
                  {!sidebarCollapsed && (
                    <div className="flex flex-col min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setWsDropdownOpen((p) => !p)}
                        className="flex items-center gap-1 font-headline text-title-md text-light-on-sidebar dark:text-dark-on-sidebar truncate whitespace-nowrap text-left hover:text-light-primary dark:hover:text-dark-primary transition-colors"
                      >
                        <span className="truncate">{activeWorkspace.name}</span>
                        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      </button>
                      <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate whitespace-nowrap">
                        {activeWorkspace.category}
                      </span>
                    </div>
                  )}
                </div>
              </PopoverAnchor>

              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors shrink-0"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation drawer"
                className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <X className="w-4 h-4" />
              </button>

              <PopoverContent align="start" sideOffset={8} className="w-60 p-2 flex flex-col gap-1">
                <span className="px-2 py-1 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Switch workspace
                </span>
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => handleSwitchWorkspace(ws.id)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors ${
                      ws.id === activeWorkspace.id
                        ? 'bg-primary-container text-on-primary-container font-semibold'
                        : 'hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-md truncate">{ws.name}</span>
                    {ws.id === activeWorkspace.id && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                ))}
                <div className="border-t border-light-border dark:border-dark-border mt-1 pt-1">
                  {activeWorkspace.role === 'owner' && (
                    <button
                      type="button"
                      onClick={() => {
                        setWsDropdownOpen(false);
                        setMobileMenuOpen(false);
                        openSettingsModal();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Invite people</span>
                    </button>
                  )}
                  <Link
                    href="/workspaces"
                    onClick={() => {
                      setWsDropdownOpen(false);
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    <Globe className="w-4 h-4" />
                    <span>All workspaces</span>
                  </Link>
                </div>
              </PopoverContent>
            </div>
          </Popover>

          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={openCommandPalette}
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-lavender transition-colors ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span className="font-body text-body-sm whitespace-nowrap">Jump to anything...</span>}
            </span>
            {!sidebarCollapsed && (
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                ⌘K
              </kbd>
            )}
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="flex flex-col gap-1">
            <SidebarLink
              href="/workspaces"
              icon={<Globe className="w-[18px] h-[18px] shrink-0" />}
              label="Global overview"
              active={false}
              collapsed={sidebarCollapsed}
              onClick={() => setMobileMenuOpen(false)}
            />
            <SidebarLink
              href="/"
              icon={<LayoutDashboard className="w-[18px] h-[18px] shrink-0" />}
              label="Dashboard"
              active={pathname === '/'}
              collapsed={sidebarCollapsed}
              onClick={() => setMobileMenuOpen(false)}
            />
            <SidebarLink
              href="/tasks"
              icon={<CheckCircle2 className="w-[18px] h-[18px] shrink-0" />}
              label="My tasks"
              active={pathname === '/tasks'}
              collapsed={sidebarCollapsed}
              onClick={() => setMobileMenuOpen(false)}
              badge={
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
                  {openTaskCount}
                </span>
              }
            />
            <button
              type="button"
              data-notif-zone="true"
              aria-expanded={notifOpen}
              onClick={() => {
                setMobileMenuOpen(false);
                setNotifOpen((p) => !p);
              }}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Inbox className="w-[18px] h-[18px] shrink-0" />
                {!sidebarCollapsed && <span className="font-label text-label-lg whitespace-nowrap">Inbox</span>}
              </span>
              {!sidebarCollapsed && (
                <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                  {unreadCount > 0 && <span className="w-2 h-2 rounded-full bg-coral" />}
                  <span>{unreadCount}</span>
                </span>
              )}
            </button>
            <SidebarLink
              href="/calendar"
              icon={<Calendar className="w-[18px] h-[18px] shrink-0" />}
              label="Calendar"
              active={pathname === '/calendar'}
              collapsed={sidebarCollapsed}
              onClick={() => setMobileMenuOpen(false)}
            />
            <SidebarLink
              href="/docs"
              icon={<BookOpen className="w-[18px] h-[18px] shrink-0" />}
              label="Dev journal"
              active={isJournalDocActive}
              collapsed={sidebarCollapsed}
              onClick={() => {
                const journal = workspaceDocs.find((d) => d.docKind === 'journal' || d.icon === 'book');
                if (journal) setActiveDocId(journal.id);
                setMobileMenuOpen(false);
              }}
            />
            <SidebarLink
              href="/reports"
              icon={<BarChart3 className="w-[18px] h-[18px] shrink-0" />}
              label="Reports"
              active={pathname === '/reports'}
              collapsed={sidebarCollapsed}
              onClick={() => setMobileMenuOpen(false)}
            />
          </nav>

          {/* Nested Projects Tree */}
          <div className="flex flex-col gap-1 pt-2 border-t border-light-border dark:border-dark-border">
            {!sidebarCollapsed && (
              <div className="px-3 py-1 flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide">
                  Projects
                </span>
                <button
                  type="button"
                  onClick={openCreateProjectModal}
                  aria-label="Create project"
                  className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}

            {projects.map((proj, idx) => {
              const isPrimaryProj = idx === 0;
              const IconComp =
                proj.icon === 'rocket'
                  ? Rocket
                  : proj.icon === 'globe'
                  ? Globe
                  : proj.icon === 'terminal'
                  ? Terminal
                  : FileText;
              const toneClass =
                proj.tone === 'primary'
                  ? 'bg-primary-container text-on-primary-container'
                  : proj.tone === 'sky'
                  ? 'bg-sky-container text-on-sky-container'
                  : proj.tone === 'mint'
                  ? 'bg-mint-container text-on-mint-container'
                  : 'bg-amber-container text-on-amber-container';

              if (isPrimaryProj) {
                const projectTasks = tasks.filter((t) => t.projectId === proj.id && t.status !== 'done');
                return (
                  <div key={proj.id}>
                    <button
                      type="button"
                      onClick={() => setCoreExpanded((p) => !p)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 transition-colors ${
                        sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className={`w-5 h-5 rounded inline-flex items-center justify-center shrink-0 ${toneClass}`}>
                          <IconComp className="w-3.5 h-3.5" />
                        </span>
                        {!sidebarCollapsed && (
                          <span className="font-label text-label-md truncate">{proj.name}</span>
                        )}
                      </span>
                      {!sidebarCollapsed && (
                        <ChevronDown
                          className={`w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted transition-transform ${
                            coreExpanded ? '' : '-rotate-90'
                          }`}
                        />
                      )}
                    </button>
                    {!sidebarCollapsed && coreExpanded && (
                      <div className="pl-7 pr-1 pt-1 flex flex-col gap-0.5">
                        <Link
                          href="/"
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md transition-colors ${
                            pathname === '/'
                              ? 'text-light-primary dark:text-dark-primary bg-primary-container/50 font-label text-label-md'
                              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-body text-body-sm'
                          }`}
                        >
                          Overview
                        </Link>
                        <Link
                          href="/tasks"
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-md transition-colors ${
                            pathname === '/tasks'
                              ? 'text-light-primary dark:text-dark-primary bg-primary-container/50 font-label text-label-md'
                              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-body text-body-sm'
                          }`}
                        >
                          <span>Tasks</span>
                          <span className="font-mono text-mono-sm tabular-nums">
                            {projectTasks.filter((t) => t.kind === 'task').length}
                          </span>
                        </Link>
                        <Link
                          href="/tasks?filter=bugs"
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-body text-body-sm"
                        >
                          <span>Bugs</span>
                          <span className="font-mono text-mono-sm text-on-coral-container dark:text-coral tabular-nums">
                            {projectTasks.filter((t) => t.kind === 'bug').length}
                          </span>
                        </Link>
                        <Link
                          href="/docs"
                          onClick={() => {
                            const regularDoc = workspaceDocs.find(
                              (d) => d.docKind !== 'journal' && d.icon !== 'book'
                            );
                            if (regularDoc && isJournalDocActive) setActiveDocId(regularDoc.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md transition-colors ${
                            pathname === '/docs' && !isJournalDocActive
                              ? 'text-light-primary dark:text-dark-primary bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm font-label text-label-md'
                              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-body text-body-sm'
                          }`}
                        >
                          Documentation
                        </Link>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={proj.id}
                  href="/tasks"
                  onClick={() => {
                    showToast(`Opened ${proj.name}`);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors ${
                    sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={`w-5 h-5 rounded inline-flex items-center justify-center shrink-0 ${toneClass}`}>
                      <IconComp className="w-3.5 h-3.5" />
                    </span>
                    {!sidebarCollapsed && <span className="font-label text-label-md truncate">{proj.name}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-light-border dark:border-dark-border flex flex-col gap-1.5">
          <button
            type="button"
            onClick={openSettingsModal}
            className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!sidebarCollapsed && <span className="font-label text-label-lg whitespace-nowrap">Settings</span>}
          </button>
          <div className={`px-2 py-1.5 ${sidebarCollapsed ? 'lg:px-0' : ''}`}>
            <AccountBadge collapsed={sidebarCollapsed} />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Desktop Top Utility Bar */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-6 py-3 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border sticky top-0 z-20">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0">
            <Link
              href="/workspaces"
              className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap"
            >
              {activeWorkspace.name}
            </Link>
            <ChevronRight className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0" />
            {pathname === '/docs' ? (
              <>
                <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted whitespace-nowrap">
                  {isJournalDocActive ? 'Dev journal' : 'Documentation'}
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0" />
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {activeDoc ? activeDoc.title || 'Untitled page' : 'No pages yet'}
                </span>
              </>
            ) : isTaskDetailRoute ? (
              <>
                <Link
                  href="/tasks"
                  className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap"
                >
                  My Tasks
                </Link>
                <ChevronRight className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0" />
                <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary whitespace-nowrap">
                  {activeTaskRouteKey}
                </span>
              </>
            ) : (
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                {pageBreadcrumb}
              </span>
            )}
          </nav>

          <div className="flex items-center gap-3 relative shrink-0">
            {activeTaskRouteKey ? (
              <TaskSaveStatus taskKey={activeTaskRouteKey} />
            ) : pathname === '/docs' ? (
              <span className="font-label text-label-sm text-on-mint-container dark:text-mint whitespace-nowrap">
                Saved
              </span>
            ) : (
              <div
                className="inline-flex items-center p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border gap-1"
                role="group"
                aria-label="Interface density"
              >
                <button
                  type="button"
                  onClick={() => setDensity('comfortable')}
                  className={`px-2.5 py-1 rounded-md font-label text-label-sm whitespace-nowrap transition-colors ${
                    density === 'comfortable'
                      ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  Comfortable
                </button>
                <button
                  type="button"
                  onClick={() => setDensity('compact')}
                  className={`px-2.5 py-1 rounded-md font-label text-label-sm whitespace-nowrap transition-colors ${
                    density === 'compact'
                      ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  Compact
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch theme mode"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="font-label text-label-md">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {pathname === '/docs' ? (
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }
                  showToast('Copied share link');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-4 h-4" />
                <span className="font-label text-label-md">Share</span>
              </button>
            ) : (
              <button
                type="button"
                data-notif-zone="true"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Open notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-coral" />}
              </button>
            )}

            <button
              type="button"
              onClick={handlePrimaryCta}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="font-label text-label-lg">{primaryCtaLabel}</span>
            </button>

            {/* Notification Inbox Popover */}
            {notifOpen && (
              <div
                data-notif-zone="true"
                role="dialog"
                aria-label="Inbox notifications"
                className="absolute right-0 top-12 w-80 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-xl p-4 z-40"
              >
                <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Inbox ({unreadCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                      setNotifOpen(false);
                    }}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="flex flex-col gap-3 pt-3">
                  {notifications.length === 0 && (
                    <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      No notifications yet
                    </p>
                  )}
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.taskKey) {
                          openTaskDrawer(n.taskKey);
                        } else if (n.docId) {
                          setActiveDocId(n.docId);
                          router.push('/docs');
                        } else {
                          router.push(n.targetRoute);
                        }
                      }}
                      className="flex items-start gap-2.5 text-left rounded-lg p-1.5 hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      <Avatar memberId={n.authorId} size="md" className="mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {n.message}{' '}
                          {n.highlight && (
                            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                              {n.highlight}
                            </span>
                          )}
                        </p>
                        <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {n.timeAgo}
                          {n.unread ? ' · Unread' : ''}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Notification Popover */}
        {notifOpen && (
          <div
            data-notif-zone="true"
            role="dialog"
            aria-label="Inbox notifications"
            className="lg:hidden fixed right-4 top-16 w-[calc(100%-2rem)] max-w-sm bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-xl p-4 z-50"
          >
            <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Inbox ({unreadCount})
              </span>
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsRead();
                  setNotifOpen(false);
                }}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary"
              >
                Mark all read
              </button>
            </div>
            <div className="flex flex-col gap-3 pt-3">
              {notifications.length === 0 && (
                <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  No notifications yet
                </p>
              )}
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    setNotifOpen(false);
                    if (n.taskKey) {
                      openTaskDrawer(n.taskKey);
                    } else if (n.docId) {
                      setActiveDocId(n.docId);
                      router.push('/docs');
                    } else {
                      router.push(n.targetRoute);
                    }
                  }}
                  className="flex items-start gap-2.5 text-left rounded-lg p-1.5 hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                >
                  <Avatar memberId={n.authorId} size="md" className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                      {n.message}{' '}
                      {n.highlight && (
                        <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                          {n.highlight}
                        </span>
                      )}
                    </p>
                    <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {n.timeAgo}
                      {n.unread ? ' · Unread' : ''}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <RoutePageViewport>{children}</RoutePageViewport>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border px-3 py-1.5 flex items-center justify-around"
      >
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 px-2 py-1 ${
            pathname === '/'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="font-label text-label-sm">Home</span>
        </Link>
        <Link
          href="/tasks"
          className={`flex flex-col items-center gap-0.5 px-2 py-1 ${
            pathname === '/tasks'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
          }`}
        >
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-label text-label-sm">Tasks</span>
        </Link>
        <button
          type="button"
          onClick={openCommandPalette}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-md"
          aria-label="Command palette"
        >
          <Zap className="w-5 h-5" />
        </button>
        <Link
          href="/docs"
          className={`flex flex-col items-center gap-0.5 px-2 py-1 ${
            pathname === '/docs'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span className="font-label text-label-sm">Docs</span>
        </Link>
        <Link
          href="/workspaces"
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-light-on-surface-muted dark:text-dark-on-surface-muted"
        >
          <Folder className="w-5 h-5" />
          <span className="font-label text-label-sm">Spaces</span>
        </Link>
      </nav>

      {/* Command Palette Modal (Cmd+K, shadcn Dialog) */}
      <Dialog open={commandPaletteOpen} onOpenChange={(open) => (!open ? closeCommandPalette() : openCommandPalette())}>
        <DialogContent
          hideClose
          aria-label="Command palette"
          className="top-[14%] translate-y-0 max-w-xl p-0 gap-0 overflow-hidden"
        >
          <DialogTitle className="sr-only">Command palette</DialogTitle>
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-light-border dark:border-dark-border">
            <Search className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" />
            <Input variant="inline"
              type="text"
              autoFocus
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              aria-label="Search commands, projects, tasks, and docs"
              placeholder="Type a command or search projects, tasks, docs..."
              className="w-full bg-transparent border-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted"
            />
            <button
              type="button"
              onClick={closeCommandPalette}
              className="px-2 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
            >
              ESC
            </button>
          </div>
          <div className="p-2 flex flex-col gap-1 max-h-80 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                closeCommandPalette();
                openCreateTaskModal('task');
              }}
              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left"
            >
              <span className="flex items-center gap-2.5">
                <CirclePlus className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span className="font-label text-label-md">Create new task</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                C
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeCommandPalette();
                toggleTheme();
              }}
              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left"
            >
              <span className="flex items-center gap-2.5">
                <Contrast className="w-4 h-4 text-amber" />
                <span className="font-label text-label-md">Toggle Light / Dark theme</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                ⌘T
              </span>
            </button>

            {commandResults.taskMatches.length > 0 && (
              <div className="pt-2 mt-1 border-t border-light-border dark:border-dark-border flex flex-col gap-0.5">
                <span className="px-3 py-1 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Tasks
                </span>
                {commandResults.taskMatches.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        closeCommandPalette();
                        router.push(`/tasks/${t.key}`);
                      }}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-0.5"
                    >
                      <Rocket className="w-4 h-4 text-sky shrink-0" />
                      <span className="font-label text-label-md truncate">
                        {t.key}: {t.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          closeCommandPalette();
                          openTaskDrawer(t.key);
                        }}
                        className="px-2 py-0.5 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary"
                      >
                        Peek
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeCommandPalette();
                          router.push(`/tasks/${t.key}`);
                        }}
                        className="px-2 py-0.5 rounded bg-primary-container text-on-primary-container font-mono text-mono-sm"
                      >
                        Page
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {commandResults.docMatches.length > 0 && (
              <div className="pt-2 mt-1 border-t border-light-border dark:border-dark-border flex flex-col gap-0.5">
                <span className="px-3 py-1 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Docs
                </span>
                {commandResults.docMatches.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setActiveDocId(d.id);
                      closeCommandPalette();
                      router.push('/docs');
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-lavender shrink-0" />
                      <span className="font-label text-label-md truncate">{d.title}</span>
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0">
                      Doc
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <TaskDrawer />
      <CreateTaskDialog />
      <CreateProjectDialog open={createProjectModalOpen} onClose={closeCreateProjectModal} />
      <WorkspaceSettingsDialog open={settingsModalOpen} onClose={closeSettingsModal} />

      <ToastBanner message={toastMessage} />
    </div>
  );
}

function SidebarLink({
  href,
  icon,
  label,
  active,
  collapsed,
  badge,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  collapsed: boolean;
  badge?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors ${
        collapsed ? 'lg:justify-center lg:px-0' : ''
      } ${
        active
          ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary border border-light-border dark:border-dark-border shadow-sm'
          : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface'
      }`}
    >
      <span className="flex items-center gap-2.5">
        {icon}
        {!collapsed && <span className="font-label text-label-lg whitespace-nowrap">{label}</span>}
      </span>
      {!collapsed && badge}
    </Link>
  );
}

export function ToastBanner({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.16 }}
          className="fixed bottom-20 lg:bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-light-on-surface dark:bg-dark-surface text-light-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-mint shrink-0" />
          <span className="font-label text-label-md">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
