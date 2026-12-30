import type { Message } from '@/lib/i18n';

/** What the API puts in `?github=` when an owner comes back from connecting GitHub. */
const RESULTS = {
  choose: 'Choose which GitHub account to connect.',
  connected: 'GitHub is connected. Link each project to its repository below.',
  failed: 'Something went wrong with GitHub. Try again.',
  requested: 'An owner of the organization must approve Ordexa on GitHub first. Then connect it here again.',
  'not-allowed': 'Only the owner of a GitHub account or organization can connect it.',
  'connected-to-another-workspace': 'This GitHub account is already connected to another workspace.',
} as const satisfies Record<string, Message>;

export interface GitHubResult {
  message: (typeof RESULTS)[keyof typeof RESULTS];
  succeeded: boolean;
  /** They still have to choose one of their accounts, in `GitHubAccountDialog`. */
  choosing: boolean;
}

/** Reads `?github=` from the address. */
export function readGitHubResult(params: Record<string, unknown>): GitHubResult | null {
  const { github } = params;
  if (typeof github !== 'string' || !Object.hasOwn(RESULTS, github)) return null;
  return { message: RESULTS[github as keyof typeof RESULTS], succeeded: github === 'connected', choosing: github === 'choose' };
}

/** The same, for the page that is open now. */
export function currentGitHubResult(): GitHubResult | null {
  return readGitHubResult(Object.fromEntries(new URLSearchParams(window.location.search)));
}
