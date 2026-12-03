'use client';

import React from 'react';
import { Download, GitBranch } from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';

export default function ReportsPage() {
  const { workspaceProjects, workspaceTasks, timeEntries, showToast } = useOrdexa();

  const completedTasks = workspaceTasks.filter((t) => t.completed).length + 14;
  const openBugs = workspaceTasks.filter((t) => t.kind === 'bug' && !t.completed).length;

  const exportCsv = () => {
    const rows = [
      ['Key', 'Title', 'Project', 'Status', 'Priority', 'Due'],
      ...workspaceTasks.map((t) => [t.key, `"${t.title}"`, t.projectName, t.status, t.priority, t.dueLabel]),
    ]
      .map((r) => r.join(','))
      .join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ordexa-sprint-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported CSV report');
  };

  return (
    <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg">Reports & GitHub Sync</h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Sprint delivery velocity, repository sync status, and CSV exports.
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
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5">
          <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted block">
            Tasks shipped this sprint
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
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5">
          <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted block">
            Logged time entries
          </span>
          <span className="font-display text-display-lg tabular-nums mt-1 block">{timeEntries.length}</span>
        </div>
      </section>

      {/* Connected GitHub Repositories */}
      <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 flex flex-col gap-3">
        <h2 className="font-title text-title-lg">Connected GitHub repositories</h2>
        <div className="divide-y divide-light-border dark:divide-dark-border">
          {workspaceProjects.map((proj) => (
            <div key={proj.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <GitBranch className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <div>
                  <span className="font-mono text-mono-md block">{proj.githubRepo}</span>
                  <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Linked to {proj.name}
                  </span>
                </div>
              </div>
              <span className="font-mono text-mono-sm text-on-mint-container dark:text-mint tabular-nums">
                {proj.progress}% milestone complete
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
