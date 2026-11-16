import { LOGIN_ROUTE, ROOT_ROUTE } from './auth.constants';

type LocationState = { from?: { pathname?: unknown; search?: unknown } } | null;

/**
 * Where to go after login: the page the user was on (EC-06), only if it is an internal path.
 * Rejects protocol-relative ("//host") and backslash paths to prevent open redirects.
 */
export function resolveDestination(state: unknown, fallback: string): string {
  const from = (state as LocationState)?.from;
  const pathname = typeof from?.pathname === 'string' ? from.pathname : '';
  const isInternal =
    pathname.startsWith('/') && !pathname.startsWith('//') && !pathname.includes('\\');

  if (!isInternal || pathname === ROOT_ROUTE || pathname === LOGIN_ROUTE) return fallback;

  return `${pathname}${typeof from?.search === 'string' ? from.search : ''}`;
}
