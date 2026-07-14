import { apiClient } from './material-client';
import type {
  DeleteNullHandlingRequest,
  NullHandlingResponse,
  UpdateNullHandlingRequest,
  UpsertNullHandlingRequest,
} from '@/lib/types/null-handling';

const principal = (p: string = 'SYSTEM') => ({ headers: { 'X-Principal': p } });

export async function listNullHandling(params: {
  tenantId: string;
  siteId: string;
  sourceSystem?: string;
}): Promise<NullHandlingResponse[]> {
  const { data } = await apiClient.get<NullHandlingResponse[]>('/api/v1/null-handling', {
    params,
  });
  return data;
}

export async function upsertNullHandling(
  payload: UpsertNullHandlingRequest,
  p: string = 'SYSTEM',
): Promise<NullHandlingResponse> {
  const { data } = await apiClient.post<NullHandlingResponse>(
    '/api/v1/null-handling',
    payload,
    principal(p),
  );
  return data;
}

export async function getNullHandlingById(
  id: string,
  tenantId: string,
): Promise<NullHandlingResponse> {
  const { data } = await apiClient.get<NullHandlingResponse>(`/api/v1/null-handling/${id}`, {
    params: { tenantId },
  });
  return data;
}

export async function updateNullHandling(
  id: string,
  payload: UpdateNullHandlingRequest,
  p: string = 'SYSTEM',
): Promise<NullHandlingResponse> {
  const { data } = await apiClient.put<NullHandlingResponse>(
    `/api/v1/null-handling/${id}`,
    payload,
    principal(p),
  );
  return data;
}

export async function deleteNullHandling(
  id: string,
  payload: DeleteNullHandlingRequest,
  p: string = 'SYSTEM',
): Promise<void> {
  await apiClient.delete(`/api/v1/null-handling/${id}`, {
    data: payload,
    ...principal(p),
  });
}

export async function listNullHandlingFields(): Promise<string[]> {
  const { data } = await apiClient.get<string[]>('/api/v1/null-handling/fields');
  return data;
}
