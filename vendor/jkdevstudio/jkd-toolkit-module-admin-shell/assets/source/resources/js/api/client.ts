/**
 * API client for WP REST API communication.
 * Injects X-WP-Nonce header and handles nonce refresh on 401/403.
 */
import { __ } from '@wordpress/i18n';
import type { ApiResponse } from '../types/api';

function getBootstrap() {
  return window.__JKD_TOOLKIT__;
}

/**
 * A failed request with what went wrong attached, so a caller can tell a server
 * that stopped (502/503/504, a page of PHP output instead of JSON) from an
 * answer it should show as sent.
 *
 * `status` is 0 when no response arrived at all.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly kind: 'http' | 'invalid_json' | 'network' | 'timeout'
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Extra per-call options on top of fetch's own. */
export interface ApiRequestInit extends RequestInit {
  // Abort the request after this many milliseconds. Off by default: most routes
  // answer in well under a second, and a long one (a demo import step) passes
  // its own, generous limit.
  timeout?: number;
}

let nonceRefreshPromise: Promise<string> | null = null;

async function refreshNonce(): Promise<string> {
  if (nonceRefreshPromise) {
    return nonceRefreshPromise;
  }

  nonceRefreshPromise = fetch('/wp-admin/admin-ajax.php?action=rest-nonce', {
    credentials: 'same-origin',
  })
    .then((res) => res.text())
    .then((nonce) => {
      // Update the global nonce for subsequent requests
      if (window.__JKD_TOOLKIT__) {
        window.__JKD_TOOLKIT__.nonce = nonce;
      }
      return nonce;
    })
    .finally(() => {
      nonceRefreshPromise = null;
    });

  return nonceRefreshPromise;
}

/**
 * The same request as {@link apiFetch} - nonce, refresh-on-401, offline
 * detection - but handing back the raw Response.
 *
 * For routes that stream something instead of answering JSON: a file download
 * that must not be materialised as a string on either side.
 */
export async function apiFetchRaw(
  path: string,
  options: ApiRequestInit = {}
): Promise<Response> {
  return request(path, options);
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestInit = {}
): Promise<T> {
  const response = await request(path, options);

  if (!response.ok) {
    // Surface the server's message (JkdToolkit `{ success, message }` envelope or a
    // native WP REST `{ code, message }` error) instead of a generic status
    // string - e.g. the throttled /caches/invalidate 429 carries a "please wait"
    // hint. Fall back to the status when the body is empty or not JSON.
    const body = (await response.json().catch(() => null)) as { message?: unknown; code?: unknown } | null;
    // A missing route means the plugin that registers it was switched off (an
    // update that deactivated it, say) - WordPress's own sentence names neither.
    const message =
      body?.code === 'rest_no_route'
        ? __('This feature is off right now. Make sure the theme\'s Pro plugin is active, then reload the page.', 'jkd-toolkit')
        : body && typeof body.message === 'string' && body.message
          ? body.message
          : `API request failed with status ${response.status}`;
    throw new ApiError(message, response.status, body ? 'http' : 'invalid_json');
  }

  // A 200 can still carry a page of PHP warnings in front of the JSON (or
  // instead of it). Unguarded, that surfaced as "Unexpected token '<'".
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(
      __('The site sent back a reply that could not be read. A plugin or server error usually causes this. Reload the page and try again.', 'jkd-toolkit'),
      response.status,
      'invalid_json'
    );
  }
}

/**
 * Whether a 403 is WordPress refusing the session (stale nonce, logged out)
 * rather than a route saying no on purpose. Only the former is worth a fresh
 * nonce and a resend; resending a deliberate refusal (an install Hub declined,
 * a licence limit) ran the whole action a second time.
 */
const AUTH_CODES = ['rest_cookie_invalid_nonce', 'rest_forbidden', 'rest_not_logged_in'];
async function isAuthRefusal(response: Response): Promise<boolean> {
  try {
    const body = await response.clone().json();
    return AUTH_CODES.includes(String(body?.code ?? ''));
  } catch {
    return true;
  }
}

/**
 * Join a REST path onto the site's REST base. On plain permalinks the base is
 * `index.php?rest_route=/ns/`, so a path's own query must join with `&` - a
 * second `?` lands inside rest_route and the route 404s.
 */
export function joinRestUrl(base: string, path: string): string {
  const url = base.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
  const first = url.indexOf('?');
  if (first === -1) return url;
  return url.slice(0, first + 1) + url.slice(first + 1).replace(/\?/g, '&');
}

async function request(
  path: string,
  options: ApiRequestInit = {}
): Promise<Response> {
  const bootstrap = getBootstrap();
  if (!bootstrap?.rest_url) {
    throw new Error('Toolkit bootstrap data is not available.');
  }
  const url = joinRestUrl(bootstrap.rest_url, path);
  const { timeout, ...init } = options;

  const makeRequest = async (nonce: string) => {
    const controller = timeout ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeout) : undefined;
    try {
      return await fetch(url, {
        ...init,
        signal: controller?.signal ?? init.signal,
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-WP-Nonce': nonce,
          ...(init.headers ?? {}),
        },
      });
    } catch (err) {
      if (controller?.signal.aborted) {
        throw new ApiError(__('The site took too long to answer.', 'jkd-toolkit'), 0, 'timeout');
      }
      // Every route here is on this site, so a failed fetch says nothing about
      // the Hub - the old Hub-offline banner it raised blamed the wrong server.
      throw new ApiError(err instanceof Error ? err.message : String(err), 0, 'network');
    } finally {
      clearTimeout(timer);
    }
  };

  let response = await makeRequest(bootstrap.nonce);

  if (response.status === 401 || (response.status === 403 && (await isAuthRefusal(response)))) {
    const freshNonce = await refreshNonce();
    response = await makeRequest(freshNonce);
  }

  return response;
}

/**
 * Fetch a JkdToolkit REST endpoint and unwrap the standard `{ success, data }`
 * envelope: returns `data` on success, throws on `success: false`. Collapses
 * the success-check + `.data` boilerplate that every query/mutation hook
 * otherwise repeats.
 */
export async function apiFetchData<T>(
  path: string,
  options: ApiRequestInit = {},
  errorMessage = 'Request failed.'
): Promise<T> {
  const res = await apiFetch<ApiResponse<T>>(path, options);
  if (!res.success) {
    throw new Error(res.message ?? errorMessage);
  }
  return res.data;
}
