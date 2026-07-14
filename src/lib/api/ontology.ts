import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import type { OntologyDomainResponse, OntologyDomainSchemaResponse } from '@/types';

const ONTOLOGY_BASE = PROXY_ROUTES.ontology;

// ---------------------------------------------------------------------------
// API functions — aligned with ontology-service REST endpoints
// ---------------------------------------------------------------------------

/**
 * GET /api/v1/domains
 *
 * Returns all active domains. Used to populate the domain picker.
 */
export async function getDomains(params?: {
  tenantId?: string;
}): Promise<OntologyDomainResponse[]> {
  const response = await apiClient.get<OntologyDomainResponse[]>('/api/v1/domains', {
    baseURL: ONTOLOGY_BASE,
    params,
  });
  return response.data;
}

/**
 * GET /api/v1/domains/{keyId}/schema
 *
 * Returns the complete ontology schema for a domain in a single call —
 * domain metadata + all object type schemas (with objectKind, lifecycle,
 * attributes, relationships, etc.).
 */
export async function getDomainSchema(domainKeyId: string): Promise<OntologyDomainSchemaResponse> {
  const response = await apiClient.get<OntologyDomainSchemaResponse>(
    `/api/v1/domains/${domainKeyId}/schema`,
    { baseURL: ONTOLOGY_BASE },
  );
  return response.data;
}
