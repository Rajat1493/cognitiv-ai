import axios, { type InternalAxiosRequestConfig } from 'axios';

import { PROXY_ROUTES } from '@/lib/api/routes';

const DEFAULT_ORIGIN = 'https://adam-pins-shops-treasury.trycloudflare.com';

/**
 * Host only — e.g. https://adam-pins-shops-treasury.trycloudflare.com
 * Accepts NEXT_PUBLIC_API_BASE_URL or MATERIAL_SERVICE_URL with or without /api/v1/... path.
 */
export function getMaterialServiceOrigin(): string {
  const raw =
    process.env.MATERIAL_SERVICE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    DEFAULT_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch {
    return raw.replace(/\/api\/v1\/.*$/i, '').replace(/\/+$/, '');
  }
}

/** @deprecated Use getMaterialServiceOrigin(); kept for existing imports. */
export const API_BASE_URL = getMaterialServiceOrigin();

export const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID ?? '3fa85f64-5717-4562-b3fc-2c963f66afa6';

export const DEFAULT_SITE_ID =
  process.env.NEXT_PUBLIC_DEFAULT_SITE_ID ?? '00000000-0000-0000-0000-000000000001';

// Browser: localhost proxy forwards to MATERIAL_SERVICE_URL (avoids CORS).
// Set NEXT_PUBLIC_MATERIAL_USE_PROXY=false to call the cloud URL directly from the browser.
const useBrowserProxy = process.env.NEXT_PUBLIC_MATERIAL_USE_PROXY !== 'false';

function resolveApiBaseURL(): string {
  if (typeof window === 'undefined') {
    return getMaterialServiceOrigin();
  }
  return useBrowserProxy ? PROXY_ROUTES.materialMaster : getMaterialServiceOrigin();
}

export const apiClient = axios.create({
  baseURL: resolveApiBaseURL(),
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

// Normalise API response shapes so the rest of the app can use stable field names.
//   isActive    — Spring Boot Jackson may emit `active` instead of `isActive`.
//   lifecycleStatus → status  — Real API field name for version status.
//   pageSize → size  — Real API uses `pageSize`; existing UI uses `size`.
function normalizeResponse(node: unknown): void {
  if (Array.isArray(node)) {
    node.forEach(normalizeResponse);
    return;
  }
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if ('active' in obj && obj.isActive === undefined) {
      obj.isActive = obj.active;
    }
    if ('lifecycleStatus' in obj && obj.status === undefined) {
      obj.status = obj.lifecycleStatus;
    }
    if ('pageSize' in obj && obj.size === undefined) {
      obj.size = obj.pageSize;
    }
    for (const key of Object.keys(obj)) {
      const v = obj[key];
      if (v && typeof v === 'object') normalizeResponse(v);
    }
  }
}

// ETag / If-Match plumbing.
// Every mutating endpoint requires a quoted-integer If-Match header (e.g. "0")
// matching the ETag the backend returned on the entity's last GET. We cache
// the ETag per resource path on every GET response, then inject it on the
// matching POST/PATCH automatically. Callers do not need to thread the value.
const etagCache = new Map<string, string>();

const ACTION_SUFFIXES = [
  '/mfg/versions/draft',
  '/identity',
  '/archive',
  '/unarchive',
  '/submit',
  '/approve',
  '/request-changes',
  '/discard',
  '/draft',
];

/**
 * Map a mutating request URL to the resource URL whose ETag should be sent.
 *
 *   POST   /api/v1/materials/{id}/archive                 → /api/v1/materials/{id}
 *   PATCH  /api/v1/materials/{id}/identity                → /api/v1/materials/{id}
 *   POST   /api/v1/materials/{id}/mfg/versions/draft      → /api/v1/materials/{id}
 *   POST   /api/v1/materials/{id}/mfg/versions/{v}/submit → /api/v1/materials/{id}/mfg/versions/{v}
 *   PATCH  /api/v1/materials/{id}/mfg/versions/{v}/draft  → /api/v1/materials/{id}/mfg/versions/{v}
 */
function resourcePathForMutation(url: string | undefined): string | null {
  if (!url) return null;
  const path = url.split('?')[0];
  for (const suffix of ACTION_SUFFIXES) {
    if (path.endsWith(suffix)) return path.slice(0, -suffix.length);
  }
  return null;
}

// The Next.js dev proxy occasionally rewrites strong ETag `"0"` to weak `W/"0"`.
// The backend (per the live error response) rejects weak ETags and only
// accepts a quoted integer. Strip the `W/` prefix on its way out.
function toStrongEtag(etag: string | undefined): string | undefined {
  if (!etag) return etag;
  return etag.startsWith('W/') ? etag.slice(2) : etag;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? 'get').toLowerCase();
  if (method === 'post' || method === 'patch' || method === 'put' || method === 'delete') {
    const resource = resourcePathForMutation(config.url);
    if (resource && etagCache.has(resource) && !config.headers['If-Match']) {
      const strong = toStrongEtag(etagCache.get(resource));
      if (strong) config.headers.set('If-Match', strong);
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    normalizeResponse(response.data);
    const method = (response.config.method ?? 'get').toLowerCase();
    const url = (response.config.url ?? '').split('?')[0];
    if (url) {
      const etag = response.headers?.etag ?? response.headers?.ETag;
      if (etag && method === 'get') {
        // Store on the GET path (single-resource fetches; list URLs cache
        // harmlessly because no mutation maps back to them).
        etagCache.set(url, etag);
      } else if (etag && (method === 'post' || method === 'patch' || method === 'put')) {
        // The mutation response itself carries the new ETag. Update the
        // cache so the next mutation on the same resource uses it.
        const resource = resourcePathForMutation(url);
        if (resource) etagCache.set(resource, etag);
      }
    }
    return response;
  },
  (error) => {
    // Stale-ETag: 412 (preferred) or 409 (some servers). Clear the cache
    // entry so a follow-up GET refreshes it.
    const status = error?.response?.status;
    if (status === 412 || status === 409) {
      const url = (error.config?.url ?? '').split('?')[0];
      const resource = resourcePathForMutation(url) ?? url;
      if (resource) etagCache.delete(resource);
    }
    return Promise.reject(error);
  },
);
