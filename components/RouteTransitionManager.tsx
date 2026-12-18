'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useT, type Message, type Translate } from '@/lib/i18n';
import { ROUTE_START_EVENT } from '@/lib/useTransitionRouter';

type TransitionPhase = 'idle' | 'loading' | 'completing';

interface RouteTransitionContextValue {
  phase: TransitionPhase;
  progress: number;
  targetPath: string;
}

const RouteTransitionContext = createContext<RouteTransitionContextValue>({
  phase: 'idle',
  progress: 0,
  targetPath: '',
});

const ROUTE_LABELS: Record<string, Message> = {
  '/': 'Dashboard',
  '/tasks': 'My tasks',
  '/docs': 'Documentation',
  '/calendar': 'Calendar',
  '/time': 'Time tracking',
  '/reports': 'Reports',
  '/workspaces': 'Workspaces',
  '/login': 'Sign in',
  '/privacy': 'Privacy',
};

function loadingLabel(t: Translate, path: string): string {
  if (path.startsWith('/tasks/')) {
    const key = decodeURIComponent(path.replace('/tasks/', ''));
    return t('Loading {page}', { page: t('Task {key}', { key }) });
  }
  const label = ROUTE_LABELS[path];
  return label ? t('Loading {page}', { page: t(label) }) : t('Loading page');
}

export function RouteTransitionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [targetPath, setTargetPath] = useState('');

  const prevPathnameRef = useRef(pathname);
  const startedAtRef = useRef(0);
  const trickleTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const stopTransition = useCallback(() => {
    clearTimers();
    startedAtRef.current = 0;
    setPhase('idle');
    setProgress(0);
  }, [clearTimers]);

  const beginTransition = useCallback(
    (path: string) => {
      clearTimers();
      startedAtRef.current = performance.now();
      setTargetPath(path);
      setPhase('loading');
      setProgress(32);

      trickleTimerRef.current = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 86) return prev;
          const step = Math.max(2, (86 - prev) * 0.24);
          return Math.min(86, Math.round(prev + step));
        });
      }, 120);

      safetyTimerRef.current = window.setTimeout(stopTransition, 4500);
    },
    [clearTimers, stopTransition]
  );

  // Detect internal link clicks, programmatic router.push events, and browser history back/forward
  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname) return;
        beginTransition(url.pathname);
      } catch {
        // Ignore malformed URLs
      }
    };

    const handleProgrammaticStart = (event: Event) => {
      const customEvent = event as CustomEvent<{ href?: string }>;
      const rawHref = customEvent.detail?.href;
      if (!rawHref) {
        beginTransition('');
        return;
      }
      try {
        const url = new URL(rawHref, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname) return;
        beginTransition(url.pathname);
      } catch {
        beginTransition('');
      }
    };

    const handlePopState = () => {
      // Only the query changed (such as ?project=), so no new pathname will come to end the transition.
      if (window.location.pathname === prevPathnameRef.current) {
        stopTransition();
        return;
      }
      beginTransition(window.location.pathname);
    };

    document.addEventListener('click', handleDocumentClick, true);
    window.addEventListener(ROUTE_START_EVENT, handleProgrammaticStart);
    window.addEventListener('popstate', handlePopState);

    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
      window.removeEventListener(ROUTE_START_EVENT, handleProgrammaticStart);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [beginTransition, stopTransition]);

  // Complete loading transition whenever Next.js commits the new pathname
  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    const startKickoff = window.setTimeout(() => {
      if (startedAtRef.current === 0) {
        startedAtRef.current = performance.now();
        setTargetPath(pathname);
        setPhase('loading');
        setProgress(58);
      }

      const elapsed = performance.now() - startedAtRef.current;
      const minVisibleMs = Math.max(140, 260 - elapsed);

      finishTimerRef.current = window.setTimeout(() => {
        if (trickleTimerRef.current !== null) {
          window.clearInterval(trickleTimerRef.current);
          trickleTimerRef.current = null;
        }
        if (safetyTimerRef.current !== null) {
          window.clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = null;
        }
        setPhase('completing');
        setProgress(100);

        hideTimerRef.current = window.setTimeout(() => {
          setPhase('idle');
          setProgress(0);
          startedAtRef.current = 0;
        }, 200);
      }, minVisibleMs);
    }, 0);

    return () => {
      window.clearTimeout(startKickoff);
    };
  }, [pathname]);

  useEffect(() => clearTimers, [clearTimers]);

  return (
    <RouteTransitionContext.Provider value={{ phase, progress, targetPath }}>
      {children}
    </RouteTransitionContext.Provider>
  );
}

export function useRouteTransition() {
  return useContext(RouteTransitionContext);
}

export function RouteProgressBar() {
  const { phase, progress } = useRouteTransition();

  return (
    <AnimatePresence>
      {phase !== 'idle' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === 'completing' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: phase === 'completing' ? 0.2 : 0.12 }}
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-[100] h-[3px] pointer-events-none bg-transparent"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.max(0.08, progress / 100) }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full origin-left bg-gradient-to-r from-light-primary via-lavender to-sky dark:from-dark-primary dark:via-lavender dark:to-sky shadow-[0_0_12px_rgba(124,58,237,0.6)]"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RoutePageViewport({
  children,
  fullscreen = false,
}: {
  children: React.ReactNode;
  fullscreen?: boolean;
}) {
  const pathname = usePathname();
  const { phase, progress, targetPath } = useRouteTransition();
  const isLoading = phase === 'loading';
  const label = loadingLabel(useT(), targetPath);

  return (
    <div className="relative flex-1 flex flex-col min-w-0">
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            role="status"
            aria-live="polite"
            aria-label={label}
            className={`${
              fullscreen ? 'fixed' : 'absolute'
            } inset-0 z-30 bg-light-background/75 dark:bg-dark-background/75 backdrop-blur-[2px] pointer-events-auto`}
          >
            <div className="sticky top-[36vh] flex justify-center px-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-xl"
              >
                <span className="w-8 h-8 rounded-lg bg-primary-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </span>
                <div className="flex flex-col min-w-[132px]">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                    {label}
                  </span>
                  <div className="mt-1.5 h-1 w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-light-primary to-lavender dark:from-dark-primary dark:to-lavender transition-all duration-150 ease-out"
                      style={{ width: `${Math.max(18, progress)}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 flex flex-col min-w-0"
      >
        {children}
      </motion.div>
    </div>
  );
}
