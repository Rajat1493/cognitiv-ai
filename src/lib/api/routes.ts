/**
 * Same-origin proxy prefixes for the internal backend services.
 *
 * Client code never dials backend services directly — it always calls one of
 * these paths on the current origin, and the matching catch-all route handler
 * under `src/app/api/<name>/[...path]/route.ts` forwards the request
 * server-side using the corresponding `<NAME>_SERVICE_URL` env var.
 *
 * Keep the keys here and the folder names under `src/app/api/` in sync — if
 * you rename a proxy route, update both places.
 */
export const PROXY_ROUTES = {
  blueprint: '/api/blueprint',
  ontology: '/api/ontology',
  canvas: '/api/canvas',
  uiService: '/api/ui-service',
  smartAuthoring: '/api/smart-authoring',
  equipmentMaster: '/api/equipment-master',
  materialMaster: '/api/material-master',
} as const;

export type ProxyRouteKey = keyof typeof PROXY_ROUTES;
