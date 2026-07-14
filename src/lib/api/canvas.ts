import { createApiInstance } from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import type {
  BreadcrumbsResponse,
  DropRuleMap,
  FieldEnrichmentResponse,
  StepChildrenResponse,
  ValidateDropRequest,
  ValidateDropResponse,
} from '@/types/blueprint/canvas';

// Dedicated Axios instance for the Canvas micro-service — calls go through
// the same-origin proxy and are forwarded server-side to CANVAS_SERVICE_URL.
const canvasClient = createApiInstance(PROXY_ROUTES.canvas);

// ---------------------------------------------------------------------------
// Drop rule endpoints
// ---------------------------------------------------------------------------

/**
 * GET /api/v1/canvas/drop-rules
 *
 * Fetches the server-authoritative drop rule map. Cache client-side for the
 * entire session. On failure, dispatch setDropRulesUnavailable() and disable DnD.
 */
export async function fetchDropRules(): Promise<DropRuleMap> {
  const response = await canvasClient.get<DropRuleMap>('/api/v1/canvas/drop-rules');
  return response.data;
}

/**
 * POST /api/v1/canvas/validate-drop
 *
 * Stage 2 server-side depth check. Only called after the client-side type
 * check passes. Returns allowed=false with action_required='REFRESH_RULE_MAP'
 * when the client's rule map is stale.
 */
export async function validateDropServer(req: ValidateDropRequest): Promise<ValidateDropResponse> {
  const response = await canvasClient.post<ValidateDropResponse>(
    '/api/v1/canvas/validate-drop',
    req,
  );
  return response.data;
}

// ---------------------------------------------------------------------------
// Lazy-load endpoints
// ---------------------------------------------------------------------------

/**
 * GET /api/v1/canvas/steps/{stepId}/children
 *
 * Returns the full structural subtree under a step: sections → fields/tables/
 * columns/fragments. Triggered when the user expands a Step node for the first
 * time. Includes sequencing (prev/next step) and decision routes.
 */
export async function fetchStepChildren(
  stepId: string,
  tenantId: string,
): Promise<StepChildrenResponse> {
  const response = await canvasClient.get<StepChildrenResponse>(
    `/api/v1/canvas/steps/${stepId}/children`,
    { headers: { 'X-Tenant-Id': tenantId } },
  );
  return response.data;
}

/**
 * GET /api/v1/canvas/breadcrumbs/{nodeId}
 *
 * Returns the ancestor chain from the blueprint root to the given node.
 * Called when the author focuses a node on the canvas. Surfaces
 * fragment_warning when a FRAGMENT_REF is in the ancestor chain.
 */
export async function fetchBreadcrumbs(
  nodeId: string,
  tenantId: string,
): Promise<BreadcrumbsResponse> {
  const response = await canvasClient.get<BreadcrumbsResponse>(
    `/api/v1/canvas/breadcrumbs/${nodeId}`,
    { headers: { 'X-Tenant-Id': tenantId } },
  );
  return response.data;
}

/**
 * GET /api/v1/fields/{fieldId}/enrichment
 *
 * Returns compliance and validation metadata for a field node from PostgreSQL.
 * NEVER pre-fetched — triggered only when the author explicitly clicks a field
 * or table-column node to open the editor panel.
 */
export async function fetchFieldEnrichment(
  fieldId: string,
  tenantId: string,
): Promise<FieldEnrichmentResponse> {
  const response = await canvasClient.get<FieldEnrichmentResponse>(
    `/api/v1/fields/${fieldId}/enrichment`,
    { headers: { 'X-Tenant-Id': tenantId } },
  );
  return response.data;
}
