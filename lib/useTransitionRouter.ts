'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { NavigateOptions } from 'next/dist/shared/lib/app-router-context.shared-runtime';

export const ROUTE_START_EVENT = 'ordexa:route-start';

export function emitRouteTransitionStart(href?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ROUTE_START_EVENT, { detail: { href } }));
}

export function useTransitionRouter() {
  const router = useRouter();

  const push = useCallback(
    (href: string, options?: NavigateOptions) => {
      emitRouteTransitionStart(href);
      router.push(href, options);
    },
    [router]
  );

  const replace = useCallback(
    (href: string, options?: NavigateOptions) => {
      emitRouteTransitionStart(href);
      router.replace(href, options);
    },
    [router]
  );

  return useMemo(
    () => ({
      ...router,
      push,
      replace,
    }),
    [router, push, replace]
  );
}
