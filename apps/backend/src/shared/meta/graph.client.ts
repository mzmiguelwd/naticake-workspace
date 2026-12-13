/** Meta Graph API: shared by the WhatsApp Cloud API client and the catalog sync. */
export const META_GRAPH_BASE_URL = 'https://graph.facebook.com';

/** What Meta says when a call fails (`{ error: { ... } }`), already read from the body. */
export interface GraphFailure {
  /** Meta's HTTP status. */
  status: number;
  code: number | undefined;
  message: string | undefined;
  /** A message Meta meant for people (e.g. what permission is missing). */
  userMessage: string | undefined;
  details: string | undefined;
}

interface GraphErrorBody {
  error?: {
    message?: string;
    code?: number;
    error_user_msg?: string;
    error_data?: { details?: string };
  };
}

export interface GraphRequesterConfig {
  accessToken: string;
  graphApiVersion: string;
  timeoutMs: number;
  /** Injectable for tests. Defaults to the global fetch. */
  fetchFn?: typeof fetch;
  /** Builds the caller's own error, so each client keeps its error type. */
  toError(failure: GraphFailure): Error;
}

export interface GraphRequester {
  /** `${base}/${version}` with the given path appended (no leading slash needed). */
  url(path: string): string;
  /** Authenticated call with a timeout. Throws `toError(...)` on a non-2xx answer. */
  call(url: string, init?: RequestInit): Promise<Response>;
}

export function createGraphRequester({
  accessToken,
  graphApiVersion,
  timeoutMs,
  fetchFn = fetch,
  toError,
}: GraphRequesterConfig): GraphRequester {
  const base = `${META_GRAPH_BASE_URL}/${graphApiVersion}`;

  return {
    url: (path) => `${base}/${path}`,

    async call(url, init = {}) {
      const response = await fetchFn(url, {
        ...init,
        headers: { Authorization: `Bearer ${accessToken}`, ...init.headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.ok) return response;

      const body = (await response.json().catch(() => null)) as GraphErrorBody | null;
      throw toError({
        status: response.status,
        code: body?.error?.code,
        message: body?.error?.message,
        userMessage: body?.error?.error_user_msg,
        details: body?.error?.error_data?.details,
      });
    },
  };
}
