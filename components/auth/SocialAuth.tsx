'use client';

import React, { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { FormMessage } from '@/components/auth/AuthCard';
import { ConfirmDialog } from '@/components/FormDialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { api, ApiError, errorMessage, type ApiAnswer } from '@/lib/api';
import { useT } from '@/lib/i18n';
import {
  currentSocialResult,
  isSocialProvider,
  SOCIAL_PROVIDERS,
  type SocialProvider,
  type SocialResult,
} from '@/lib/social-auth';

/** Waits before asking again, in milliseconds. */
const RETRY_DELAYS = [1000, 3000];

/**
 * The services that are set up on the server. Empty while loading, and when
 * loading fails. It tries again, because for someone without a password these
 * buttons are the only way in.
 */
function useProviders(): SocialProvider[] {
  const [providers, setProviders] = useState<SocialProvider[]>([]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = (attempt: number) =>
      api<ApiAnswer<'/auth', 'get'>>('GET', '/api/auth')
        .then(({ data }) => {
          if (!cancelled) setProviders(data.filter(isSocialProvider));
        })
        .catch((error: ApiError) => {
          // A 404 comes from an API that doesn't offer this yet.
          if (cancelled || error.status === 404 || attempt >= RETRY_DELAYS.length) return;
          timer = setTimeout(() => load(attempt + 1), RETRY_DELAYS[attempt]);
        });
    load(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return providers;
}

/**
 * Leaves for a service, which sends the browser back through the API. When
 * already signed in, this connects the service to the account.
 */
function useLeave() {
  const [leavingFor, setLeavingFor] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // The browser's back button can bring the page back exactly as it was left.
    const handlePageShow = () => setLeavingFor(null);
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const leave = async (provider: SocialProvider, details: { invitation?: string; next?: string | null } = {}) => {
    setLeavingFor(provider);
    setError(null);
    try {
      const { data } = await api<ApiAnswer<'/auth/{provider}', 'post'>>('POST', `/api/auth/${provider}`, details);
      window.location.assign(data.url);
    } catch (caught) {
      setError(errorMessage(caught));
      setLeavingFor(null);
    }
  };

  return { leavingFor, error, leave };
}

export function SocialResultMessage({ result }: { result: SocialResult | null }) {
  const t = useT();
  if (!result) return null;
  return (
    <FormMessage tone={result.succeeded ? 'success' : 'error'}>
      {t(result.message, { provider: SOCIAL_PROVIDERS[result.provider] })}
    </FormMessage>
  );
}

/** The buttons under the sign-in and registration forms. */
export function SocialSignIn({ invitation }: { invitation?: string }) {
  const t = useT();
  const providers = useProviders();
  const { leavingFor, error, leave } = useLeave();

  if (providers.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3 pb-1.5 font-body text-body-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t('or')}
        <span className="h-px flex-1 bg-border" />
      </div>
      {providers.map((provider) => (
        <Button
          key={provider}
          variant="outline"
          size="lg"
          disabled={leavingFor !== null}
          aria-busy={leavingFor === provider}
          onClick={() =>
            leave(provider, { invitation, next: new URLSearchParams(window.location.search).get('next') })
          }
        >
          {leavingFor === provider ? (
            <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
          ) : (
            <ProviderIcon provider={provider} />
          )}
          {t('Continue with {provider}', { provider: SOCIAL_PROVIDERS[provider] })}
        </Button>
      ))}
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </div>
  );
}

/** In the settings: connect and disconnect services. Coming back from one opens the settings again. */
export function ConnectedAccounts() {
  const t = useT();
  const { user, reload } = useAuth();
  const providers = useProviders();
  const { leavingFor, error, leave } = useLeave();
  const [result, setResult] = useState(currentSocialResult);
  const [disconnecting, setDisconnecting] = useState<SocialProvider | null>(null);

  useEffect(() => {
    // Shown once, and not again after reloading.
    if (currentSocialResult()) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  if (providers.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 pt-4 border-t border-light-border dark:border-dark-border">
      <h3 className="font-label text-label-md">{t('Sign in with')}</h3>
      {result && (
        <div ref={scrollIntoView}>
          <SocialResultMessage result={result} />
        </div>
      )}
      <ul className="flex flex-col gap-2.5">
        {providers.map((provider) => {
          const name = SOCIAL_PROVIDERS[provider];
          const connected = user?.connections.includes(provider);
          return (
            <li key={provider} className="flex items-center gap-2.5">
              <ProviderIcon provider={provider} />
              <div className="min-w-0 flex-1">
                <span className="font-label text-label-md block">{name}</span>
                <span className="font-body text-body-sm block text-muted-foreground">
                  {connected ? t('Connected') : t('Not connected')}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={leavingFor !== null}
                aria-busy={leavingFor === provider}
                aria-label={
                  connected ? t('Disconnect {provider}', { provider: name }) : t('Connect {provider}', { provider: name })
                }
                onClick={() => {
                  setResult(null);
                  if (connected) setDisconnecting(provider);
                  else void leave(provider);
                }}
              >
                {connected ? t('Disconnect') : t('Connect')}
              </Button>
              <ConfirmDialog
                open={disconnecting === provider}
                onClose={() => setDisconnecting(null)}
                title={t('Disconnect {provider}?', { provider: name })}
                confirmLabel={t('Disconnect')}
                confirmingLabel={t('Disconnecting…')}
                onConfirm={async () => {
                  await api('DELETE', `/api/auth/${provider}`);
                  await reload();
                }}
              >
                {t("You won't be able to sign in with {provider} until you connect it again.", { provider: name })}
              </ConfirmDialog>
            </li>
          );
        })}
      </ul>
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </section>
  );
}

/** The settings dialog scrolls on a phone, and the message is near its bottom. */
function scrollIntoView(node: HTMLElement | null) {
  node?.scrollIntoView({ block: 'center' });
}

function ProviderIcon({ provider }: { provider: SocialProvider }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      {provider === 'github' ? (
        <path
          fill="currentColor"
          d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"
        />
      ) : (
        <>
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </>
      )}
    </svg>
  );
}
