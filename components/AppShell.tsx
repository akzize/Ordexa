'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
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
  FileText,
  Folder,
  Globe,
  Hexagon,
  Inbox,
  LayoutDashboard,
  Maximize2,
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
} from 'lucide-react';
import { useDocs } from '@/context/DocContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { AccountBadge } from '@/components/auth/AccountBadge';
import { Avatar } from '@/components/Avatar';
import { SidebarTooltip, TooltipProvider } from '@/components/ui/tooltip';
import { CommandPalette } from '@/components/CommandPalette';
import { MobileNavigation } from '@/components/MobileNavigation';
import { isJournal } from '@/lib/docs';
import { currentGitHubResult } from '@/lib/github-connection';
import { useT, type Message } from '@/lib/i18n';
import { currentSocialResult } from '@/lib/social-auth';
import { projectTasksHref } from '@/lib/tasks';
import type { ProjectItem } from '@/types/ordexa';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RoutePageViewport } from '@/components/RouteTransitionManager';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import { CreateTaskDialog } from '@/components/CreateTaskDialog';
import { TaskDrawer } from '@/components/TaskDrawer';
import { TaskSaveStatus } from '@/components/TaskParts';
import { CreateProjectDialog, WorkspaceSettingsDialog } from '@/components/WorkspaceDialogs';

interface AppShellProps {
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<string, Message> = {
  '/': 'Workspace dashboard',
  '/tasks': 'My tasks',
  '/docs': 'Documentation',
  '/calendar': 'Calendar',
  '/time': 'Time tracking',
  '/reports': 'Reports',
};

export function AppShell({ children }: AppShellProps) {
  const t = useT();
  const pathname = usePathname();
  const router = useTransitionRouter();
  const {
    theme,
    toggleTheme,
    density,
    setDensity,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    openTaskDrawer,
    openCommandPalette,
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
  const { docs, activeDoc, setActiveDocId, createDocPage } = useDocs();
  const { workspaces, activeWorkspace, projects, switchWorkspace } = useWorkspaces();
  const { tasks } = useTasks();

  const [notifOpen, setNotifOpen] = useState(false);
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);

  const isStandaloneWorkspacePicker = pathname === '/workspaces';

  const openTaskCount = useMemo(
    () => tasks.filter((task) => task.status !== 'done' && task.kind === 'task').length,
    [tasks]
  );

  // Back from connecting a sign-in service or a GitHub account to the workspace,
  // which start in the settings. They show how it went.
  useEffect(() => {
    if (currentSocialResult() || currentGitHubResult()) openSettingsModal();
  }, [openSettingsModal]);

  useEffect(() => {
    if (!notifOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-notif-zone="true"]')) return;
      setNotifOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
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
  const pageBreadcrumb = isTaskDetailRoute ? activeTaskRouteKey || t('Task') : t(ROUTE_TITLES[pathname] ?? 'Workspace');
  const isJournalDocActive = pathname === '/docs' && activeDoc !== null && isJournal(activeDoc);

  const handleSwitchWorkspace = async (id: string) => {
    setWsDropdownOpen(false);
    try {
      await switchWorkspace(id);
      // The project in the address belongs to the workspace that was just left.
      if (
        id !== activeWorkspace.id &&
        window.location.pathname === '/tasks' &&
        new URLSearchParams(window.location.search).has('project')
      ) {
        router.replace('/tasks');
      }
    } catch {
      showToast(t("Couldn't open that workspace. Try again."));
    }
  };

  const openJournal = () => {
    const journal = docs.find(isJournal);
    if (journal) setActiveDocId(journal.id);
  };

  const openDocumentation = () => {
    if (activeDoc && !isJournal(activeDoc)) return;
    const doc = docs.find((item) => !isJournal(item));
    if (doc) setActiveDocId(doc.id);
  };

  const handlePrimaryCta = () => {
    if (pathname === '/tasks' || isTaskDetailRoute) {
      openCreateTaskModal('task');
    } else if (pathname === '/docs') {
      void createDocPage(undefined, isJournalDocActive ? 'journal' : 'doc');
    } else {
      openCreateProjectModal();
    }
  };

  const primaryCtaLabel =
    pathname === '/tasks' || isTaskDetailRoute
      ? t('New task')
      : pathname === '/docs'
      ? isJournalDocActive
        ? t('New journal')
        : t('New page')
      : t('Create project');

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface">
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center">
              <Hexagon className="w-4 h-4 stroke-[2.2]" />
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {isTaskDetailRoute
                ? activeTaskRouteKey || t('Task')
                : pathname === '/tasks'
                ? t('My tasks')
                : pathname === '/docs'
                ? isJournalDocActive
                  ? t('Dev journal')
                  : t('Ordexa Docs')
                : 'Ordexa'}
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label={t('Open command palette')}
            aria-keyshortcuts="Control+K Meta+K"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-notif-zone="true"
            onClick={() => setNotifOpen((p) => !p)}
            aria-label={t('Open notifications')}
            aria-expanded={notifOpen}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-coral" />}
          </button>
        </div>
      </header>

      <DesktopSidebar collapsed={sidebarCollapsed}>
        <div className="flex flex-col gap-4 p-3">
          {/* Workspace Switcher & Collapse (shadcn Popover) */}
          <Popover open={wsDropdownOpen} onOpenChange={setWsDropdownOpen}>
            <div className={`relative flex items-center justify-between gap-1 ${sidebarCollapsed ? 'flex-col gap-2' : ''}`}>
              <SidebarTooltip label={activeWorkspace.name} enabled={sidebarCollapsed}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={t('Switch workspace: {name}', { name: activeWorkspace.name })}
                    className={`flex min-w-0 items-center gap-2.5 rounded-lg text-left hover:text-primary focus-visible:outline-2 focus-visible:outline-ring ${sidebarCollapsed ? 'justify-center p-1' : 'flex-1 px-2 py-1'}`}
                  >
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Hexagon className="size-4 stroke-[2.2]" aria-hidden="true" />
                    </span>
                    {!sidebarCollapsed && (
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex min-w-0 items-center gap-1 font-headline text-title-md">
                          <span className="truncate">{activeWorkspace.name}</span>
                          <ChevronDown className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
                        </span>
                        <span className="truncate text-body-sm text-muted-foreground">{t(activeWorkspace.category)}</span>
                      </span>
                    )}
                  </button>
                </PopoverTrigger>
              </SidebarTooltip>

              <SidebarTooltip label={sidebarCollapsed ? t('Expand sidebar') : t('Collapse sidebar')}>
                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  aria-label={sidebarCollapsed ? t('Expand sidebar') : t('Collapse sidebar')}
                  className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors shrink-0"
                >
                  {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                </button>
              </SidebarTooltip>
              <PopoverContent align="start" sideOffset={8} className="w-60 p-2 flex flex-col gap-1">
                <span className="px-2 py-1 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t('Switch workspace')}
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
                        openSettingsModal();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{t('Invite people')}</span>
                    </button>
                  )}
                  <Link
                    href="/workspaces"
                    onClick={() => {
                      setWsDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    <Globe className="w-4 h-4" />
                    <span>{t('All workspaces')}</span>
                  </Link>
                </div>
              </PopoverContent>
            </div>
          </Popover>

          {/* Command Palette Trigger */}
          <SidebarTooltip label={t('Command palette')} enabled={sidebarCollapsed}>
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label={t('Open command palette')}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-lavender transition-colors ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <span className="flex items-center gap-2">
                <Search className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="font-body text-body-sm whitespace-nowrap">{t('Jump to anything...')}</span>}
              </span>
              {!sidebarCollapsed && (
                <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Ctrl/⌘ K
                </kbd>
              )}
            </button>

          </SidebarTooltip>

          {/* Primary Navigation */}
          <nav aria-label={t('Workspace navigation')} className="flex flex-col gap-1">
            {!sidebarCollapsed && <span className="px-3 py-1 font-label text-label-sm text-muted-foreground">{t('Workspace')}</span>}
            <SidebarLink
              href="/workspaces"
              icon={<Globe className="w-[18px] h-[18px] shrink-0" />}
              label={t('Workspaces')}
              active={false}
              collapsed={sidebarCollapsed}
            />
            <SidebarLink
              href="/"
              icon={<LayoutDashboard className="w-[18px] h-[18px] shrink-0" />}
              label={t('Dashboard')}
              active={pathname === '/'}
              collapsed={sidebarCollapsed}
            />
            <Suspense fallback={<TasksLink active={false} collapsed={sidebarCollapsed} count={openTaskCount} />}>
              <ActiveTasksLink projects={projects} pathname={pathname} collapsed={sidebarCollapsed} count={openTaskCount} />
            </Suspense>
            <SidebarTooltip label={t('Inbox')} enabled={sidebarCollapsed}>
              <button
                type="button"
                aria-label={t('Inbox')}
                data-notif-zone="true"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((p) => !p);
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Inbox className="w-[18px] h-[18px] shrink-0" />
                  {!sidebarCollapsed && <span className="font-label text-label-lg whitespace-nowrap">{t('Inbox')}</span>}
                </span>
                {!sidebarCollapsed && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {unreadCount > 0 && <span className="w-2 h-2 rounded-full bg-coral" />}
                    <span>{unreadCount}</span>
                  </span>
                )}
              </button>
            </SidebarTooltip>
            <SidebarLink
              href="/calendar"
              icon={<Calendar className="w-[18px] h-[18px] shrink-0" />}
              label={t('Calendar')}
              active={pathname === '/calendar'}
              collapsed={sidebarCollapsed}
            />
            <SidebarLink
              href="/docs"
              icon={<FileText className="size-[18px] shrink-0" />}
              label={t('Documentation')}
              active={pathname === '/docs' && !isJournalDocActive}
              collapsed={sidebarCollapsed}
              onClick={openDocumentation}
            />
            <SidebarLink
              href="/docs"
              icon={<BookOpen className="size-[18px] shrink-0" />}
              label={t('Dev journal')}
              active={isJournalDocActive}
              collapsed={sidebarCollapsed}
              onClick={openJournal}
            />
            <SidebarLink
              href="/reports"
              icon={<BarChart3 className="w-[18px] h-[18px] shrink-0" />}
              label={t('Reports')}
              active={pathname === '/reports'}
              collapsed={sidebarCollapsed}
            />
          </nav>

          <nav aria-label={t('Projects')} className="flex flex-col gap-1 border-t border-border pt-2">
            {!sidebarCollapsed && (
              <div className="flex items-center justify-between px-3 py-1">
                <span className="font-label text-label-sm text-muted-foreground">{t('Projects')}</span>
                <button type="button" onClick={openCreateProjectModal} aria-label={t('Create project')} className="rounded p-1 text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">
                  <Plus className="size-4" />
                </button>
              </div>
            )}
            <Suspense fallback={<ProjectLinks projects={projects} collapsed={sidebarCollapsed} />}>
              <ActiveProjectLinks projects={projects} collapsed={sidebarCollapsed} pathname={pathname} />
            </Suspense>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-light-border dark:border-dark-border flex flex-col gap-1.5">
          <SidebarTooltip label={t('Settings')} enabled={sidebarCollapsed}>
            <button
              type="button"
              aria-label={t('Settings')}
              onClick={openSettingsModal}
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <Settings className="w-[18px] h-[18px] shrink-0" />
              {!sidebarCollapsed && <span className="font-label text-label-lg whitespace-nowrap">{t('Settings')}</span>}
            </button>
          </SidebarTooltip>
          <div className={`px-2 py-1.5 ${sidebarCollapsed ? 'lg:px-0' : ''}`}>
            <AccountBadge collapsed={sidebarCollapsed} />
          </div>
        </div>
      </DesktopSidebar>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Desktop Top Utility Bar */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-6 py-3 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border sticky top-0 z-20">
          <nav aria-label={t('Breadcrumb')} className="flex items-center gap-2 min-w-0">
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
                  {isJournalDocActive ? t('Dev journal') : t('Documentation')}
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0" />
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {activeDoc ? activeDoc.title || t('Untitled page') : t('No pages yet')}
                </span>
              </>
            ) : isTaskDetailRoute ? (
              <>
                <Link
                  href="/tasks"
                  className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap"
                >
                  {t('My tasks')}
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
                {t('Saved')}
              </span>
            ) : (
              <div
                className="inline-flex items-center p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border gap-1"
                role="group"
                aria-label={t('Interface density')}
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
                  {t('Comfortable')}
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
                  {t('Compact')}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('Toggle theme')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="font-label text-label-md">{theme === 'dark' ? t('Light') : t('Dark')}</span>
            </button>

            {pathname === '/docs' ? (
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }
                  showToast(t('Link copied'));
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-4 h-4" />
                <span className="font-label text-label-md">{t('Share')}</span>
              </button>
            ) : (
              <button
                type="button"
                data-notif-zone="true"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label={t('Open notifications')}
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
                aria-label={t('Inbox')}
                className="absolute right-0 top-12 w-80 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-xl p-4 z-40"
              >
                <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {t('Inbox')} ({unreadCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                      setNotifOpen(false);
                    }}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                  >
                    {t('Mark all read')}
                  </button>
                </div>
                <div className="flex flex-col gap-3 pt-3">
                  {notifications.length === 0 && (
                    <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('No notifications yet')}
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
                          {t(n.timeAgo as Message)}
                          {n.unread && ` · ${t('Unread')}`}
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
            aria-label={t('Inbox')}
            className="lg:hidden fixed right-4 top-16 w-[calc(100%-2rem)] max-w-sm bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-xl p-4 z-50"
          >
            <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {t('Inbox')} ({unreadCount})
              </span>
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsRead();
                  setNotifOpen(false);
                }}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary"
              >
                {t('Mark all read')}
              </button>
            </div>
            <div className="flex flex-col gap-3 pt-3">
              {notifications.length === 0 && (
                <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t('No notifications yet')}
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
                      {t(n.timeAgo as Message)}
                      {n.unread && ` · ${t('Unread')}`}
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

      <MobileNavigation pathname={pathname} openDocumentation={openDocumentation} openJournal={openJournal} />
      <CommandPalette />

      <TaskDrawer />
      <CreateTaskDialog />
      <CreateProjectDialog open={createProjectModalOpen} onClose={closeCreateProjectModal} />
      <WorkspaceSettingsDialog open={settingsModalOpen} onClose={closeSettingsModal} />

      <ToastBanner message={toastMessage} />
    </div>
  );
}

function DesktopSidebar({ collapsed, children }: { collapsed: boolean; children: React.ReactNode }) {
  const t = useT();
  return (
    <TooltipProvider delayDuration={300}>
      <aside
        aria-label={t('Sidebar')}
        className={`sticky top-0 z-20 hidden h-dvh shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-sidebar text-sidebar-foreground motion-safe:transition-[width] lg:flex ${collapsed ? 'w-[72px]' : 'w-[264px]'}`}
      >
        {children}
      </aside>
    </TooltipProvider>
  );
}

const projectIcons = { rocket: Rocket, globe: Globe, terminal: Terminal, file: Folder };

/** Current on the full list and on a task's page, but not on one project's list: that project is current then. */
function ActiveTasksLink({ projects, pathname, ...props }: { projects: ProjectItem[]; pathname: string; collapsed: boolean; count: number }) {
  const projectId = useSearchParams().get('project');
  const inProject = projects.some((project) => project.id === projectId);
  return <TasksLink active={pathname.startsWith('/tasks/') || (pathname === '/tasks' && !inProject)} {...props} />;
}

function TasksLink({ active, collapsed, count }: { active: boolean; collapsed: boolean; count: number }) {
  const t = useT();
  return (
    <SidebarLink
      href="/tasks"
      icon={<CheckCircle2 className="w-[18px] h-[18px] shrink-0" />}
      label={t('My tasks')}
      active={active}
      collapsed={collapsed}
      badge={
        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
          {count}
        </span>
      }
    />
  );
}

function ActiveProjectLinks({ projects, collapsed, pathname }: { projects: ProjectItem[]; collapsed: boolean; pathname: string }) {
  const projectId = useSearchParams().get('project');
  return <ProjectLinks projects={projects} collapsed={collapsed} activeId={pathname === '/tasks' ? projectId : null} />;
}

function ProjectLinks({ projects, collapsed, activeId }: { projects: ProjectItem[]; collapsed: boolean; activeId?: string | null }) {
  return projects.map((project) => {
    const Icon = projectIcons[project.icon];
    return (
      <SidebarLink
        key={project.id}
        href={projectTasksHref(project.id)}
        icon={<Icon className="size-[18px] shrink-0" />}
        label={project.name}
        active={project.id === activeId}
        collapsed={collapsed}
      />
    );
  });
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
    <SidebarTooltip label={label} enabled={collapsed}>
      <Link
        href={href}
        onClick={onClick}
        aria-label={collapsed ? label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
          collapsed ? 'lg:justify-center lg:px-0' : ''
        } ${
          active
            ? 'border-primary/30 bg-accent font-semibold text-primary'
            : 'border-transparent text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 hover:text-light-on-surface dark:hover:text-dark-on-surface'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {icon}
          {!collapsed && <span className="truncate font-label text-label-lg">{label}</span>}
        </span>
        {!collapsed && badge}
      </Link>
    </SidebarTooltip>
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
