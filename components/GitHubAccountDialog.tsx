'use client';

import React, { useEffect, useState } from 'react';
import { FormMessage } from '@/components/auth/AuthCard';
import { FormDialog } from '@/components/FormDialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { DialogDescription } from '@/components/ui/dialog';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { api, errorMessage, type ApiAnswer } from '@/lib/api';
import { useT } from '@/lib/i18n';

type Answer = ApiAnswer<'/github/workspaces/{workspace}/accounts', 'get'>;

interface GitHubAccountDialogProps {
  onClose: () => void;
  onConnected: () => void;
  /** The API only knows the accounts for a while after the person comes back from GitHub. */
  onUnavailable: () => void;
}

/** Shown to someone who comes back from GitHub: which of their accounts belongs to this workspace? */
export function GitHubAccountDialog({ onClose, onConnected, onUnavailable }: GitHubAccountDialogProps) {
  const t = useT();
  const { activeWorkspace } = useWorkspaces();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [connecting, setConnecting] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const path = `/api/github/workspaces/${activeWorkspace?.id}/accounts`;

  // Only when the dialog opens, or for another workspace: the callbacks are new on every render.
  useEffect(() => {
    let ignore = false;
    api<Answer>('GET', path).then(
      (loaded) => !ignore && setAnswer(loaded),
      () => !ignore && onUnavailable()
    );
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  const connect = async (id: number) => {
    setConnecting(id);
    setProblem(null);
    try {
      await api('PUT', `${path}/${id}`);
      onConnected();
    } catch (error) {
      setProblem(errorMessage(error));
      setConnecting(null);
    }
  };

  const describe = ({ connected, workspace }: Answer['data'][number]) => {
    if (connected === 'free') return t('Not connected');
    if (connected === 'here') return t('Connected to this workspace');
    return workspace ? t('Connected to {workspace}', { workspace }) : t('Connected to another workspace');
  };

  return (
    <FormDialog open onClose={onClose} title={t('Which GitHub account?')}>
      <DialogDescription className="break-words">
        {t('Choose the account whose repositories you want to use in {workspace}.', {
          workspace: activeWorkspace?.name ?? '',
        })}
      </DialogDescription>
      {problem && <FormMessage tone="error">{problem}</FormMessage>}
      {answer === null ? (
        <p role="status" className="font-body text-body-sm text-muted-foreground">
          {t('Loading…')}
        </p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
            {answer.data.map((account) => {
              const moves = account.connected === 'elsewhere';
              return (
                <li key={account.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-label text-label-md">{account.account}</span>
                    <span className="break-words font-body text-body-sm text-muted-foreground">{describe(account)}</span>
                  </span>
                  {account.can_connect && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      disabled={connecting !== null}
                      aria-busy={connecting === account.id}
                      aria-label={t(moves ? 'Move {account} here' : 'Connect {account}', { account: account.account })}
                      onClick={() => void connect(account.id)}
                    >
                      {moves ? t('Move here') : t('Connect')}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          {answer.data.some((account) => account.connected === 'elsewhere' && account.can_connect) && (
            <p className="font-body text-body-sm text-muted-foreground">
              {t('Moving an account unlinks its repositories from the projects of its old workspace.')}
            </p>
          )}
          <a
            href={answer.meta.install_url}
            className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'self-start' })}
          >
            {t('Add an account that is not listed')}
          </a>
        </>
      )}
    </FormDialog>
  );
}
