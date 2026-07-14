import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

// =============================================================================
// Environment schema for platform-ui
//
// Naming convention — every entry here follows one of two patterns:
//
//   <NAME>_SERVICE_URL   → server-only base URL of an internal backend service.
//                          Browsers never see these; they are read by the
//                          /api/<name>/[...path] proxy route handlers and
//                          forwarded to the real K8s-internal address. This
//                          is why nothing here carries a NEXT_PUBLIC_ prefix.
//
//   NEXT_PUBLIC_<NAME>   → value that is intentionally embedded in the client
//                          JavaScript bundle. Reserved for the app's own
//                          origin, display-only labels, and feature flags.
//                          NEVER use NEXT_PUBLIC_ for a backend URL.
//
// AUTH0_* variables are read directly by @auth0/nextjs-auth0 and are only
// listed here when application code (outside the SDK) also needs them.
// =============================================================================

export const env = createEnv({
  server: {
    // ── Runtime ───────────────────────────────────────────────────────────
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    // ── Auth0 (consumed by application code in addition to the SDK) ──────
    AUTH0_DOMAIN: z.string(),
    AUTH0_CLIENT_ID: z.string(),
    AUTH0_AUDIENCE: z.string().optional(),
    AUTH0_SCOPE: z.string().optional(),

    // ── Internal backend services (proxied via /api/<name>/[...path]) ────
    // Each of these is a server-only base URL. Client code never sees them.
    IDENTITY_SERVICE_URL: z.string().url().optional(),
    BLUEPRINT_SERVICE_URL: z.string().url().optional(),
    ONTOLOGY_SERVICE_URL: z.string().url().optional(),
    UI_SERVICE_URL: z.string().url().optional(),
    CANVAS_SERVICE_URL: z.string().url().optional(),
    SMART_AUTHORING_SERVICE_URL: z.string().url().optional(),
    EQUIPMENT_SERVICE_URL: z.string().url().optional(),
  },
  client: {
    // ── Public app identity ──────────────────────────────────────────────
    NEXT_PUBLIC_APP_URL: z.string().url(),

    // ── Display-only labels rendered in the UI shell ─────────────────────
    NEXT_PUBLIC_ENVIRONMENT: z
      .enum(['production', 'sandbox', 'qa', 'development'])
      .default('development'),
    NEXT_PUBLIC_PLATFORM_VERSION: z.string().default('2.1'),

    // ── Feature flags (stringly-typed; compare with === 'true') ──────────
    NEXT_PUBLIC_CANVAS_ENABLED: z.string().optional(),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,

    AUTH0_DOMAIN: process.env.AUTH0_DOMAIN,
    AUTH0_CLIENT_ID: process.env.AUTH0_CLIENT_ID,
    AUTH0_AUDIENCE: process.env.AUTH0_AUDIENCE,
    AUTH0_SCOPE: process.env.AUTH0_SCOPE,

    IDENTITY_SERVICE_URL: process.env.IDENTITY_SERVICE_URL,
    BLUEPRINT_SERVICE_URL: process.env.BLUEPRINT_SERVICE_URL,
    ONTOLOGY_SERVICE_URL: process.env.ONTOLOGY_SERVICE_URL,
    UI_SERVICE_URL: process.env.UI_SERVICE_URL,
    CANVAS_SERVICE_URL: process.env.CANVAS_SERVICE_URL,
    SMART_AUTHORING_SERVICE_URL: process.env.SMART_AUTHORING_SERVICE_URL,
    EQUIPMENT_SERVICE_URL: process.env.EQUIPMENT_SERVICE_URL,

    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_ENVIRONMENT: process.env.NEXT_PUBLIC_ENVIRONMENT,
    NEXT_PUBLIC_PLATFORM_VERSION: process.env.NEXT_PUBLIC_PLATFORM_VERSION,
    NEXT_PUBLIC_CANVAS_ENABLED: process.env.NEXT_PUBLIC_CANVAS_ENABLED,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
