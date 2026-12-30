'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import { LayoutGroup, motion, MotionConfig } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Columns3,
  Layers,
  Maximize2,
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
import { Button } from '@/components/ui/button';
import { useT, type Message } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { TagList } from '@/components/TagInput';
import { CompleteButton, DueLabel, PriorityLabel, StatusIcon, StatusLabel } from '@/components/TaskSignals';
import { allTags, compareDueDates, isDueToday, PRIORITIES, STATUS_LABELS } from '@/lib/tasks';
import { ProjectItem, TaskItem, TaskStatus } from '@/types/ordexa';

/** Longer than a tag can be, so it is never one. */
const ANY_TAG = 'every tag, and tasks without any';

type FilterMode = 'all' | 'today' | 'in-progress' | 'in-review' | 'bugs';
type SortColumn = 'key' | 'title' | 'project' | 'status' | 'priority' | 'due';

/** The columns of the list, which are also the choices in the menu. */
const SORT_COLUMNS: { id: SortColumn; label: Message }[] = [
  { id: 'key', label: 'Key' },
  { id: 'title', label: 'Task' },
  { id: 'project', label: 'Project' },
  { id: 'status', label: 'Status' },
  { id: 'priority', label: 'Priority' },
  { id: 'due', label: 'Due' },
];

const COLUMNS = Object.keys(STATUS_LABELS) as TaskStatus[];

type GroupHeading = { heading: TaskStatus; count: number; open: boolean };

interface ListSettings {
  view: 'list' | 'kanban';
  sort: { by: SortColumn; descending: boolean };
  grouped: boolean;
  /** The groups that are closed. */
  collapsed: TaskStatus[];
}

const LIST_SETTINGS_KEY = 'ordexa-task-list';

/** How the person left the page in this browser. Anything missing or unknown falls back to the default. */
function readListSettings(): ListSettings {
  let saved: Partial<ListSettings> | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(LIST_SETTINGS_KEY) ?? 'null');
  } catch {
    // Ignore storage access errors
  }
  const by = SORT_COLUMNS.find((column) => column.id === saved?.sort?.by)?.id;
  return {
    view: saved?.view === 'kanban' ? 'kanban' : 'list',
    sort: by ? { by, descending: saved?.sort?.descending === true } : { by: 'due', descending: false },
    grouped: saved?.grouped !== false,
    collapsed: COLUMNS.filter((status) => Array.isArray(saved?.collapsed) && saved.collapsed.includes(status)),
  };
}

/** Rows and cards glide to their new place, so that people can follow them. */
const MOVE = { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } as const;

function MyTasksContent() {
  const t = useT();
  const router = useTransitionRouter();
  const searchParams = useSearchParams();
  const initialFilterParam = searchParams.get('filter');
  const projectParam = searchParams.get('project');

  const { openTaskDrawer, openCreateTaskModal } = useOrdexa();
  const { tasks, toggleTaskComplete, updateTaskStatus } = useTasks();
  const { activeWorkspace, projects } = useWorkspaces();

  const [savedSettings] = useState(readListSettings);
  const [viewMode, setViewMode] = useState(savedSettings.view);
  const [filterMode, setFilterMode] = useState<FilterMode>(
    initialFilterParam === 'bugs' ? 'bugs' : 'all'
  );
  const [prevFilterParam, setPrevFilterParam] = useState<string | null>(initialFilterParam);
  const [sort, setSort] = useState(savedSettings.sort);
  const [grouped, setGrouped] = useState(savedSettings.grouped);
  const [collapsed, setCollapsed] = useState(savedSettings.collapsed);
  const [searchQuery, setSearchQuery] = useState('');
  const [chosenTag, setChosenTag] = useState(ANY_TAG);
  const [draggedTaskKey, setDraggedTaskKey] = useState<string | null>(null);
  const [dropColumn, setDropColumn] = useState<TaskStatus | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LIST_SETTINGS_KEY, JSON.stringify({ view: viewMode, sort, grouped, collapsed } satisfies ListSettings));
    } catch {
      // Ignore storage write errors
    }
  }, [viewMode, sort, grouped, collapsed]);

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
    const nameOf = (task: TaskItem) => projectsById.get(task.projectId)?.name ?? '';
    const compare: Record<SortColumn, (a: TaskItem, b: TaskItem) => number> = {
      // WEB-9 comes before WEB-10.
      key: (a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }),
      title: (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }),
      project: (a, b) => nameOf(a).localeCompare(nameOf(b)),
      status: (a, b) => COLUMNS.indexOf(a.status) - COLUMNS.indexOf(b.status),
      priority: (a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority),
      due: compareDueDates,
    };
    return [...groups[filterMode]].sort((a, b) => {
      // Tasks without a date stay last, whatever the direction.
      const undated = sort.by === 'due' && (a.dueDate === null || b.dueDate === null);
      return compare[sort.by](a, b) * (sort.descending && !undated ? -1 : 1);
    });
  }, [groups, projectsById, filterMode, sort]);

  /** What the list shows from top to bottom: tasks, and the heading of each status when they are grouped. */
  const rows = useMemo<(TaskItem | GroupHeading)[]>(() => {
    if (!grouped) return filteredTasks;
    const statuses = sort.by === 'status' && sort.descending ? [...COLUMNS].reverse() : COLUMNS;
    return statuses.flatMap((status) => {
      const members = filteredTasks.filter((task) => task.status === status);
      if (members.length === 0) return [];
      const open = !collapsed.includes(status);
      return [{ heading: status, count: members.length, open }, ...(open ? members : [])];
    });
  }, [filteredTasks, grouped, collapsed, sort]);

  const toggleGroup = (status: TaskStatus) =>
    setCollapsed((current) =>
      current.includes(status) ? current.filter((other) => other !== status) : [...current, status]
    );

  const isFiltered = filterMode !== 'all' || searchQuery.trim() !== '' || tagFilter !== ANY_TAG;

  // Places are only measured again when this changes, and not on every tick of the timer.
  const order = filteredTasks.map((task) => `${task.id}:${task.status}`).join();
  const listOrder = rows.map((row) => ('heading' in row ? row.heading : row.id)).join();

  return (
    <MotionConfig reducedMotion="user" transition={MOVE}>
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-5 density-gap">
        {/* Page Header + View Switcher + Filters */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-3">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  {t('My tasks')}
                </h1>
                <span className="font-body text-[13px] text-muted-foreground tabular-nums">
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
              className="inline-flex h-9 items-center p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md font-label text-label-md whitespace-nowrap transition-colors ${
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
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md font-label text-label-md whitespace-nowrap transition-colors ${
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
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t('Task filters')}>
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
                  className={cn(
                    'h-8 whitespace-nowrap rounded-lg px-3 font-label text-label-md tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                    filterMode === tab.id
                      ? 'bg-accent text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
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
                  className="h-8 w-44 bg-surface pl-9 text-[13px] shadow-none sm:w-52"
                />
              </div>
              {tags.length > 0 && (
                <StyledSelect
                  ariaLabel={t('Filter by tag')}
                  value={tagFilter}
                  onValueChange={setChosenTag}
                  size="sm"
                  className="min-w-[112px] max-w-[180px] bg-surface shadow-none"
                  options={[{ value: ANY_TAG, label: t('All tags') }, ...tags.map((tag) => ({ value: tag, label: tag }))]}
                />
              )}
              {viewMode === 'list' && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={grouped}
                  onClick={() => setGrouped(!grouped)}
                  className={cn('text-muted-foreground', grouped && 'bg-accent text-primary')}
                >
                  <Layers aria-hidden="true" />
                  {t('Group by status')}
                </Button>
              )}
              <div className="inline-flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('Reverse the order')}
                  title={t('Reverse the order')}
                  onClick={() => setSort({ ...sort, descending: !sort.descending })}
                >
                  {sort.descending ? <ArrowDown /> : <ArrowUp />}
                </Button>
                <StyledSelect
                  ariaLabel={t('Sort tasks')}
                  value={sort.by}
                  onValueChange={(by) => setSort({ by: by as SortColumn, descending: false })}
                  size="sm"
                  className="min-w-[112px] bg-surface shadow-none"
                  options={SORT_COLUMNS.map((column) => ({ value: column.id, label: t(column.label) }))}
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
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilterMode('all');
                    setSearchQuery('');
                    setChosenTag(ANY_TAG);
                  }}
                >
                  {t('Reset filters')}
                </Button>
              )}
              <Button onClick={() => openCreateTaskModal('task')}>
                <Plus aria-hidden="true" />
                {t('New task')}
              </Button>
            </div>
          </section>
        ) : viewMode === 'list' ? (
          <>
            {/* LIST VIEW — Desktop Table */}
            <section className="hidden md:block bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left border-collapse">
                  <thead>
                    <tr className="h-9 border-b border-border font-body text-body-sm text-muted-foreground">
                      <th className="w-10 pl-4" />
                      {SORT_COLUMNS.map((column) => {
                        const active = sort.by === column.id;
                        const Arrow = active && sort.descending ? ArrowDown : ArrowUp;
                        const last = column.id === 'due';
                        return (
                          <th
                            key={column.id}
                            aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined}
                            className={cn('px-3 font-normal', last && 'pr-4')}
                          >
                            <button
                              type="button"
                              onClick={() => setSort({ by: column.id, descending: active && !sort.descending })}
                              className={cn(
                                'group/sort flex items-center gap-1 whitespace-nowrap rounded transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                                last && 'ml-auto flex-row-reverse',
                                active && 'text-foreground'
                              )}
                            >
                              {t(column.label)}
                              <Arrow
                                aria-hidden="true"
                                className={cn('size-3 shrink-0', !active && 'opacity-0 group-hover/sort:opacity-60')}
                              />
                            </button>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-border dark:divide-dark-border">
                    {/* One flat list, so that a task keeps its row and glides when it changes group. */}
                    {rows.map((row) =>
                      'heading' in row ? (
                        <motion.tr key={row.heading} layout="position" layoutDependency={listOrder} className="bg-muted/50">
                          <td colSpan={SORT_COLUMNS.length + 1} className="p-0">
                            <GroupToggle group={row} onToggle={() => toggleGroup(row.heading)} />
                          </td>
                        </motion.tr>
                      ) : (
                        <TaskTableRow
                          key={row.id}
                          order={listOrder}
                          task={row}
                          project={projectsById.get(row.projectId)}
                          onToggle={() => toggleTaskComplete(row.key)}
                          onOpen={() => openTaskDrawer(row.key)}
                          onOpenPage={() => router.push(`/tasks/${row.key}`)}
                        />
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* LIST VIEW — Mobile Card Stack */}
            <section className="md:hidden flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
              {rows.map((row) =>
                'heading' in row ? (
                  <motion.div key={row.heading} layout="position" layoutDependency={listOrder} className="bg-muted/50">
                    <GroupToggle group={row} onToggle={() => toggleGroup(row.heading)} />
                  </motion.div>
                ) : (
                  <motion.article
                    key={row.id}
                    layout="position"
                    layoutDependency={listOrder}
                    className="flex items-start gap-3 px-3 py-3"
                  >
                    <span className="flex h-5 items-center">
                      <CompleteButton task={row} onToggle={() => toggleTaskComplete(row.key)} />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <button type="button" onClick={() => openTaskDrawer(row.key)} className="min-w-0 text-left">
                        <span className={cn('block font-body text-body-md', row.status === 'done' && 'text-muted-foreground line-through')}>
                          {row.title}
                        </span>
                        <span className="font-body text-body-sm text-muted-foreground">
                          {row.key} · {projectsById.get(row.projectId)?.name}
                        </span>
                      </button>
                      <TagList tags={row.tags} />
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                        <StatusLabel status={row.status} />
                        <PriorityLabel priority={row.priority} />
                        <DueLabel task={row} />
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => router.push(`/tasks/${row.key}`)}
                      aria-label={t('Open {key} as page', { key: row.key })}
                    >
                      <Maximize2 />
                    </Button>
                  </motion.article>
                )
              )}
            </section>
          </>
        ) : (
          /* KANBAN VIEW (A Column per Status, with Drag-and-Drop) */
          <LayoutGroup>
            <section className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {COLUMNS.map((column) => {
                const colTasks = filteredTasks.filter((task) => task.status === column);
                return (
                  <div
                    key={column}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dropColumn !== column) setDropColumn(column);
                    }}
                    onDrop={() => {
                      const dragged = tasks.find((task) => task.key === draggedTaskKey);
                      if (dragged && dragged.status !== column) updateTaskStatus(dragged.key, column);
                      setDraggedTaskKey(null);
                      setDropColumn(null);
                    }}
                    className={cn(
                      'flex min-h-[220px] min-w-0 flex-col gap-2 rounded-xl p-2 transition-colors',
                      draggedTaskKey !== null && dropColumn === column ? 'bg-accent' : 'bg-muted/70'
                    )}
                  >
                    <div className="flex h-7 items-center gap-2 px-1">
                      <StatusIcon status={column} />
                      <span className="font-label text-label-md">{t(STATUS_LABELS[column])}</span>
                      <span className="font-body text-body-sm text-muted-foreground tabular-nums">{colTasks.length}</span>
                    </div>

                    {column === 'done' && colTasks.length === 0 && (
                      <p className="px-1 font-body text-body-sm text-muted-foreground">
                        {t('Drag a card here or mark it complete.')}
                      </p>
                    )}
                    {colTasks.map((task) => (
                      <motion.div key={task.id} layoutId={`card-${task.id}`} layout="position" layoutDependency={order}>
                        {/* Dragging is on an element of its own, because motion gives onDragStart another meaning. */}
                        <div
                          draggable
                          onDragStart={() => setDraggedTaskKey(task.key)}
                          onDragEnd={() => {
                            setDraggedTaskKey(null);
                            setDropColumn(null);
                          }}
                          className={cn(
                            'group relative flex cursor-grab flex-col gap-2 rounded-lg border border-border bg-surface p-3 transition-[border-color,opacity] hover:border-input active:cursor-grabbing',
                            draggedTaskKey === task.key && 'opacity-50'
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => openTaskDrawer(task.key)}
                            className="rounded pr-5 text-left font-body text-body-md focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            {task.title}
                          </button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => router.push(`/tasks/${task.key}`)}
                            title={t('Open as page')}
                            aria-label={t('Open {key} as page', { key: task.key })}
                            className="absolute right-1.5 top-1.5 size-7 bg-surface opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                          >
                            <Maximize2 className="size-3.5" />
                          </Button>
                          <TagList tags={task.tags} />
                          <div className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                            <span className="font-mono text-mono-sm">{task.key}</span>
                            <PriorityLabel priority={task.priority} />
                            {task.dueDate && <DueLabel task={task} />}
                            {task.assigneeId && (
                              <span className="ml-auto flex">
                                <Avatar memberId={task.assigneeId} size="xs" />
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                );
              })}
            </section>
          </LayoutGroup>
        )}
      </main>
    </MotionConfig>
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

function GroupToggle({ group, onToggle }: { group: GroupHeading; onToggle: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      aria-expanded={group.open}
      onClick={onToggle}
      className="flex h-9 w-full items-center gap-2 px-4 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      <ChevronDown
        aria-hidden="true"
        className={cn('size-4 shrink-0 text-muted-foreground transition-transform', !group.open && '-rotate-90')}
      />
      <StatusIcon status={group.heading} />
      <span className="font-label text-label-md">{t(STATUS_LABELS[group.heading])}</span>
      <span className="font-body text-body-sm text-muted-foreground tabular-nums">{group.count}</span>
    </button>
  );
}

function TaskTableRow({
  task,
  project,
  order,
  onToggle,
  onOpen,
  onOpenPage,
}: {
  task: TaskItem;
  project: ProjectItem | undefined;
  order: string;
  onToggle: () => void;
  onOpen: () => void;
  onOpenPage: () => void;
}) {
  const t = useT();

  return (
    <motion.tr layout="position" layoutDependency={order} className="group transition-colors hover:bg-muted/50">
      <td className="density-row h-11 pl-4">
        <span className="flex items-center">
          <CompleteButton task={task} onToggle={onToggle} />
        </span>
      </td>
      <td className="density-row h-11 whitespace-nowrap px-3 font-mono text-mono-sm text-muted-foreground">
        <button type="button" onClick={onOpenPage} className="hover:text-primary hover:underline" title={t('Open as page')}>
          {task.key}
        </button>
      </td>
      <td className="density-row relative h-11 w-full max-w-0 px-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className={cn(
              'min-w-0 truncate rounded text-left font-body text-body-md hover:text-primary focus-visible:outline-2 focus-visible:outline-ring',
              task.status === 'done' && 'text-muted-foreground line-through'
            )}
          >
            {task.title}
          </button>
          <TagList tags={task.tags} max={3} className="max-w-[55%] shrink-0" />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenPage}
          className="absolute right-2 top-1/2 h-7 -translate-y-1/2 border-border px-2 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Maximize2 className="size-3" />
          {t('Open')}
        </Button>
      </td>
      <td className="density-row h-11 whitespace-nowrap px-3">
        <span className="block max-w-[160px] truncate font-body text-body-sm text-muted-foreground">{project?.name}</span>
      </td>
      <td className="density-row h-11 px-3">
        <StatusLabel status={task.status} />
      </td>
      <td className="density-row h-11 px-3">
        <PriorityLabel priority={task.priority} />
      </td>
      <td className="density-row h-11 pl-3 pr-4 text-right">
        <DueLabel task={task} />
      </td>
    </motion.tr>
  );
}
