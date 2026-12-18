'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { isGuestOnlyPath, isOpenPath, isPublicPath, loginPath, safeNextPath } from '@/lib/auth-routes';
import { useLocale, useT } from '@/lib/i18n';
import { useTransitionRouter } from '@/lib/useTransitionRouter';

/**
 * Sends signed-out people to the sign-in page, signed-in people away from it,
 * and people without a workspace to the page where they create one. This only
 * decides what to show: the API checks access on every request.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const t = useT();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useTransitionRouter();
  const { status, reload } = useAuth();
  const workspaces = useWorkspaces();

  const leavesForLogin = status === 'signed-out' && !isPublicPath(pathname);
  const leavesForApp = status === 'signed-in' && isGuestOnlyPath(pathname);
  const needsWorkspaces = status === 'signed-in' && !isPublicPath(pathname);
  const leavesForWorkspaces =
    needsWorkspaces && workspaces.status === 'ready' && !workspaces.activeWorkspace && pathname !== '/workspaces';

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (leavesForLogin) {
      router.replace(loginPath(`${pathname}${window.location.search}`));
    } else if (leavesForApp) {
      router.replace(safeNextPath(new URLSearchParams(window.location.search).get('next')));
    } else if (leavesForWorkspaces) {
      router.replace('/workspaces');
    }
  }, [leavesForLogin, leavesForApp, leavesForWorkspaces, pathname, router]);

  // Shown at once, and in the server's HTML, so it can be read without the API.
  if (isOpenPath(pathname)) return <>{children}</>;
  if (status === 'unavailable') return <ServerUnavailable onRetry={reload} />;
  if (needsWorkspaces && workspaces.status === 'unavailable') {
    return <ServerUnavailable onRetry={() => workspaces.reload()} />;
  }
  if (
    status === 'loading' ||
    leavesForLogin ||
    leavesForApp ||
    leavesForWorkspaces ||
    (needsWorkspaces && workspaces.status === 'loading')
  ) {
    return (
      <div role="status" aria-label={t('Loading Ordexa')} className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary dark:text-dark-primary" />
      </div>
    );
  }
  return isPublicPath(pathname) ? <>{children}</> : <AppShell>{children}</AppShell>;
}

function ServerUnavailable({ onRetry }: { onRetry: () => Promise<void> }) {
  const t = useT();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    await onRetry();
    setRetrying(false);
  };

  return (
    <AuthCard
      title={t("Can't reach the server")}
      description={t("Ordexa's server isn't answering. Check your connection, then try again.")}
    >
      <Button size="lg" onClick={retry} disabled={retrying}>
        {retrying ? t('Trying again…') : t('Try again')}
      </Button>
    </AuthCard>
  );
}
