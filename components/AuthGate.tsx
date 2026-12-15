'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { isGuestOnlyPath, isPublicPath, loginPath, safeNextPath } from '@/lib/auth-routes';
import { useTransitionRouter } from '@/lib/useTransitionRouter';

/**
 * Sends signed-out people to the sign-in page and signed-in people away from
 * it. This only decides what to show: the API checks access on every request.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useTransitionRouter();
  const { status } = useAuth();

  const leavesForLogin = status === 'signed-out' && !isPublicPath(pathname);
  const leavesForApp = status === 'signed-in' && isGuestOnlyPath(pathname);

  useEffect(() => {
    if (leavesForLogin) {
      router.replace(loginPath(`${pathname}${window.location.search}`));
    } else if (leavesForApp) {
      router.replace(safeNextPath(new URLSearchParams(window.location.search).get('next')));
    }
  }, [leavesForLogin, leavesForApp, pathname, router]);

  if (status === 'unavailable') return <ServerUnavailable />;
  if (status === 'loading' || leavesForLogin || leavesForApp) {
    return (
      <div role="status" aria-label="Loading Ordexa" className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary dark:text-dark-primary" />
      </div>
    );
  }
  return isPublicPath(pathname) ? <>{children}</> : <AppShell>{children}</AppShell>;
}

function ServerUnavailable() {
  const { reload } = useAuth();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    await reload();
    setRetrying(false);
  };

  return (
    <AuthCard
      title="Can't reach the server"
      description="Ordexa's server isn't answering. Check your connection, then try again."
    >
      <Button size="lg" onClick={retry} disabled={retrying}>
        {retrying ? 'Trying again…' : 'Try again'}
      </Button>
    </AuthCard>
  );
}
