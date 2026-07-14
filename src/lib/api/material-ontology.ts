import { apiClient } from './material-client';
import type {
  CreateSigningAccountRequest,
  DeactivateSigningAccountRequest,
  OntologyLifecycleStateResponse,
  OntologyUomResponse,
  SigningAccountResponse,
} from '@/lib/types/ontology';

export async function listSigningAccounts(params: {
  tenantId: string;
  activeOnly?: boolean;
}): Promise<SigningAccountResponse[]> {
  const { data } = await apiClient.get<SigningAccountResponse[]>(
    '/api/v1/ontology/signing-accounts',
    { params },
  );
  return data;
}

export async function createSigningAccount(
  payload: CreateSigningAccountRequest,
): Promise<SigningAccountResponse> {
  const { data } = await apiClient.post<SigningAccountResponse>(
    '/api/v1/ontology/signing-accounts',
    payload,
  );
  return data;
}

export async function getSigningAccount(
  id: string,
  tenantId: string,
): Promise<SigningAccountResponse> {
  const { data } = await apiClient.get<SigningAccountResponse>(
    `/api/v1/ontology/signing-accounts/${id}`,
    { params: { tenantId } },
  );
  return data;
}

export async function deleteSigningAccount(id: string): Promise<void> {
  await apiClient.delete(`/api/v1/ontology/signing-accounts/${id}`);
}

export async function deactivateSigningAccount(
  id: string,
  payload: DeactivateSigningAccountRequest,
): Promise<SigningAccountResponse> {
  const { data } = await apiClient.post<SigningAccountResponse>(
    `/api/v1/ontology/signing-accounts/${id}/deactivate`,
    payload,
  );
  return data;
}

export async function listOntologyUom(params?: {
  activeOnly?: boolean;
  dimensionCategory?: string;
}): Promise<OntologyUomResponse[]> {
  const { data } = await apiClient.get<OntologyUomResponse[]>('/api/v1/ontology/uom', { params });
  return data;
}

export async function listOntologyLifecycleStates(params?: {
  activeOnly?: boolean;
}): Promise<OntologyLifecycleStateResponse[]> {
  const { data } = await apiClient.get<OntologyLifecycleStateResponse[]>(
    '/api/v1/ontology/lifecycle-states',
    { params },
  );
  return data;
}
