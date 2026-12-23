'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bug,
  Check,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  FileText,
  Globe,
  ListPlus,
  Rocket,
  Terminal,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDocs } from '@/context/DocContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { isJournal } from '@/lib/docs';
import { useT, type Message } from '@/lib/i18n';
import { compareDueDates, dueLabel, isDueToday, needsAttention, STATUS_LABELS, timeLabel } from '@/lib/tasks';
import { WorkspaceNotebookIllustration } from '@/components/Doodles';

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="py-1 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
      {children}
    </p>
  );
}

export function WorkspaceDashboardView() {
  const t = useT();
  const router = useTransitionRouter();
  const { calendarEvents, activities, openTaskDrawer, openCreateTaskModal, openCreateProjectModal } = useOrdexa();
  const { docs, listStatus, createDocPage, setActiveDocId } = useDocs();
  const { user } = useAuth();
  const { activeWorkspace, projects } = useWorkspaces();
  const { tasks, toggleTaskComplete } = useTasks();

  const [selectedCalDay, setSelectedCalDay] = useState<number>(1);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState<number>(0);

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.kind === 'task' && task.status !== 'done' && task.dueDate !== null)
        .sort(compareDueDates)
        .slice(0, 4),
    [tasks]
  );

  const openBugs = useMemo(
    () => tasks.filter((task) => task.kind === 'bug' && task.status !== 'done').slice(0, 3),
    [tasks]
  );

  const dueTodayCount = useMemo(
    () => tasks.filter((task) => isDueToday(task) && task.status !== 'done').length,
    [tasks]
  );

  // Calendar month calculation starting Dec 2026
  const baseMonth = 11 + calendarMonthOffset; // Dec 2026
  const calDate = new Date(2026, baseMonth, 1);
  const calYear = calDate.getFullYear();
  const calMonthIndex = calDate.getMonth();
  const calLabel = t.date(calDate, { month: 'long', year: 'numeric' });
  // January 1st, 2024 was a Monday.
  const weekdays = [1, 2, 3, 4, 5, 6, 7].map((day) =>
    t.date(new Date(2024, 0, day), { weekday: 'short' }).slice(0, 2)
  );

  const dayEvents = useMemo(
    () =>
      calendarEvents.filter(
        (ev) => ev.day === selectedCalDay && ev.month === calMonthIndex && ev.year === calYear
      ),
    [calendarEvents, selectedCalDay, calMonthIndex, calYear]
  );

  const daysGrid = useMemo(() => {
    const daysInMonth = new Date(calYear, calMonthIndex + 1, 0).getDate();
    const firstWeekday = (new Date(calYear, calMonthIndex, 1).getDay() + 6) % 7; // Mon=0
    const prevDaysCount = new Date(calYear, calMonthIndex, 0).getDate();
    const cells: { day: number; inMonth: boolean }[] = [];
    for (let i = firstWeekday - 1; i >= 0; i--) {
      cells.push({ day: prevDaysCount - i, inMonth: false });
    }
    for (let d = 1; d <= 14 - firstWeekday; d++) {
      if (d <= daysInMonth) cells.push({ day: d, inMonth: true });
    }
    return cells;
  }, [calYear, calMonthIndex]);

  return (
    <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-6 density-gap">
      {/* 1. Playful Welcome Banner + Quick Actions */}
      <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 lg:p-6 density-card flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex flex-col gap-3 max-w-2xl">
          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
            {activeWorkspace?.name}
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {user ? t('Good morning, {name}!', { name: user.name.split(' ')[0] }) : t('Good morning!')}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            {dueTodayCount === 0
              ? t('Nothing is due today.')
              : t.count(dueTodayCount, '{count} task is due today.', '{count} tasks are due today.')}
          </p>

          {/* Quick Actions Row */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => openCreateTaskModal('task')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <ListPlus className="w-4 h-4" />
              <span className="font-label text-label-md">{t('New task')}</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateTaskModal('bug')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <Bug className="w-4 h-4 text-coral" />
              <span className="font-label text-label-md">{t('Log bug')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void createDocPage();
                router.push('/docs');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <FileEdit className="w-4 h-4 text-sky" />
              <span className="font-label text-label-md">{t('New doc')}</span>
            </button>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-center shrink-0">
          <WorkspaceNotebookIllustration />
        </div>
      </section>

      {/* 2. Active Projects (3-Column Equal-Height Grid) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {t('Projects')}
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              {projects.length}
            </span>
          </div>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
          >
            <span className="font-label text-label-md">{t('All tasks')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {projects.length === 0 && (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-wrap items-center justify-between gap-4">
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t('Tasks belong to projects. Create the first one to get started.')}
            </p>
            <Button onClick={openCreateProjectModal}>{t('Create project')}</Button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 density-gap items-stretch">
          {projects.map((proj) => {
            const projectTasks = tasks.filter((task) => task.projectId === proj.id);
            const doneCount = projectTasks.filter((task) => task.status === 'done').length;
            const openBugCount = projectTasks.filter((task) => task.kind === 'bug' && task.status !== 'done').length;
            const progress = projectTasks.length === 0 ? 0 : Math.round((doneCount / projectTasks.length) * 100);
            const IconComp =
              proj.icon === 'rocket'
                ? Rocket
                : proj.icon === 'globe'
                ? Globe
                : proj.icon === 'terminal'
                ? Terminal
                : FileText;
            const iconTone =
              proj.tone === 'primary'
                ? 'bg-primary-container text-on-primary-container'
                : proj.tone === 'sky'
                ? 'bg-sky-container text-on-sky-container'
                : proj.tone === 'mint'
                ? 'bg-mint-container text-on-mint-container'
                : 'bg-amber-container text-on-amber-container';
            const barColor =
              proj.tone === 'primary'
                ? 'bg-light-primary dark:bg-dark-primary'
                : proj.tone === 'sky'
                ? 'bg-sky'
                : proj.tone === 'mint'
                ? 'bg-mint'
                : 'bg-amber';
            return (
              <Link
                key={proj.id}
                href="/tasks"
                className="h-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:border-lavender transition-all"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${iconTone}`}>
                        <IconComp className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                          {proj.name}
                        </h3>
                        <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {proj.prefix}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {proj.description}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t('{done} of {total} tasks done', { done: doneCount, total: projectTasks.length })}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {progress}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${progress}%` }} />
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {t.count(openBugCount, '{count} open bug', '{count} open bugs')}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Main Operational Grid (7 cols Deadlines + Open Bugs | 5 cols Mini Calendar + Docs + Activity) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 density-gap items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5 density-gap">
          {/* Upcoming Deadlines */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col gap-3">
            <header className="flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t('Upcoming deadlines')}
                </h2>
              </div>
              <Link href="/tasks" className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline">
                {t('All tasks')}
              </Link>
            </header>

            <div className="divide-y divide-light-border dark:divide-dark-border">
              {upcomingTasks.length === 0 && <EmptyNote>{t('No open tasks with a due date')}</EmptyNote>}
              {upcomingTasks.map((task) => {
                const statusBadge =
                  task.status === 'in-progress'
                    ? 'bg-primary-container text-on-primary-container'
                    : task.status === 'in-review'
                    ? 'bg-amber-container text-on-amber-container'
                    : task.status === 'done'
                    ? 'bg-mint-container text-on-mint-container'
                    : 'bg-sky-container text-on-sky-container';

                return (
                  <div key={task.id} className="py-3 density-row flex items-center justify-between gap-4 group">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.key)}
                        aria-label={t('Complete {key}', { key: task.key })}
                        className={`w-5 h-5 rounded border-2 inline-flex items-center justify-center shrink-0 transition-colors ${
                          task.status === 'done'
                            ? 'bg-mint border-mint text-dark-on-primary animate-check'
                            : 'border-light-border dark:border-dark-border hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        {task.status === 'done' && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openTaskDrawer(task.key)}
                        className="text-left min-w-0"
                      >
                        <span
                          className={`font-label text-label-md block truncate transition-colors ${
                            task.status === 'done'
                              ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                              : 'text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {task.key} · {projects.find((p) => p.id === task.projectId)?.name}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm whitespace-nowrap ${statusBadge}`}
                      >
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
                  </div>
                );
              })}
            </div>
          </article>

          {/* Open Bugs */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col gap-3">
            <header className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Bug className="w-5 h-5 text-coral" />
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t('Open bugs')}
                </h2>
                <span className="font-mono text-mono-sm text-on-coral-container dark:text-coral tabular-nums">
                  {tasks.filter((task) => task.kind === 'bug' && task.status !== 'done').length}
                </span>
              </div>
              <Link
                href="/tasks?filter=bugs"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                {t('Bug tracker')}
              </Link>
            </header>

            <div className="flex flex-col gap-2">
              {openBugs.length === 0 && <EmptyNote>{t('No open bugs')}</EmptyNote>}
              {openBugs.map((bug) => {
                const keyColor =
                  bug.priority === 'High' || bug.priority === 'Urgent'
                    ? 'text-on-coral-container dark:text-coral'
                    : bug.priority === 'Medium'
                    ? 'text-on-amber-container dark:text-amber'
                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted';
                const prioBadge =
                  bug.priority === 'High' || bug.priority === 'Urgent'
                    ? 'bg-coral-container text-on-coral-container'
                    : bug.priority === 'Medium'
                    ? 'bg-amber-container text-on-amber-container'
                    : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted';

                return (
                  <button
                    key={bug.id}
                    type="button"
                    onClick={() => openTaskDrawer(bug.key)}
                    className="w-full text-left p-3 density-row rounded-xl bg-light-surface-container/60 dark:bg-dark-surface-container/60 hover:bg-light-surface-container dark:hover:bg-dark-surface-container border border-transparent hover:border-light-border dark:hover:border-dark-border flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`font-mono text-mono-sm shrink-0 ${keyColor}`}>{bug.key}</span>
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {bug.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${prioBadge}`}>
                        {t(bug.priority)}
                      </span>
                      {bug.assigneeId && <Avatar memberId={bug.assigneeId} size="sm" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </article>
        </div>

        {/* Right Column (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-5 density-gap">
          {/* Mini Calendar */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col gap-3">
            <header className="flex items-center justify-between">
              <Link
                href="/calendar"
                className="first-letter:uppercase font-title text-title-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
              >
                {calLabel}
              </Link>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCalendarMonthOffset((m) => m - 1)}
                  aria-label={t('Previous month')}
                  className="w-7 h-7 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMonthOffset((m) => m + 1)}
                  aria-label={t('Next month')}
                  className="w-7 h-7 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </header>

            <div className="grid grid-cols-7 gap-1 text-center">
              {weekdays.map((d) => (
                <span
                  key={d}
                  className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted py-1"
                >
                  {d}
                </span>
              ))}
              {daysGrid.map((cell, idx) => {
                if (!cell.inMonth) {
                  return (
                    <span
                      key={`prev-${idx}`}
                      className="py-1.5 font-mono text-mono-sm text-light-on-surface-muted/50 dark:text-dark-on-surface-muted/50 tabular-nums"
                    >
                      {cell.day}
                    </span>
                  );
                }
                const hasEv = calendarEvents.find(
                  (e) => e.day === cell.day && e.month === calMonthIndex && e.year === calYear
                );
                const isSelected = cell.day === selectedCalDay;
                const dotColor =
                  hasEv?.tone === 'amber'
                    ? 'bg-amber'
                    : hasEv?.tone === 'mint'
                    ? 'bg-mint'
                    : hasEv?.tone === 'coral'
                    ? 'bg-coral'
                    : 'bg-primary-brand';

                return (
                  <button
                    key={cell.day}
                    type="button"
                    onClick={() => setSelectedCalDay(cell.day)}
                    className={`relative py-1.5 rounded-lg font-mono text-mono-sm tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {cell.day}
                    {hasEv && !isSelected && (
                      <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${dotColor}`} />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Day Schedule */}
            <div className="pt-2.5 border-t border-light-border dark:border-dark-border flex flex-col gap-1.5">
              {dayEvents.length === 0 ? (
                <div className="flex items-center justify-between py-1">
                  <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {t('No events on {date}', {
                      date: t.date(new Date(calYear, calMonthIndex, selectedCalDay), { month: 'long', day: 'numeric' }),
                    })}
                  </span>
                  <Link href="/calendar" className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                    {t('Schedule')}
                  </Link>
                </div>
              ) : (
                dayEvents.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-2 py-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          ev.tone === 'sky' ? 'bg-sky' : ev.tone === 'amber' ? 'bg-amber' : 'bg-primary-brand'
                        }`}
                      />
                      <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {ev.title}
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">
                      {ev.time}
                    </span>
                  </div>
                ))
              )}
            </div>
          </article>

          {/* Recent Documents */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col gap-3">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {t('Recent documents')}
              </h2>
              <Link href="/docs" className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline">
                {t('All docs')}
              </Link>
            </header>

            <div className="flex flex-col gap-1.5">
              {listStatus === 'loading' && docs.length === 0 && <EmptyNote>{t('Loading…')}</EmptyNote>}
              {listStatus === 'failed' && <EmptyNote>{t("Couldn't load the docs.")}</EmptyNote>}
              {listStatus === 'ready' && docs.length === 0 && <EmptyNote>{t('No documents yet')}</EmptyNote>}
              {docs.slice(0, 2).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setActiveDocId(doc.id);
                    router.push('/docs');
                  }}
                  className="p-2 rounded-xl hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between gap-3 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${
                        isJournal(doc)
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-sky-container text-on-sky-container'
                      }`}
                    >
                      {isJournal(doc) ? <BookOpen className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface block truncate">
                        {doc.title || t('Untitled page')}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {timeLabel(doc.updatedAt)}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0" />
                </button>
              ))}
            </div>
          </article>

          {/* Recent Activity */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col gap-3">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {t('Recent activity')}
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t('Today')}
              </span>
            </header>

            <div className="flex flex-col gap-3">
              {activities.length === 0 && <EmptyNote>{t('No activity yet')}</EmptyNote>}
              {activities.slice(0, 4).map((act) => (
                <div key={act.id} className="flex items-start gap-2.5">
                  <Avatar memberId={act.actorId} size="md" className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                      {act.actionPrefix}{' '}
                      <span
                        className={
                          act.highlightTone === 'primary'
                            ? 'font-mono text-mono-sm text-light-primary dark:text-dark-primary'
                            : act.highlightTone === 'mint'
                            ? 'font-mono text-mono-sm text-on-mint-container dark:text-mint'
                            : 'font-semibold'
                        }
                      >
                        {act.highlight}
                      </span>{' '}
                      {act.actionSuffix}
                    </p>
                    <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {t(act.timeAgo as Message)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
