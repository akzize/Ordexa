'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { BarChart3, BookOpen, Calendar, CheckCircle2, Ellipsis, FileText, Folder, Globe, LayoutDashboard, Moon, Plus, Settings, Sun, Zap } from 'lucide-react';
import { AccountBadge } from '@/components/auth/AccountBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useT, type Message } from '@/lib/i18n';
import { projectTasksHref } from '@/lib/tasks';

const primaryLinks: { href: string; label: Message; icon: typeof LayoutDashboard }[] = [
  { href: '/', label: 'Home', icon: LayoutDashboard },
  { href: '/tasks', label: 'Tasks', icon: CheckCircle2 },
];

const destinationStyle = 'flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-md px-2 font-label text-label-sm text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-primary focus-visible:outline-2 focus-visible:outline-ring';
const sheetLinkStyle = 'flex min-h-11 items-center gap-2 rounded-md px-3 font-label text-label-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring';

export function MobileNavigation({ pathname, openDocumentation, openJournal }: {
  pathname: string;
  openDocumentation: () => void;
  openJournal: () => void;
}) {
  const t = useT();
  const { projects } = useWorkspaces();
  const { theme, toggleTheme, density, setDensity, openCreateTaskModal, openSettingsModal } = useOrdexa();
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  function openSettings() {
    pending.current = openSettingsModal;
    setOpen(false);
  }

  return (
    <nav
      aria-label={t('Mobile navigation')}
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around gap-1 border-t border-border bg-surface px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {primaryLinks.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={pathname === href || (href === '/tasks' && pathname.startsWith('/tasks/')) ? 'page' : undefined} className={destinationStyle}>
          <Icon className="size-5" aria-hidden="true" />
          {t(label)}
        </Link>
      ))}
      <Button type="button" className="size-11 rounded-full p-0" onClick={() => openCreateTaskModal('task')} aria-label={t('New task')}>
        <Plus className="size-5" aria-hidden="true" />
      </Button>
      <Link href="/docs" onClick={openDocumentation} aria-current={pathname === '/docs' ? 'page' : undefined} className={destinationStyle}>
        <FileText className="size-5" aria-hidden="true" />
        {t('Docs')}
      </Link>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className={destinationStyle}>
          <Ellipsis className="size-5" aria-hidden="true" />
          {t('More')}
        </SheetTrigger>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="max-w-[min(22rem,calc(100%_-_1rem))] justify-start gap-4 bg-sidebar text-sidebar-foreground"
          onCloseAutoFocus={() => {
            const run = pending.current;
            pending.current = null;
            run?.();
          }}
        >
          <SheetTitle>{t('Workspace navigation')}</SheetTitle>
          <div className="grid gap-1">
            <SheetClose asChild>
              <Link href="/calendar" className={sheetLinkStyle} aria-current={pathname === '/calendar' ? 'page' : undefined}>
                <Calendar className="size-4" aria-hidden="true" /> {t('Calendar')}
              </Link>
            </SheetClose>
            <SheetClose asChild>
              <Link href="/reports" className={sheetLinkStyle} aria-current={pathname === '/reports' ? 'page' : undefined}>
                <BarChart3 className="size-4" aria-hidden="true" /> {t('Reports')}
              </Link>
            </SheetClose>
            <SheetClose asChild>
              <Link href="/docs" onClick={openJournal} className={sheetLinkStyle}>
                <BookOpen className="size-4" aria-hidden="true" /> {t('Dev journal')}
              </Link>
            </SheetClose>
            <SheetClose asChild>
              <Link href="/workspaces" className={sheetLinkStyle}>
                <Globe className="size-4" aria-hidden="true" /> {t('Switch workspace')}
              </Link>
            </SheetClose>
          </div>
          {projects.length > 0 && (
            <div className="grid gap-1 border-t border-border pt-3">
              <h3 className="px-3 font-label text-label-sm text-muted-foreground">{t('Projects')}</h3>
              {projects.map((project) => (
                <SheetClose asChild key={project.id}>
                  <Link href={projectTasksHref(project.id)} className={sheetLinkStyle}>
                    <Folder className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{project.name}</span>
                  </Link>
                </SheetClose>
              ))}
            </div>
          )}
          <div className="grid gap-1 border-t border-border pt-3">
            <button type="button" className={sheetLinkStyle} onClick={openSettings}>
              <Settings className="size-4" aria-hidden="true" /> {t('Settings')}
            </button>
            <button type="button" className={sheetLinkStyle} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
              {theme === 'dark' ? t('Use light theme') : t('Use dark theme')}
            </button>
            <button type="button" className={sheetLinkStyle} onClick={() => setDensity(density === 'comfortable' ? 'compact' : 'comfortable')}>
              <Zap className="size-4" aria-hidden="true" /> {density === 'comfortable' ? t('Use compact density') : t('Use comfortable density')}
            </button>
          </div>
          <div className="border-t border-border px-3 pt-4">
            <AccountBadge />
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
