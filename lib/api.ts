import { getLocale, getT } from '@/lib/i18n';
import type { components, paths } from '@/types/api';

/** A type from the API's description. `bun run api:types` generates them from `api.json` in Ordexa-backend. */
export type ApiSchema<Name extends keyof components['schemas']> = components['schemas'][Name];

/**
 * The JSON an endpoint answers with when it succeeds, for answers without a name
 * in the API's description. The paths leave out `/api`.
 */
export type ApiAnswer<Path extends keyof paths, Method extends 'get' | 'post' | 'put' | 'patch'> = paths[Path][Method] extends {
  responses: { [status in 200 | 201]?: { content: { 'application/json': infer Body } } };
}
  ? Body
  : never;

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');

/** Sent when the API says nobody is signed in, for example because the session ended. */
export const SIGNED_OUT_EVENT = 'ordexa:signed-out';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The first problem with each field, for a 422 answer. */
    readonly fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** What went wrong, for a message outside a form. */
export function errorMessage(error: unknown): string {
  const t = getT();
  if (!(error instanceof ApiError)) return t('Something went wrong. Try again.');
  // Laravel's own text for this names the database model.
  if (error.status === 404) return t('It was deleted, or you no longer have access to it.');
  return Object.values(error.fieldErrors)[0] ?? error.message;
}

/** Someone else has deleted it already, or the person no longer has access. */
export function isGone(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    // Laravel redirects guest-only requests (such as signing in) when you are already signed in.
    return await fetch(`${API_URL}${path}`, { ...init, credentials: 'include', redirect: 'manual' });
  } catch {
    throw new ApiError(0, getT()("Can't reach the server. Check your connection and try again."));
  }
}

function readCsrfToken(): string | null {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function toApiError(response: Response): Promise<ApiError> {
  const t = getT();
  if (response.type === 'opaqueredirect') {
    return new ApiError(409, t("You're already signed in. Reload the page to continue."));
  }
  if (response.status === 429) {
    return new ApiError(429, t('Too many attempts. Wait a minute and try again.'));
  }
  if (response.status >= 500) {
    return new ApiError(response.status, t('Something went wrong on the server. Try again in a moment.'));
  }

  const body = (await response.json().catch(() => null)) as {
    message?: string;
    errors?: Record<string, string[]>;
  } | null;
  const fieldErrors = Object.fromEntries(
    Object.entries(body?.errors ?? {}).map(([field, messages]) => [field, messages[0]])
  );
  return new ApiError(response.status, body?.message || t('Something went wrong. Try again.'), fieldErrors);
}

/** Call the Laravel API as the signed-in person. Throws an ApiError when it fails. */
export async function api<T = void>(method: Method, path: string, body?: unknown): Promise<T> {
  const request = () => {
    // The API writes its messages and emails in this language.
    const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': getLocale() };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const csrfToken = readCsrfToken();
    if (method !== 'GET' && csrfToken) headers['X-XSRF-TOKEN'] = csrfToken;
    return send(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  };

  if (method !== 'GET' && !readCsrfToken()) await send('/sanctum/csrf-cookie', {});
  let response = await request();

  // 419: the CSRF token expired. Get a new one and try once more.
  if (response.status === 419) {
    await send('/sanctum/csrf-cookie', {});
    response = await request();
  }

  if (response.status === 401) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
  if (!response.ok) throw await toApiError(response);

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
