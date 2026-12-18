'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { StyledSelect } from '@/components/ui/select';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { api, errorMessage, isGone } from '@/lib/api';
import { useT } from '@/lib/i18n';

interface GitHubAccount {
  id: number;
  account: string;
  /** Where the account's owner chooses which repositories Ordexa can see. */
  url: string;
  suspended: boolean;
  repositories: { id: number; full_name: string; project_id: number | null }[];
}

const NONE = 'none';

/**
 * In the settings, for owners: which repository belongs to which project.
 * Hidden until a GitHub account is connected, which happens on the server with
 * `php artisan github:connect`.
 */
export function GitHubRepositories() {
  const t = useT();
  const { activeWorkspace, projects } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [accounts, setAccounts] = useState<GitHubAccount[] | 'failed'>([]);
  const [saving, setSaving] = useState(false);
  const workspacePath = `/api/workspaces/${activeWorkspace?.id}`;

  const load = useCallback(
    () =>
      api<{ data: GitHubAccount[] }>('GET', `${workspacePath}/github`).then(
        ({ data }) => setAccounts(data),
        // A 404 comes from an API that doesn't offer this yet.
        (error) => setAccounts(isGone(error) ? [] : 'failed')
      ),
    [workspacePath]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const link = async (projectId: string, repositoryId: string) => {
    setSaving(true);
    try {
      await api('PUT', `${workspacePath}/projects/${projectId}/repository`, {
        repository_id: repositoryId === NONE ? null : Number(repositoryId),
      });
    } catch (error) {
      showToast(errorMessage(error));
    }
    // Also after a problem: then something has changed since the list was loaded.
    await load();
    setSaving(false);
  };

  if (accounts === 'failed') {
    return (
      <Section>
        <div role="status" className="flex items-center justify-between gap-3 font-body text-body-sm text-muted-foreground">
          <span>{t("Couldn't load the GitHub repositories.")}</span>
          <Button variant="outline" size="sm" onClick={load}>
            {t('Try again')}
          </Button>
        </div>
      </Section>
    );
  }
  if (accounts.length === 0) return null;

  const repositories = accounts.flatMap((account) => account.repositories);

  return (
    <Section>
      {projects.length === 0 && (
        <p className="font-body text-body-sm text-muted-foreground">{t('Create a project first, then link it here.')}</p>
      )}
      <ul className="flex flex-col gap-2.5">
        {projects.map((project) => {
          const linked = repositories.find((repository) => String(repository.project_id) === project.id);
          return (
            <li key={project.id} className="flex items-center gap-2.5">
              <span className="min-w-0 flex-1 truncate font-label text-label-md">{project.name}</span>
              <StyledSelect
                ariaLabel={t('Repository of {project}', { project: project.name })}
                size="sm"
                value={linked ? String(linked.id) : NONE}
                disabled={saving}
                onValueChange={(id) => void link(project.id, id)}
                className="w-40 shrink-0 sm:w-48"
                options={[
                  { value: NONE, label: t('No repository') },
                  ...repositories
                    .filter((repository) => repository.project_id === null || repository === linked)
                    .map((repository) => ({ value: String(repository.id), label: repository.full_name })),
                ]}
              />
            </li>
          );
        })}
      </ul>
      <ul className="flex flex-col gap-1 font-body text-body-sm text-muted-foreground">
        {accounts.map(({ id, account, url, suspended }) => (
          <li key={id}>
            {suspended && `${t('{account} is suspended on GitHub.', { account })} `}
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {t('Choose the repositories of {account} on GitHub', { account })}
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  const t = useT();

  return (
    <section className="flex flex-col gap-3 pt-4 border-t border-light-border dark:border-dark-border">
      <h3 className="font-label text-label-md">{t('GitHub repositories')}</h3>
      {children}
    </section>
  );
}
