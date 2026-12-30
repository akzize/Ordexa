'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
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
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { Avatar } from '@/components/Avatar';
import { Input } from '@/components/ui/input';
import { StyledSelect } from '@/components/ui/select';
import { useT, type Message } from '@/lib/i18n';
import { TagList } from '@/components/TagInput';
import { allTags, compareDueDates, dueLabel, isDueToday, needsAttention, STATUS_LABELS } from '@/lib/tasks';
import { ProjectItem, TaskItem, TaskStatus } from '@/types/ordexa';

/** Longer than a tag can be, so it is never one. */
const ANY_TAG = 'every tag, and tasks without any';

type FilterMode = 'all' | 'today' | 'in-progress' | 'in-review' | 'bugs';
type SortMode = 'due' | 'priority' | 'project';

const PRIORITY_WEIGHT: Record<string, number> = {
  Urgent: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function MyTasksContent() {
  const t = useT();
  const router = useTransitionRouter();
  const searchParams = useSearchParams();
  const initialFilterParam = searchParams.get('filter');
  const projectParam = searchParams.get('project');

  const { openTaskDrawer, openCreateTaskModal } = useOrdexa();
  const { tasks, toggleTaskComplete, updateTaskStatus } = useTasks();
  const { activeWorkspace, projects } = useWorkspaces();

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [filterMode, setFilterMode] = useState<FilterMode>(
    initialFilterParam === 'bugs' ? 'bugs' : 'all'
  );
  const [prevFilterParam, setPrevFilterParam] = useState<string | null>(initialFilterParam);
  const [sortMode, setSortMode] = useState<SortMode>('due');
  const [searchQuery, setSearchQuery] = useState('');
  const [chosenTag, setChosenTag] = useState(ANY_TAG);
  const [draggedTaskKey, setDraggedTaskKey] = useState<string | null>(null);

  if (initialFilterParam !== prevFilterParam) {
    setPrevFilterParam(initialFilterParam);
    setFilterMode(initialFilterParam === 'bugs' ? 'bugs' : 'all');
  }

  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const selectedProject = projectParam === null ? undefined : projectsById.get(projectParam);

  const tags = useMemo(() => allTags(tasks), [tasks]);
  // The last task with the chosen tag may have lost it.
  const tagFilter = tags.includes(chosenTag) ? chosenTag : ANY_TAG;

  const { groups, openCount } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const scopedTasks = projectParam === null
      ? tasks
      : selectedProject
        ? tasks.filter((task) => task.projectId === selectedProject.id)
        : [];
    const all = scopedTasks.filter(
      (task) =>
        (tagFilter === ANY_TAG || task.tags.includes(tagFilter)) &&
        (!q || [task.title, task.key, ...task.tags].some((text) => text.toLowerCase().includes(q)))
    );
    const open = all.filter((task) => task.status !== 'done');
    return {
      openCount: open.length,
      groups: {
        all,
        today: open.filter(isDueToday),
        'in-progress': open.filter((task) => task.status === 'in-progress'),
        'in-review': open.filter((task) => task.status === 'in-review'),
        bugs: open.filter((task) => task.kind === 'bug'),
      },
    };
  }, [tasks, searchQuery, tagFilter, projectParam, selectedProject]);

  const filteredTasks = useMemo(() => {
    return [...groups[filterMode]].sort((a, b) => {
      if (sortMode === 'priority') {
        return (PRIORITY_WEIGHT[a.priority] ?? 9) - (PRIORITY_WEIGHT[b.priority] ?? 9);
      }
      if (sortMode === 'project') {
        const nameOf = (task: TaskItem) => projectsById.get(task.projectId)?.name ?? '';
        return nameOf(a).localeCompare(nameOf(b));
      }
      return compareDueDates(a, b);
    });
  }, [groups, projectsById, filterMode, sortMode]);

  const isFiltered = filterMode !== 'all' || searchQuery.trim() !== '' || tagFilter !== ANY_TAG;

  const kanbanColumns: { id: TaskStatus; titleTone: string; countTone: string }[] = [
    {
      id: 'backlog',
      titleTone: 'text-light-on-surface-muted dark:text-dark-on-surface-muted',
      countTone: 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted',
    },
    {
      id: 'todo',
      titleTone: 'text-light-on-surface dark:text-dark-on-surface',
      countTone: 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted',
    },
    {
      id: 'in-progress',
      titleTone: 'text-light-primary dark:text-dark-primary',
      countTone: 'bg-primary-container text-on-primary-container',
    },
    {
      id: 'in-review',
      titleTone: 'text-on-amber-container dark:text-amber',
      countTone: 'bg-amber-container text-on-amber-container',
    },
    {
      id: 'done',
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
                {t('My tasks')}
              </h1>
              <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                {t.count(openCount, '{count} open task', '{count} open tasks')} · {t('{count} due today', { count: groups.today.length })}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {projectParam === null
                ? t('Every task in {name}.', { name: activeWorkspace?.name ?? '' })
                : selectedProject
                  ? t('Tasks in {name}.', { name: selectedProject.name })
                  : t('This project is unavailable in the active workspace.')}
              {projectParam !== null && (
                <Link href="/tasks" className="ml-2 rounded text-primary underline focus-visible:outline-2 focus-visible:outline-ring">
                  {t('View all tasks')}
                </Link>
              )}
            </p>
          </div>

          {/* View Switcher Tabs (List vs Kanban) */}
          <div
            role="tablist"
            aria-label={t('Task view mode')}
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
              <span>{t('List')}</span>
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
              <span>{t('Kanban')}</span>
            </button>
          </div>
        </div>

        {/* Filter Bar + Search + Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('Task filters')}>
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'today', label: 'Due today' },
                { id: 'in-progress', label: 'In progress' },
                { id: 'in-review', label: 'In review' },
                { id: 'bugs', label: 'Bugs' },
              ] as { id: FilterMode; label: Message }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                aria-pressed={filterMode === tab.id}
                className={`px-3 py-1.5 rounded-lg font-label text-label-md whitespace-nowrap transition-colors ${
                  filterMode === tab.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {t(tab.label)} ({groups[tab.id].length})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search tasks...')}
                className="pl-9 w-44 sm:w-52 bg-light-surface dark:bg-dark-surface text-body-sm"
              />
            </div>
            {tags.length > 0 && (
              <StyledSelect
                ariaLabel={t('Filter by tag')}
                value={tagFilter}
                onValueChange={setChosenTag}
                className="min-w-[120px]"
                options={[{ value: ANY_TAG, label: t('All tags') }, ...tags.map((tag) => ({ value: tag, label: tag }))]}
              />
            )}
            <div className="inline-flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-light-on-surface-muted dark:text-dark-on-surface-muted" />
              <StyledSelect
                ariaLabel={t('Sort tasks')}
                value={sortMode}
                onValueChange={(v) => setSortMode(v as SortMode)}
                className="min-w-[120px]"
                options={[
                  { value: 'due', label: t('Due date') },
                  { value: 'priority', label: t('Priority') },
                  { value: 'project', label: t('Project') },
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filteredTasks.length === 0 ? (
        <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-10 flex flex-col items-center text-center gap-3">
          <h2 className="font-headline text-headline-md">
            {isFiltered ? t('No tasks match this filter') : t('No tasks here yet')}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-md">
            {isFiltered ? t('Clear your search or create a new task.') : t('Create a task to get started.')}
          </p>
          <div className="flex items-center gap-2 pt-1">
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setSearchQuery('');
                  setChosenTag(ANY_TAG);
                }}
                className="px-4 py-2 rounded-lg border border-light-border dark:border-dark-border font-label text-label-md"
              >
                {t('Reset filters')}
              </button>
            )}
            <button
              type="button"
              onClick={() => openCreateTaskModal('task')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              <Plus className="w-4 h-4" />
              <span>{t('New task')}</span>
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
                      {t('Key')}
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('Task')}
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('Project')}
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('Status')}
                    </th>
                    <th className="py-3 px-3 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('Priority')}
                    </th>
                    <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted text-right">
                      {t('Due')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {filteredTasks.map((task) => (
                    <TaskTableRow
                      key={task.id}
                      task={task}
                      project={projectsById.get(task.projectId)}
                      onToggle={() => toggleTaskComplete(task.key)}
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
                        onClick={() => toggleTaskComplete(task.key)}
                        aria-label={t('Complete {key}', { key: task.key })}
                        className={`mt-0.5 w-5 h-5 rounded border-2 inline-flex items-center justify-center shrink-0 transition-colors ${
                          task.status === 'done'
                            ? 'bg-mint border-mint text-dark-on-primary animate-check'
                            : 'border-light-border dark:border-dark-border'
                        }`}
                      >
                        {task.status === 'done' && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </button>
                      <button type="button" onClick={() => openTaskDrawer(task.key)} className="text-left min-w-0">
                        <span
                          className={`font-label text-label-md block ${
                            task.status === 'done'
                              ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                          {task.key} · {projectsById.get(task.projectId)?.name}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${prioTone}`}>
                        {t(task.priority)}
                      </span>
                      <button
                        type="button"
                        onClick={() => router.push(`/tasks/${task.key}`)}
                        aria-label={t('Open {key} as page', { key: task.key })}
                        className="p-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <TagList tags={task.tags} />
                  <div className="flex items-center justify-between pt-2 border-t border-light-border dark:border-dark-border">
                    <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${statusTone}`}>
                      {t(STATUS_LABELS[task.status])}
                    </span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        needsAttention(task)
                          ? 'text-on-coral-container dark:text-coral'
                          : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                      }`}
                    >
                      {dueLabel(task.dueDate)}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      ) : (
        /* KANBAN VIEW (A Column per Status, with Drag-and-Drop) */
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
          {kanbanColumns.map((col) => {
            const colTasks = filteredTasks.filter((task) => task.status === col.id);
            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  const dragged = tasks.find((task) => task.key === draggedTaskKey);
                  if (dragged && dragged.status !== col.id) updateTaskStatus(dragged.key, col.id);
                  setDraggedTaskKey(null);
                }}
                className="bg-light-surface-container/60 dark:bg-dark-surface-container/60 border border-light-border dark:border-dark-border rounded-2xl p-3 flex flex-col gap-3 min-h-[220px]"
              >
                <div className="flex items-center justify-between px-1">
                  <span className={`font-label text-label-md ${col.titleTone}`}>{t(STATUS_LABELS[col.id])}</span>
                  <span className={`px-2 py-0.5 rounded-md font-mono text-mono-sm tabular-nums ${col.countTone}`}>
                    {colTasks.length}
                  </span>
                </div>

                {col.id === 'done' && colTasks.length === 0 ? (
                  <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-5 flex flex-col items-center text-center gap-2">
                    <span className="w-10 h-10 rounded-full bg-mint-container text-on-mint-container inline-flex items-center justify-center">
                      <PartyPopper className="w-5 h-5" />
                    </span>
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      {t('Nothing here yet')}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('Drag a card here or mark it complete.')}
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
                          onDragStart={() => setDraggedTaskKey(task.key)}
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
                                title={t('Open as page')}
                                aria-label={t('Open {key} as page', { key: task.key })}
                                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-muted hover:text-light-primary transition-opacity"
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
                              </button>
                              <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${prioTone}`}>
                                {t(task.priority)}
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
                          <TagList tags={task.tags} />
                          <div className="flex items-center justify-between pt-1">
                            <span
                              className={`font-mono text-mono-sm tabular-nums ${
                                needsAttention(task)
                                  ? 'text-on-coral-container dark:text-coral'
                                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                              }`}
                            >
                              {dueLabel(task.dueDate)}
                            </span>
                            {task.assigneeId && <Avatar memberId={task.assigneeId} size="xs" />}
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
  const t = useT();
  return (
    <Suspense fallback={<div className="p-6 font-body text-body-md">{t('Loading tasks...')}</div>}>
      <MyTasksContent />
    </Suspense>
  );
}

function TaskTableRow({
  task,
  project,
  onToggle,
  onOpen,
  onOpenPage,
}: {
  task: TaskItem;
  project: ProjectItem | undefined;
  onToggle: () => void;
  onOpen: () => void;
  onOpenPage: () => void;
}) {
  const t = useT();
  const projectTone =
    project?.tone === 'primary'
      ? 'bg-primary-container text-on-primary-container'
      : project?.tone === 'sky'
      ? 'bg-sky-container text-on-sky-container'
      : project?.tone === 'mint'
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
          aria-label={t('Complete {key}', { key: task.key })}
          className={`w-5 h-5 rounded border-2 inline-flex items-center justify-center transition-colors ${
            task.status === 'done'
              ? 'bg-mint border-mint text-dark-on-primary animate-check'
              : 'border-light-border dark:border-dark-border hover:border-light-primary'
          }`}
        >
          {task.status === 'done' && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
        </button>
      </td>
      <td className="py-3 px-3 density-row font-mono text-mono-sm text-light-primary dark:text-dark-primary whitespace-nowrap">
        <button
          type="button"
          onClick={onOpenPage}
          className="hover:underline"
          title={t('Open as page')}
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
                task.status === 'done'
                  ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  : 'text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {task.title}
            </button>
            <TagList tags={task.tags} className="mt-1" />
          </div>
          <button
            type="button"
            onClick={onOpenPage}
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:border-lavender transition-all shrink-0"
          >
            <Maximize2 className="w-3 h-3" />
            <span>{t('Open')}</span>
          </button>
        </div>
      </td>
      <td className="py-3 px-3 density-row whitespace-nowrap">
        <span className={`inline-block max-w-[180px] truncate align-middle px-2 py-0.5 rounded-md font-label text-label-sm ${projectTone}`}>
          {project?.name}
        </span>
      </td>
      <td className="py-3 px-3 density-row whitespace-nowrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm ${statusTone}`}>
          {t(STATUS_LABELS[task.status])}
        </span>
      </td>
      <td className="py-3 px-3 density-row whitespace-nowrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm ${prioTone}`}>
          {t(task.priority)}
        </span>
      </td>
      <td
        className={`py-3 px-4 density-row text-right font-mono text-mono-sm tabular-nums whitespace-nowrap ${
          needsAttention(task)
            ? 'text-on-coral-container dark:text-coral'
            : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
        }`}
      >
        {dueLabel(task.dueDate)}
      </td>
    </tr>
  );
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
