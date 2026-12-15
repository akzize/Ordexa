'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';

const csvText = (text: string) => `"${text.replace(/"/g, '""')}"`;

export default function ReportsPage() {
  const { showToast } = useOrdexa();
  const { tasks } = useTasks();
  const { projects } = useWorkspaces();

  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const openBugs = tasks.filter((t) => t.kind === 'bug' && t.status !== 'done').length;

  const exportCsv = () => {
    const rows = [
      ['Key', 'Title', 'Project', 'Status', 'Priority', 'Due'],
      ...tasks.map((t) => [
        t.key,
        csvText(t.title),
        csvText(projects.find((p) => p.id === t.projectId)?.name ?? ''),
        t.status,
        t.priority,
        t.dueDate ?? '',
      ]),
    ]
      .map((r) => r.join(','))
      .join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ordexa-tasks.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported CSV report');
  };

  return (
    <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg">Reports</h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Finished tasks, open bugs and a CSV export of every task.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
        >
          <Download className="w-4 h-4" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5">
          <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted block">
            Finished tasks
          </span>
          <span className="font-display text-display-lg tabular-nums mt-1 block">{completedTasks}</span>
        </div>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5">
          <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted block">
            Open bugs
          </span>
          <span className="font-display text-display-lg tabular-nums mt-1 block text-on-coral-container dark:text-coral">
            {openBugs}
          </span>
        </div>
      </section>

      {/* GitHub */}
      <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 flex flex-col gap-3">
        <h2 className="font-title text-title-lg">GitHub</h2>
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          GitHub isn&apos;t connected yet.
        </p>
      </section>
    </main>
  );
}
