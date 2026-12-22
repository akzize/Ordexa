import type { ApiSchema } from '@/lib/api';
import type { Message } from '@/lib/i18n';

/** The other services people can sign in with. */
export const SOCIAL_PROVIDERS = { github: 'GitHub', google: 'Google' } as const satisfies Record<
  ApiSchema<'SocialProvider'>,
  string
>;

export type SocialProvider = keyof typeof SOCIAL_PROVIDERS;

/** What the API puts in `?result=` when someone comes back from a service. */
const RESULTS = {
  connected: '{provider} is connected. You can sign in with it from now on.',
  failed: 'Something went wrong with {provider}. Try again.',
  'not-connected':
    "This {provider} account isn't connected to an Ordexa account. If you have one, sign in with your password, then connect {provider} in the settings.",
  'invalid-invitation': 'This invitation is no longer valid. Ask for a new one.',
  'no-verified-email':
    'Your {provider} account has no verified email address. Add one there, or choose a password here.',
  'email-taken':
    'There is already an Ordexa account with this email address. Sign in with your password, then connect {provider} in the settings.',
  'connected-to-someone-else': 'This {provider} account is already connected to another Ordexa account.',
} as const satisfies Record<string, Message>;

export interface SocialResult {
  provider: SocialProvider;
  message: (typeof RESULTS)[keyof typeof RESULTS];
  succeeded: boolean;
}

export function isSocialProvider(name: unknown): name is SocialProvider {
  return typeof name === 'string' && Object.hasOwn(SOCIAL_PROVIDERS, name);
}

/** Reads `?provider=` and `?result=` from the address. */
export function readSocialResult(params: Record<string, unknown>): SocialResult | null {
  const { provider, result } = params;
  if (!isSocialProvider(provider) || typeof result !== 'string' || !Object.hasOwn(RESULTS, result)) return null;
  return { provider, message: RESULTS[result as keyof typeof RESULTS], succeeded: result === 'connected' };
}

/** The same, for the page that is open now. */
export function currentSocialResult(): SocialResult | null {
  return readSocialResult(Object.fromEntries(new URLSearchParams(window.location.search)));
}
