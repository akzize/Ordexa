'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Bug, Contrast, FilePlus, FileText, Folder, FolderPlus, Plus, Search, SquareCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useDocs } from '@/context/DocContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useT } from '@/lib/i18n';
import { projectTasksHref } from '@/lib/tasks';
import { useTransitionRouter } from '@/lib/useTransitionRouter';

type Command = { id: string; label: string; icon: typeof Search; run: () => void };

export function CommandPalette() {
  const t = useT();
  const {
    commandPaletteOpen, closeCommandPalette,
    openTaskDrawer, closeTaskDrawer, openCreateTaskModal, openCreateProjectModal, toggleTheme,
  } = useOrdexa();
  const { docs, setActiveDocId, createDocPage } = useDocs();
  const { projects } = useWorkspaces();
  const { tasks } = useTasks();
  const router = useTransitionRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState('');
  const search = query.trim().toLowerCase();
  const matches = (...parts: string[]) => parts.some((part) => part.toLowerCase().includes(search));

  // An open task would otherwise stay on top of the new page.
  function goTo(href: string) {
    closeTaskDrawer();
    router.push(href);
  }

  const actions: Command[] = [
    { id: 'new-task', label: t('New task'), icon: Plus, run: () => openCreateTaskModal('task') },
    { id: 'log-bug', label: t('Log bug'), icon: Bug, run: () => openCreateTaskModal('bug') },
    { id: 'new-project', label: t('Create project'), icon: FolderPlus, run: openCreateProjectModal },
    { id: 'new-doc', label: t('New document'), icon: FilePlus, run: () => { void createDocPage(); goTo('/docs'); } },
    { id: 'theme', label: t('Toggle light or dark theme'), icon: Contrast, run: toggleTheme },
  ];
  const groups = [
    { label: t('Actions'), items: actions.filter((command) => matches(command.label)) },
    { label: t('Tasks'), items: tasks.filter((task) => matches(task.title, task.key)).slice(0, 5).map((task) => ({
      id: `task-${task.key}`, label: `${task.key}: ${task.title}`, icon: SquareCheck, run: () => openTaskDrawer(task.key),
    })) },
    { label: t('Projects'), items: projects.filter((p) => matches(p.name, p.prefix)).slice(0, 5).map((p) => ({
      id: `project-${p.id}`, label: p.name, icon: Folder, run: () => goTo(projectTasksHref(p.id)),
    })) },
    { label: t('Docs'), items: docs.filter((d) => matches(d.title)).slice(0, 4).map((d) => ({
      id: `doc-${d.id}`, label: d.title || t('Untitled page'), icon: FileText, run: () => { setActiveDocId(d.id); goTo('/docs'); },
    })) },
  ];
  const commands = groups.flatMap(({ items }) => items);
  const active = commands.find((command) => command.id === activeId) ?? commands[0];
  const optionId = (id: string) => `${listId}-${id}`;

  function choose(command: Command) {
    pending.current = command.run;
    closeCommandPalette();
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || !active) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(active);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = (commands.indexOf(active) + (event.key === 'ArrowDown' ? 1 : -1) + commands.length) % commands.length;
      setActiveId(commands[next].id);
      document.getElementById(optionId(commands[next].id))?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  return (
    <Dialog open={commandPaletteOpen} onOpenChange={(open) => { if (!open) closeCommandPalette(); }}>
      <DialogContent
        hideClose
        aria-describedby={undefined}
        className="top-[min(14dvh,6rem)] max-h-[calc(100dvh-min(14dvh,6rem)-1rem)] max-w-xl translate-y-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          input.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
          const run = pending.current;
          pending.current = null;
          setQuery('');
          setActiveId('');
          run?.();
        }}
      >
        <DialogTitle className="sr-only">{t('Command palette')}</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <Input
            variant="inline"
            ref={input}
            role="combobox"
            aria-label={t('Search commands, projects, tasks, and docs')}
            aria-autocomplete="list"
            aria-expanded={commandPaletteOpen}
            aria-controls={listId}
            aria-activedescendant={active ? optionId(active.id) : undefined}
            placeholder={t('Search tasks, projects, and commands')}
            className="flex-1"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setActiveId(''); }}
            onKeyDown={navigate}
          />
          <Button type="button" size="sm" variant="ghost" onClick={closeCommandPalette} aria-label={t('Close command palette')}>
            {t('Esc')}
          </Button>
        </div>
        <div id={listId} role="listbox" aria-label={t('Search results')} className="overflow-y-auto overscroll-contain p-2">
          {groups.filter(({ items }) => items.length > 0).map(({ label, items }) => (
            <div key={label} role="group" aria-label={label} className="mb-1 last:mb-0">
              <p aria-hidden="true" className="px-3 py-1 font-label text-label-sm text-muted-foreground">{label}</p>
              {items.map((command) => (
                <div
                  key={command.id}
                  id={optionId(command.id)}
                  role="option"
                  aria-selected={active?.id === command.id}
                  onPointerMove={(event) => { if (event.pointerType === 'mouse') setActiveId(command.id); }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(command)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 font-label text-label-md hover:bg-accent aria-selected:bg-accent aria-selected:text-accent-foreground"
                >
                  <command.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{command.label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        {commands.length === 0 && <p role="status" className="px-4 pb-4 text-body-md text-muted-foreground">{t('No matching results.')}</p>}
      </DialogContent>
    </Dialog>
  );
}
