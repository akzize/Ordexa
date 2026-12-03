'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowUpDown,
  Check,
  Columns3,
  Maximize2,
  PartyPopper,
  Plus,
  Search,
  TableProperties,
} from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { Avatar } from '@/components/Avatar';
import { TaskItem, TaskStatus } from '@/types/ordexa';

type FilterMode = 'all' | 'today' | 'in-progress' | 'in-review' | 'bugs';
type SortMode = 'due' | 'priority' | 'project';

const PRIORITY_WEIGHT: Record<string, number> = {
  Urgent: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function MyTasksContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialFilterParam = searchParams.get('filter');

  const {
    workspaceTasks,
    toggleTaskComplete,
    updateTaskStatus,
    openTaskDrawer,
    openCreateTaskModal,
  } = useOrdexa();

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [filterMode, setFilterMode] = useState<FilterMode>(
    initialFilterParam === 'bugs' ? 'bugs' : 'all'
  );
  const [prevFilterParam, setPrevFilterParam] = useState<string | null>(initialFilterParam);
  const [sortMode, setSortMode] = useState<SortMode>('due');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  if (initialFilterParam !== prevFilterParam) {
    setPrevFilterParam(initialFilterParam);
    if (initialFilterParam === 'bugs') {
      setFilterMode('bugs');
    }
  }

  const counts = useMemo(() => {
    const open = workspaceTasks.filter((t) => !t.completed);
    return {
      all: workspaceTasks.length,
      openCount: open.length,
      today: workspaceTasks.filter((t) => t.dueToday && !t.completed).length,
      inProgress: workspaceTasks.filter((t) => t.status === 'in-progress').length,
      inReview: workspaceTasks.filter((t) => t.status === 'in-review').length,
      bugs: workspaceTasks.filter((t) => t.kind === 'bug' && !t.completed).length,
    };
  }, [workspaceTasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = workspaceTasks.filter((t) => {
      if (q && !t.title.toLowerCase().includes(q) && !t.key.toLowerCase().includes(q)) return false;
      if (filterMode === 'today') return t.dueToday;
      if (filterMode === 'in-progress') return t.status === 'in-progress';
      if (filterMode === 'in-review') return t.status === 'in-review';
      if (filterMode === 'bugs') return t.kind === 'bug';
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'priority') {
        return (PRIORITY_WEIGHT[a.priority] ?? 9) - (PRIORITY_WEIGHT[b.priority] ?? 9);
      }
      if (sortMode === 'project') {
        return a.projectName.localeCompare(b.projectName);
      }
      if (a.dueToday && !b.dueToday) return -1;
      if (!a.dueToday && b.dueToday) return 1;
      return a.dueLabel.localeCompare(b.dueLabel);
    });
  }, [workspaceTasks, searchQuery, filterMode, sortMode]);

  const kanbanColumns: { id: TaskStatus; title: string; titleTone: string; countTone: string }[] = [
    {
      id: 'todo',
      title: 'Todo',
      titleTone: 'text-light-on-surface dark:text-dark-on-surface',
      countTone: 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted',
    },
    {
      id: 'in-progress',
      title: 'In progress',
      titleTone: 'text-light-primary dark:text-dark-primary',
      countTone: 'bg-primary-container text-on-primary-container',
    },
    {
      id: 'in-review',
      title: 'In review',
      titleTone: 'text-on-amber-container dark:text-amber',
      countTone: 'bg-amber-container text-on-amber-container',
    },
    {
      id: 'done',
      title: 'Done this week',
      titleTone: 'text-on-mint-container dark:text-mint',
      countTone: 'bg-mint-container text-on-mint-container',
    },
  ];

  return (
    <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-5 density-gap">
      {/* Page Header + View Switcher + Filters */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-3">
              <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                My tasks
              </h1>
              <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                {counts.openCount} open · {counts.today} due today
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              All tasks assigned to Maya Lin across professional, freelance, and personal projects.
            </p>
          </div>

          {/* View Switcher Tabs (List vs Kanban) */}
          <div
            role="tablist"
            aria-label="Task view mode"
            className="inline-flex items-center p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-label-md whitespace-nowrap transition-colors ${
                viewMode === 'list'
                  ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <TableProperties className="w-4 h-4" />
              <span>List</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'kanban'}
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-label-md whitespace-nowrap transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Columns3 className="w-4 h-4" />
              <span>Kanban</span>
            </button>
          </div>
        </div>

        {/* Filter Bar + Search + Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Task filters">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'today', label: `Due today (${counts.today})` },
                { id: 'in-progress', label: `In progress (${counts.inProgress})` },
                { id: 'in-review', label: `In review (${counts.inReview})` },
                { id: 'bugs', label: `Bugs (${counts.bugs})` },
              ] as { id: FilterMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-label text-label-md whitespace-nowrap transition-colors ${
                  filterMode === tab.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="pl-9 pr-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-sm w-44 sm:w-52 focus:outline-none focus:border-lavender"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border">
              <ArrowUpDown className="w-3.5 h-3.5 text-light-on-surface-muted dark:text-dark-on-surface-muted" />
              <select
                aria-label="Sort tasks"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="bg-transparent font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:outline-none"
              >
                <option value="due">Due date</option>
                <option value="priority">Priority</option>
                <option value="project">Project</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filteredTasks.length === 0 ? (
        <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-10 flex flex-col items-center text-center gap-3">
          <h2 className="font-headline text-headline-md">No tasks match this filter</h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-md">
            Clear your search or create a new task to add it to this sprint queue.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => openCreateTaskModal('task')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              <Plus className="w-4 h-4" />
              <span>New task</span>
            </button>
          </div>
        </section>
      ) : viewMode === 'list' ? (
        <>
          {/* LIST VIEW — Desktop Table */}
          <section className="hidden md:block bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-border dark:border-dark-border bg-light-surface-container/60 dark:bg-dark-surface-container/60">
                    <th className="py-3 px-4 w-10" />
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Key
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Task
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Project
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Status
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Priority
                    </th>
                    <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted text-right">
                      Due
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {filteredTasks.map((task) => (
                    <TaskTableRow
                      key={task.id}
                      task={task}
                      onToggle={() => toggleTaskComplete(task.id)}
                      onOpen={() => openTaskDrawer(task.key)}
                      onOpenPage={() => router.push(`/tasks/${task.key}`)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* LIST VIEW — Mobile Card Stack */}
          <section className="md:hidden flex flex-col gap-2.5">
            {filteredTasks.map((task) => {
              const prioTone = getPriorityBadgeTone(task.priority);
              const statusTone = getStatusBadgeTone(task.status);
              return (
                <article
                  key={task.id}
                  className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Complete ${task.key}`}
                        className={`mt-0.5 w-5 h-5 rounded border-2 inline-flex items-center justify-center shrink-0 transition-colors ${
                          task.completed
                            ? 'bg-mint border-mint text-dark-on-primary animate-check'
                            : 'border-light-border dark:border-dark-border'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </button>
                      <button type="button" onClick={() => openTaskDrawer(task.key)} className="text-left min-w-0">
                        <span
                          className={`font-label text-label-md block ${
                            task.completed
                              ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                          {task.key} · {task.projectShortName}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${prioTone}`}>
                        {task.priority}
                      </span>
                      <button
                        type="button"
                        onClick={() => router.push(`/tasks/${task.key}`)}
                        aria-label={`Open ${task.key} page`}
                        className="p-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-light-border dark:border-dark-border">
                    <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${statusTone}`}>
                      {getStatusLabel(task.status)}
                    </span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        task.dueToday
                          ? 'text-on-coral-container dark:text-coral'
                          : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                      }`}
                    >
                      {task.dueLabel}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      ) : (
        /* KANBAN VIEW (4-Column Board with Drag-and-Drop) */
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {kanbanColumns.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedTaskId) {
                    updateTaskStatus(draggedTaskId, col.id);
                    setDraggedTaskId(null);
                  }
                }}
                className="bg-light-surface-container/60 dark:bg-dark-surface-container/60 border border-light-border dark:border-dark-border rounded-2xl p-3 flex flex-col gap-3 min-h-[220px]"
              >
                <div className="flex items-center justify-between px-1">
                  <span className={`font-label text-label-md ${col.titleTone}`}>{col.title}</span>
                  <span className={`px-2 py-0.5 rounded-md font-mono text-mono-sm tabular-nums ${col.countTone}`}>
                    {col.id === 'done' ? colTasks.length + 14 : colTasks.length}
                  </span>
                </div>

                {col.id === 'done' && colTasks.length === 0 ? (
                  <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-5 flex flex-col items-center text-center gap-2">
                    <span className="w-10 h-10 rounded-full bg-mint-container text-on-mint-container inline-flex items-center justify-center">
                      <PartyPopper className="w-5 h-5" />
                    </span>
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      14 tasks shipped!
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Drag any card here or mark complete to ship it.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {colTasks.map((task) => {
                      const prioTone = getPriorityBadgeTone(task.priority);
                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(task.id)}
                          className="group bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-3 hover:border-lavender hover:-translate-y-0.5 transition-all flex flex-col gap-2 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                              {task.key}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/tasks/${task.key}`);
                                }}
                                title="Open as page"
                                aria-label={`Open ${task.key} as page`}
                                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-muted hover:text-light-primary transition-opacity"
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
                              </button>
                              <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${prioTone}`}>
                                {task.priority}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openTaskDrawer(task.key)}
                            className="text-left font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
                          >
                            {task.title}
                          </button>
                          <div className="flex items-center justify-between pt-1">
                            <span
                              className={`font-mono text-mono-sm tabular-nums ${
                                task.dueToday
                                  ? 'text-on-coral-container dark:text-coral'
                                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                              }`}
                            >
                              {task.dueLabel}
                            </span>
                            <Avatar memberId={task.assigneeId} size="xs" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}

export function MyTasksView() {
  return (
    <Suspense fallback={<div className="p-6 font-body text-body-md">Loading tasks...</div>}>
      <MyTasksContent />
    </Suspense>
  );
}

function TaskTableRow({
  task,
  onToggle,
  onOpen,
  onOpenPage,
}: {
  task: TaskItem;
  onToggle: () => void;
  onOpen: () => void;
  onOpenPage: () => void;
}) {
  const projectTone =
    task.projectTone === 'primary'
      ? 'bg-primary-container text-on-primary-container'
      : task.projectTone === 'sky'
      ? 'bg-sky-container text-on-sky-container'
      : task.projectTone === 'mint'
      ? 'bg-mint-container text-on-mint-container'
      : 'bg-amber-container text-on-amber-container';

  const statusTone = getStatusBadgeTone(task.status);
  const prioTone = getPriorityBadgeTone(task.priority);

  return (
    <tr className="group hover:bg-light-surface-container/40 dark:hover:bg-dark-surface-container/40 transition-colors">
      <td className="py-3 px-4 density-row">
        <button
          type="button"
          onClick={onToggle}
          aria-label={`Complete ${task.key}`}
          className={`w-5 h-5 rounded border-2 inline-flex items-center justify-center transition-colors ${
            task.completed
              ? 'bg-mint border-mint text-dark-on-primary animate-check'
              : 'border-light-border dark:border-dark-border hover:border-light-primary'
          }`}
        >
          {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
        </button>
      </td>
      <td className="py-3 px-3 density-row font-mono text-mono-sm text-light-primary dark:text-dark-primary whitespace-nowrap">
        <button
          type="button"
          onClick={onOpenPage}
          className="hover:underline"
          title="Open task page"
        >
          {task.key}
        </button>
      </td>
      <td className="py-3 px-3 density-row">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={onOpen}
              className={`text-left font-label text-label-md hover:text-light-primary dark:hover:text-dark-primary ${
                task.completed
                  ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  : 'text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {task.title}
            </button>
            <span className="block font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {task.subtitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenPage}
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:border-lavender transition-all shrink-0"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Open</span>
          </button>
        </div>
      </td>
      <td className="py-3 px-3 density-row whitespace-nowrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm ${projectTone}`}>
          {task.projectShortName}
        </span>
      </td>
      <td className="py-3 px-3 density-row whitespace-nowrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm ${statusTone}`}>
          {getStatusLabel(task.status)}
        </span>
      </td>
      <td className="py-3 px-3 density-row whitespace-nowrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm ${prioTone}`}>
          {task.priority}
        </span>
      </td>
      <td
        className={`py-3 px-4 density-row text-right font-mono text-mono-sm tabular-nums whitespace-nowrap ${
          task.dueToday
            ? 'text-on-coral-container dark:text-coral'
            : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
        }`}
      >
        {task.dueLabel}
      </td>
    </tr>
  );
}

function getStatusLabel(status: TaskStatus) {
  if (status === 'in-progress') return 'In progress';
  if (status === 'in-review') return 'In review';
  if (status === 'done') return 'Done';
  return 'Todo';
}

function getStatusBadgeTone(status: TaskStatus) {
  if (status === 'in-progress') return 'bg-primary-container text-on-primary-container';
  if (status === 'in-review') return 'bg-amber-container text-on-amber-container';
  if (status === 'done') return 'bg-mint-container text-on-mint-container';
  return 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted';
}

function getPriorityBadgeTone(priority: string) {
  if (priority === 'Urgent' || priority === 'High') return 'bg-coral-container text-on-coral-container';
  if (priority === 'Medium') return 'bg-amber-container text-on-amber-container';
  return 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted';
}
