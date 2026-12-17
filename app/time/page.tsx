'use client';

import React from 'react';
import { Check, PauseCircle, PlayCircle, Timer } from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { useT, type Message } from '@/lib/i18n';

function formatSeconds(sec: number) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

function formatDuration(sec: number) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  return `${hrs}h ${mins}m`;
}

export default function TimeTrackingPage() {
  const t = useT();
  const { timeEntries, timerSeconds, timerRunning, timerProjectName, timerTaskTitle, toggleTimer, logTimerSession } =
    useOrdexa();

  const totalSeconds = timeEntries.reduce((acc, e) => acc + e.durationSeconds, 0);

  return (
    <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {t('Time tracking')}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {t('Live session timer and billable project logs ({duration} total this week).', {
              duration: formatDuration(totalSeconds),
            })}
          </p>
        </div>
      </div>

      {/* Live Active Timer Card */}
      <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-xl bg-primary-container text-on-primary-container inline-flex items-center justify-center">
            <Timer className="w-6 h-6" />
          </span>
          <div>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary block">
              {timerProjectName}
            </span>
            <h2 className="font-title text-title-lg">{timerTaskTitle}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-headline-md tabular-nums px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
            {formatSeconds(timerSeconds)}
          </span>
          <button
            type="button"
            onClick={toggleTimer}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface font-label text-label-md hover:border-lavender"
          >
            {timerRunning ? <PauseCircle className="w-4 h-4 text-coral" /> : <PlayCircle className="w-4 h-4 text-mint" />}
            <span>{timerRunning ? t('Pause') : t('Resume')}</span>
          </button>
          <button
            type="button"
            onClick={logTimerSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            <Check className="w-4 h-4" />
            <span>{t('Log session')}</span>
          </button>
        </div>
      </section>

      {/* Time Entries Table */}
      <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border bg-light-surface-container/60 dark:bg-dark-surface-container/60">
                <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t('Project')}
                </th>
                <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t('Task')}
                </th>
                <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t('Billing')}
                </th>
                <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t('Logged')}
                </th>
                <th className="py-3 px-4 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted text-right">
                  {t('Duration')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-border dark:divide-dark-border">
              {timeEntries.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 px-4 text-center font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted"
                  >
                    {t('No time logged in this workspace yet')}
                  </td>
                </tr>
              )}
              {timeEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-light-surface-container/40 dark:hover:bg-dark-surface-container/40">
                  <td className="py-3 px-4 font-label text-label-md">{entry.projectName}</td>
                  <td className="py-3 px-4 font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {entry.taskTitle}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md font-label text-label-sm ${
                        entry.billable
                          ? 'bg-mint-container text-on-mint-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted'
                      }`}
                    >
                      {entry.billable ? t('Billable') : t('Internal')}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {t(entry.dateLabel as Message)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-mono-md tabular-nums">
                    {formatDuration(entry.durationSeconds)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
