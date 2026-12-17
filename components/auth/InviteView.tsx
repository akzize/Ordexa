'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { ApiForm } from '@/components/ApiForm';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { api, ApiError } from '@/lib/api';
import { loginPath } from '@/lib/auth-routes';
import { useT } from '@/lib/i18n';
import { useTransitionRouter } from '@/lib/useTransitionRouter';

interface Invitation {
  workspace_name: string;
  invited_by: string | null;
  role: 'owner' | 'member';
  expires_at: string;
}

export function InviteView({ token }: { token: string }) {
  const t = useT();
  const router = useTransitionRouter();
  const { status, user, logout } = useAuth();
  const { showToast } = useOrdexa();
  const { reload } = useWorkspaces();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const apiPath = `/api/invitations/${encodeURIComponent(token)}`;

  useEffect(() => {
    let cancelled = false;
    api<{ data: Invitation }>('GET', apiPath)
      .then(({ data }) => {
        if (!cancelled) setInvitation(data);
      })
      .catch((caught: ApiError) => {
        if (!cancelled) setError(caught);
      });
    return () => {
      cancelled = true;
    };
  }, [apiPath]);

  if (error) {
    return (
      <AuthCard
        title={error.status === 404 ? t("This invitation doesn't work") : t("Can't open this invitation")}
        description={error.message}
        footer={
          <p>
            <Link href="/" className={AUTH_LINK_CLASS}>
              {t('Go to Ordexa')}
            </Link>
          </p>
        }
      />
    );
  }

  if (!invitation) {
    return (
      <div role="status" aria-label={t('Loading invitation')} className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary dark:text-dark-primary" />
      </div>
    );
  }

  const title = t('Join {workspace}', { workspace: invitation.workspace_name });
  const role = invitation.role === 'owner' ? t('an owner') : t('a member');
  const description = invitation.invited_by
    ? t('{name} invited you to join as {role}.', { name: invitation.invited_by, role })
    : t("You're invited to join as {role}.", { role });

  if (status === 'signed-in') {
    return (
      <AuthCard
        title={title}
        description={description}
        footer={
          <p>
            {t('Signed in as {email}.', { email: user?.email ?? '' })}{' '}
            <button
              type="button"
              onClick={() => logout().catch((caught: ApiError) => setError(caught))}
              className={AUTH_LINK_CLASS}
            >
              {t('Use another account')}
            </button>
          </p>
        }
      >
        <ApiForm
          fields={[]}
          submitLabel={t('Join workspace')}
          submittingLabel={t('Joining…')}
          onSubmit={async () => {
            const { data } = await api<{ data: { workspace_id: number } }>('POST', `${apiPath}/accept`);
            await reload(String(data.workspace_id));
            showToast(t('You joined {workspace}', { workspace: invitation.workspace_name }));
            router.replace('/');
          }}
        >
          {() => null}
        </ApiForm>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={title} description={description}>
      <div className="flex flex-col gap-2.5">
        <Link
          href={`/register?invitation=${encodeURIComponent(token)}`}
          className={buttonVariants({ size: 'lg' })}
        >
          {t('Create an account')}
        </Link>
        <Link
          href={loginPath(`/invite/${encodeURIComponent(token)}`)}
          className={buttonVariants({ size: 'lg', variant: 'outline' })}
        >
          {t('I already have an account')}
        </Link>
      </div>
    </AuthCard>
  );
}
