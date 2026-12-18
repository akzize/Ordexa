/** Pages that make no sense once you are signed in. */
const GUEST_ONLY_PATHS = ['/login', '/register', '/forgot-password'];

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.includes(pathname);
}

/** Pages that are the same for everyone, signed in or not. */
export function isOpenPath(pathname: string): boolean {
  return pathname === '/privacy';
}

/** Pages that open without being signed in. They render outside the app shell. */
export function isPublicPath(pathname: string): boolean {
  return (
    isGuestOnlyPath(pathname) ||
    isOpenPath(pathname) ||
    pathname === '/reset-password' ||
    pathname.startsWith('/invite/')
  );
}

/**
 * Where to go after signing in. `next` comes from the address bar, so anything
 * that would leave this site is replaced by the dashboard.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next?.startsWith('/')) return '/';
  try {
    const base = 'http://ordexa.invalid';
    const url = new URL(next, base);
    if (url.origin !== base || url.pathname.startsWith('//') || isGuestOnlyPath(url.pathname)) return '/';
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}

export function loginPath(next: string): string {
  return next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
