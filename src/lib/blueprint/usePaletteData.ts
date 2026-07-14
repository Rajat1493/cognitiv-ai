import useSWR from 'swr';

import { getDomains, getDomainSchema } from '@/lib/api/ontology';
import { NODE_CONFIG } from '@/lib/blueprint/nodeConfig';
import type {
  OntologyDomainResponse,
  OntologyDomainSchemaResponse,
  OntologyObjectTypeSchemaResponse,
} from '@/types';

export const OBJECT_TYPE_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(NODE_CONFIG).map(([k, v]) => [k.toUpperCase(), v.badge]),
);

export function getItemNameKey(code: string): string {
  const map: Record<string, string> = {
    BLUEPRINT: 'paletteItemBlueprint',
    STEP: 'paletteItemStep',
    SECTION: 'paletteItemSection',
    FIELD: 'paletteItemField',
    FIELD_GROUP: 'paletteItemFieldGroup',
    TABLE: 'paletteItemTable',
    INSTRUCTION: 'paletteItemInstruction',
    FRAGMENT: 'paletteItemFragment',
    DECISION: 'paletteItemDecision',
  };
  return map[code] ?? code.toLowerCase();
}

const domainsFetcher = () => getDomains();

function domainSchemaFetcher([, domainKeyId]: [
  string,
  string,
]): Promise<OntologyDomainSchemaResponse> {
  return getDomainSchema(domainKeyId);
}

export interface PaletteDataResult {
  domains: OntologyDomainResponse[];
  /** Full domain schema response (null until a domain is selected and loaded). */
  domainSchema: OntologyDomainSchemaResponse | null;
  /** Object type schemas for the selected domain, grouped by objectKind. */
  objectTypeSchemas: OntologyObjectTypeSchemaResponse[];
  isLoading: boolean;
  error: Error | undefined;
}

/**
 * Fetches palette data from the ontology service.
 *
 * 1. Always fetches the domain list (GET /api/v1/domains).
 * 2. When a domain is selected, fetches its full schema
 *    (GET /api/v1/domains/{keyId}/schema) which returns all
 *    object types with their objectKind (used as palette categories).
 */
export function usePaletteData(selectedDomainKeyId?: string): PaletteDataResult {
  const {
    data: domains,
    error: domainsError,
    isLoading: domainsLoading,
  } = useSWR<OntologyDomainResponse[]>('ontology/domains', domainsFetcher);

  const {
    data: domainSchema,
    error: schemaError,
    isLoading: schemaLoading,
  } = useSWR<OntologyDomainSchemaResponse>(
    selectedDomainKeyId ? ['ontology/domain-schema', selectedDomainKeyId] : null,
    domainSchemaFetcher,
  );

  return {
    domains: domains ?? [],
    domainSchema: domainSchema ?? null,
    objectTypeSchemas: domainSchema?.objectTypeSchemas ?? [],
    isLoading: domainsLoading || schemaLoading,
    error: domainsError ?? schemaError,
  };
}
