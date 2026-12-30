'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FormMessage } from '@/components/auth/AuthCard';
import { ConfirmDialog } from '@/components/FormDialog';
import { GitHubAccountDialog } from '@/components/GitHubAccountDialog';
import { Button } from '@/components/ui/button';
import { StyledSelect } from '@/components/ui/select';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { api, errorMessage, isGone, type ApiAnswer } from '@/lib/api';
import { currentGitHubResult, readGitHubResult } from '@/lib/github-connection';
import { useT } from '@/lib/i18n';

type Answer = ApiAnswer<'/workspaces/{workspace}/github', 'get'>;

/** `url` is where the account's owner chooses which repositories Ordexa can see. */
type GitHubAccount = Answer['data'][number];

interface Connections {
  accounts: GitHubAccount[];
  /** Whether the server is set up for owners to connect accounts here. */
  canConnect: boolean;
}

const NONE = 'none';

/**
 * In the settings, for owners: connect GitHub accounts to the workspace, and
 * choose which repository belongs to which project. Connecting leaves for
 * GitHub, which sends the browser back through the API with `?github=`.
 * Hidden when nothing is connected and the server can't connect accounts.
 */
export function GitHubRepositories() {
  const t = useT();
  const { activeWorkspace, projects } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [connections, setConnections] = useState<Connections | 'failed'>({ accounts: [], canConnect: false });
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [result, setResult] = useState(currentGitHubResult);
  const [disconnecting, setDisconnecting] = useState<GitHubAccount | null>(null);
  const workspacePath = `/api/workspaces/${activeWorkspace?.id}`;

  const load = useCallback(
    () =>
      api<Answer>('GET', `${workspacePath}/github`).then(
        // An API from before connecting in the settings sends no `meta`.
        ({ data, meta }) => setConnections({ accounts: data, canConnect: meta?.can_connect ?? false }),
        // A 404 comes from an API that doesn't offer this yet.
        (error) => setConnections(isGone(error) ? { accounts: [], canConnect: false } : 'failed')
      ),
    [workspacePath]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    // Shown once, and not again after reloading.
    if (currentGitHubResult()) window.history.replaceState(null, '', window.location.pathname);
    // The browser's back button can bring the page back exactly as it was left.
    const handlePageShow = () => setLeaving(false);
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const connect = async () => {
    setLeaving(true);
    setResult(null);
    try {
      const { data } = await api<ApiAnswer<'/github/workspaces/{workspace}', 'post'>>(
        'POST',
        `/api/github/workspaces/${activeWorkspace?.id}`
      );
      window.location.assign(data.url);
    } catch (error) {
      showToast(errorMessage(error));
      setLeaving(false);
    }
  };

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

  if (connections === 'failed') {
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

  const { accounts, canConnect } = connections;
  if (accounts.length === 0 && !canConnect && !result) return null;

  const repositories = accounts.flatMap((account) => account.repositories);
  const connectButton = canConnect && (
    <Button variant="outline" size="sm" className="self-start" disabled={leaving} aria-busy={leaving} onClick={connect}>
      {accounts.length === 0 ? t('Connect GitHub') : t('Connect another GitHub account')}
    </Button>
  );

  return (
    <Section>
      {result && !result.choosing && (
        <FormMessage tone={result.succeeded ? 'success' : 'error'}>{t(result.message)}</FormMessage>
      )}
      {accounts.length === 0 ? (
        <p className="font-body text-body-sm text-muted-foreground">
          {t('Connect a GitHub account or organization, then link each project to one of its repositories.')}
        </p>
      ) : (
        <>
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
          <p className="font-body text-body-sm text-muted-foreground">
            {t(
              "Put a task's key, such as WEB-12, in a branch name, commit or pull request title. The pull request then shows on the task."
            )}
          </p>
          <ul className="flex flex-col gap-1.5 font-body text-body-sm text-muted-foreground">
            {accounts.map((account) => (
              <li key={account.id} className="flex items-center gap-2.5">
                <span className="min-w-0 flex-1">
                  {account.suspended && `${t('{account} is suspended on GitHub.', { account: account.account })} `}
                  <a
                    href={account.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-light-primary dark:text-dark-primary hover:underline"
                  >
                    {t('Choose the repositories of {account} on GitHub', { account: account.account })}
                  </a>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0"
                  aria-label={t('Disconnect {account}', { account: account.account })}
                  onClick={() => setDisconnecting(account)}
                >
                  {t('Disconnect')}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
      {connectButton}
      {result?.choosing && (
        <GitHubAccountDialog
          onClose={() => setResult(null)}
          onConnected={() => {
            setResult(readGitHubResult({ github: 'connected' }));
            void load();
          }}
          onUnavailable={() => setResult(readGitHubResult({ github: 'failed' }))}
        />
      )}
      <ConfirmDialog
        open={disconnecting !== null}
        onClose={() => setDisconnecting(null)}
        title={t('Disconnect {account}?', { account: disconnecting?.account ?? '' })}
        confirmLabel={t('Disconnect')}
        confirmingLabel={t('Disconnecting…')}
        onConfirm={async () => {
          try {
            await api('DELETE', `${workspacePath}/github/${disconnecting?.id}`);
          } catch (error) {
            if (!isGone(error)) throw error;
          }
          await load();
        }}
      >
        {t(
          "Projects linked to its repositories will be unlinked. Ordexa stays installed on GitHub, where the account's owner can remove it."
        )}
      </ConfirmDialog>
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
