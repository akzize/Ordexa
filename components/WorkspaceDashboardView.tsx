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
  PauseCircle,
  PlayCircle,
  Rocket,
  Terminal,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { Avatar } from '@/components/Avatar';
import { WorkspaceNotebookIllustration } from '@/components/Doodles';
import { VELOCITY_CHART_DATA } from '@/lib/seed-data';

function formatSeconds(sec: number) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

function formatHoursMinutes(sec: number) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  return `${hrs}h ${mins}m`;
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="py-1 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
      {children}
    </p>
  );
}

export function WorkspaceDashboardView() {
  const router = useTransitionRouter();
  const {
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    workspaceDocs,
    timeEntries,
    timerSeconds,
    timerRunning,
    timerProjectName,
    timerTaskTitle,
    toggleTimer,
    calendarEvents,
    activities,
    toggleTaskComplete,
    openTaskDrawer,
    openCreateTaskModal,
    createDocPage,
    setActiveDocId,
  } = useOrdexa();
  const { user } = useAuth();

  const [chartTab, setChartTab] = useState<'week' | 'month'>('week');
  const [selectedCalDay, setSelectedCalDay] = useState<number>(1);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState<number>(0);

  const upcomingTasks = useMemo(
    () => workspaceTasks.filter((t) => t.kind === 'task').slice(0, 4),
    [workspaceTasks]
  );

  const openBugs = useMemo(
    () => workspaceTasks.filter((t) => t.kind === 'bug' && !t.completed).slice(0, 3),
    [workspaceTasks]
  );

  const shippedCount = useMemo(
    () => 14 + workspaceTasks.filter((t) => t.completed).length,
    [workspaceTasks]
  );

  const dueTodayCount = useMemo(
    () => workspaceTasks.filter((t) => t.dueToday && !t.completed).length,
    [workspaceTasks]
  );

  const activeTimeTotalSeconds = useMemo(
    () => timeEntries.reduce((acc, item) => acc + item.durationSeconds, 0),
    [timeEntries]
  );

  const chartSeries = VELOCITY_CHART_DATA[chartTab];
  const chartMax = useMemo(
    () => Math.max(...chartSeries.bars.map((b) => b.tasks + b.bugs), 1),
    [chartSeries]
  );

  // Calendar month calculation starting Dec 2026
  const baseMonth = 11 + calendarMonthOffset; // Dec 2026
  const calDate = new Date(2026, baseMonth, 1);
  const calYear = calDate.getFullYear();
  const calMonthIndex = calDate.getMonth();
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const calLabel = `${monthNames[calMonthIndex]} ${calYear}`;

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
          <div className="flex items-center gap-2 font-label text-label-sm text-light-primary dark:text-dark-primary">
            <span>{activeWorkspace.name}</span>
            <span aria-hidden="true">·</span>
            <span>Sprint 14</span>
            <span aria-hidden="true">·</span>
            <span>Day 6 of 10</span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Good morning{user ? `, ${user.name.split(' ')[0]}` : ''}!
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            You shipped {shippedCount} tasks this week. {dueTodayCount} deadlines are queued for today and 3 pull
            requests are ready for your review.
          </p>

          {/* Quick Actions Row */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => openCreateTaskModal('task')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <ListPlus className="w-4 h-4" />
              <span className="font-label text-label-md">New task</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateTaskModal('bug')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <Bug className="w-4 h-4 text-coral" />
              <span className="font-label text-label-md">Log bug</span>
            </button>
            <button
              type="button"
              onClick={() => {
                createDocPage();
                router.push('/docs');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <FileEdit className="w-4 h-4 text-sky" />
              <span className="font-label text-label-md">New doc</span>
            </button>
            <button
              type="button"
              onClick={toggleTimer}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              {timerRunning ? (
                <PauseCircle className="w-4 h-4 text-coral" />
              ) : (
                <PlayCircle className="w-4 h-4 text-mint" />
              )}
              <span className="font-label text-label-md">{timerRunning ? 'Pause timer' : 'Start timer'}</span>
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
              Active projects
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              {workspaceProjects.length} active
            </span>
          </div>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
          >
            <span className="font-label text-label-md">View all</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 density-gap items-stretch">
          {workspaceProjects.slice(0, 3).map((proj) => {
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
            const statusTone =
              proj.statusTone === 'mint'
                ? 'text-on-mint-container dark:text-mint'
                : proj.statusTone === 'amber'
                ? 'text-on-amber-container dark:text-amber'
                : 'text-light-primary dark:text-dark-primary';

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
                        <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {proj.category}
                        </span>
                      </div>
                    </div>
                    <span className={`font-label text-label-sm whitespace-nowrap ${statusTone}`}>
                      {proj.statusLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {proj.description}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {proj.milestoneLabel}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {proj.progress}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${proj.progress}%` }} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex -space-x-2">
                      {proj.memberIds.map((mId) => (
                        <Avatar key={mId} memberId={mId} size="sm" ring />
                      ))}
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                      {proj.openTasksCount} tasks · {proj.openBugsCount} bugs
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Analytics & Time Tracking Row (8 cols Chart + 4 cols Time Summary) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 density-gap items-stretch">
        {/* Task Completion Chart */}
        <article className="lg:col-span-8 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col justify-between gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Task completion velocity
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Tasks shipped vs. bugs resolved across workspace
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Chart timeframe"
              className="inline-flex items-center p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={chartTab === 'week'}
                onClick={() => setChartTab('week')}
                className={`px-3 py-1 rounded-md font-label text-label-md transition-colors whitespace-nowrap ${
                  chartTab === 'week'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface'
                }`}
              >
                Week
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={chartTab === 'month'}
                onClick={() => setChartTab('month')}
                className={`px-3 py-1 rounded-md font-label text-label-md transition-colors whitespace-nowrap ${
                  chartTab === 'month'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface'
                }`}
              >
                Month
              </button>
            </div>
          </header>

          {/* Summary Metrics */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-light-primary dark:bg-dark-primary" />
              <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Tasks completed:
              </span>
              <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {chartSeries.tasksTotal}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-mint" />
              <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Bugs fixed:
              </span>
              <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {chartSeries.bugsTotal}
              </span>
            </div>
            <span className="font-label text-label-sm text-on-mint-container dark:text-mint">
              {chartSeries.deltaLabel}
            </span>
          </div>

          {/* Bar Chart */}
          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 border-b border-light-border dark:border-dark-border pb-2">
            {chartSeries.bars.map((item) => {
              const taskH = Math.max(12, Math.round((item.tasks / chartMax) * 120));
              const bugH = item.bugs > 0 ? Math.max(8, Math.round((item.bugs / chartMax) * 120)) : 0;
              return (
                <div key={item.label} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                  <div className="w-full max-w-[36px] flex flex-col justify-end gap-0.5">
                    {bugH > 0 && (
                      <div
                        className="w-full rounded-t-sm bg-mint animate-bar transition-opacity group-hover:opacity-85"
                        style={{ height: `${bugH}px` }}
                        title={`${item.bugs} bugs resolved`}
                      />
                    )}
                    <div
                      className="w-full rounded-sm bg-light-primary dark:bg-dark-primary animate-bar transition-opacity group-hover:opacity-90"
                      style={{ height: `${taskH}px` }}
                      title={`${item.tasks} tasks completed`}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Time Tracking Summary */}
        <article className="lg:col-span-4 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col justify-between gap-4">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Time tracking
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                {formatHoursMinutes(activeTimeTotalSeconds)} logged this week
              </p>
            </div>
            <span className="font-label text-label-sm text-on-mint-container dark:text-mint whitespace-nowrap">
              Billable 82%
            </span>
          </header>

          {/* Active Timer Box */}
          <div className="p-3 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-border dark:border-dark-border flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-label text-label-sm text-light-primary dark:text-dark-primary block whitespace-nowrap">
                {timerProjectName}
              </span>
              <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate block">
                {timerTaskTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={toggleTimer}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:border-lavender shrink-0"
            >
              {timerRunning ? (
                <PauseCircle className="w-4 h-4 text-coral" />
              ) : (
                <PlayCircle className="w-4 h-4 text-mint" />
              )}
              <span className="font-mono text-mono-md tabular-nums">{formatSeconds(timerSeconds)}</span>
            </button>
          </div>

          {/* Project Time Breakdown */}
          <div className="flex flex-col gap-2.5">
            {timeEntries.length === 0 && <EmptyNote>No time logged yet</EmptyNote>}
            {timeEntries.slice(0, 3).map((entry) => {
              const pct = Math.min(100, Math.round((entry.durationSeconds / Math.max(1, activeTimeTotalSeconds)) * 100));
              const barCls =
                entry.tone === 'primary'
                  ? 'bg-light-primary dark:bg-dark-primary'
                  : entry.tone === 'sky'
                  ? 'bg-sky'
                  : 'bg-mint';
              return (
                <div key={entry.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {entry.projectName}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                      {formatHoursMinutes(entry.durationSeconds)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div className={`h-full rounded-full ${barCls}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* 4. Main Operational Grid (7 cols Deadlines + Open Bugs | 5 cols Mini Calendar + Docs + Activity) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 density-gap items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5 density-gap">
          {/* Upcoming Deadlines */}
          <article className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 density-card flex flex-col gap-3">
            <header className="flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Upcoming deadlines
                </h2>
                <span className="font-mono text-mono-sm text-on-amber-container dark:text-amber tabular-nums">
                  {upcomingTasks.filter((t) => !t.completed).length} due soon
                </span>
              </div>
              <Link href="/tasks" className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline">
                All tasks
              </Link>
            </header>

            <div className="divide-y divide-light-border dark:divide-dark-border">
              {upcomingTasks.length === 0 && <EmptyNote>No tasks yet</EmptyNote>}
              {upcomingTasks.map((task) => {
                const statusText =
                  task.status === 'in-progress'
                    ? 'In progress'
                    : task.status === 'in-review'
                    ? 'In review'
                    : task.status === 'done'
                    ? 'Done'
                    : 'Todo';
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
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Complete task ${task.key}`}
                        className={`w-5 h-5 rounded border-2 inline-flex items-center justify-center shrink-0 transition-colors ${
                          task.completed
                            ? 'bg-mint border-mint text-dark-on-primary animate-check'
                            : 'border-light-border dark:border-dark-border hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openTaskDrawer(task.key)}
                        className="text-left min-w-0"
                      >
                        <span
                          className={`font-label text-label-md block truncate transition-colors ${
                            task.completed
                              ? 'line-through text-light-on-surface-muted dark:text-dark-on-surface-muted'
                              : 'text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {task.key} · {task.projectName}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md font-label text-label-sm whitespace-nowrap ${statusBadge}`}
                      >
                        {statusText}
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
                  Open bugs
                </h2>
                <span className="font-mono text-mono-sm text-on-coral-container dark:text-coral tabular-nums">
                  {workspaceTasks.filter((t) => t.kind === 'bug' && !t.completed).length} open
                </span>
              </div>
              <Link
                href="/tasks?filter=bugs"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Bug tracker
              </Link>
            </header>

            <div className="flex flex-col gap-2">
              {openBugs.length === 0 && <EmptyNote>No open bugs</EmptyNote>}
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
                        {bug.priority}
                      </span>
                      <Avatar memberId={bug.assigneeId} size="sm" />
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
                className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
              >
                {calLabel}
              </Link>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCalendarMonthOffset((m) => m - 1)}
                  aria-label="Previous month"
                  className="w-7 h-7 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMonthOffset((m) => m + 1)}
                  aria-label="Next month"
                  className="w-7 h-7 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </header>

            <div className="grid grid-cols-7 gap-1 text-center">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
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
                    No events on {monthNames[calMonthIndex]} {selectedCalDay}
                  </span>
                  <Link href="/calendar" className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                    Schedule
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
                Recent documents
              </h2>
              <Link href="/docs" className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline">
                All docs
              </Link>
            </header>

            <div className="flex flex-col gap-1.5">
              {workspaceDocs.length === 0 && <EmptyNote>No documents yet</EmptyNote>}
              {workspaceDocs.slice(0, 2).map((doc, idx) => (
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
                        idx === 0
                          ? 'bg-sky-container text-on-sky-container'
                          : 'bg-primary-container text-on-primary-container'
                      }`}
                    >
                      {idx === 0 ? <FileText className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface block truncate">
                        {doc.title}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {doc.updatedAtLabel}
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
                Recent activity
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Today
              </span>
            </header>

            <div className="flex flex-col gap-3">
              {activities.length === 0 && <EmptyNote>No activity yet</EmptyNote>}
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
                      {act.timeAgo}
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
