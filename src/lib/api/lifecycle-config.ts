import { apiClient } from './material-client';
import type {
  AddSiteLifecycleConfigRequest,
  MaterialLifecycleConfigResponse,
  MaterialLifecycleStateRoleResponse,
  UpdateLifecycleConfigRequest,
  UpsertStateRoleRequest,
} from '@/lib/types/lifecycle-config';

const principal = (p: string = 'SYSTEM') => ({ headers: { 'X-Principal': p } });

export async function getLifecycleConfig(
  tenantId: string,
  siteId: string,
): Promise<MaterialLifecycleConfigResponse> {
  const { data } = await apiClient.get<MaterialLifecycleConfigResponse>(
    '/api/v1/lifecycle-config',
    { params: { tenantId, siteId } },
  );
  return data;
}

export async function updateLifecycleConfig(
  id: string,
  tenantId: string,
  siteId: string | undefined,
  payload: UpdateLifecycleConfigRequest,
  p: string = 'SYSTEM',
): Promise<MaterialLifecycleConfigResponse> {
  const params: Record<string, string> = { tenantId };
  if (siteId) params.siteId = siteId;
  const { data } = await apiClient.put<MaterialLifecycleConfigResponse>(
    `/api/v1/lifecycle-config/${id}`,
    payload,
    { params, ...principal(p) },
  );
  return data;
}

export async function deleteLifecycleConfig(
  id: string,
  tenantId: string,
  p: string = 'SYSTEM',
): Promise<void> {
  await apiClient.delete(`/api/v1/lifecycle-config/${id}`, {
    params: { tenantId },
    ...principal(p),
  });
}

export async function addSiteLifecycleConfig(
  payload: AddSiteLifecycleConfigRequest,
  p: string = 'SYSTEM',
): Promise<MaterialLifecycleConfigResponse> {
  const { data } = await apiClient.post<MaterialLifecycleConfigResponse>(
    '/api/v1/lifecycle-config/site',
    payload,
    principal(p),
  );
  return data;
}

export async function getLifecycleConfigRoles(
  id: string,
  tenantId: string,
): Promise<MaterialLifecycleStateRoleResponse[]> {
  const { data } = await apiClient.get<MaterialLifecycleStateRoleResponse[]>(
    `/api/v1/lifecycle-config/${id}/roles`,
    { params: { tenantId } },
  );
  return data;
}

export async function addLifecycleConfigRole(
  id: string,
  tenantId: string,
  payload: UpsertStateRoleRequest,
  p: string = 'SYSTEM',
): Promise<MaterialLifecycleStateRoleResponse> {
  const { data } = await apiClient.post<MaterialLifecycleStateRoleResponse>(
    `/api/v1/lifecycle-config/${id}/roles`,
    payload,
    { params: { tenantId }, ...principal(p) },
  );
  return data;
}

export async function deleteLifecycleConfigRole(
  id: string,
  roleId: string,
  tenantId: string,
): Promise<void> {
  await apiClient.delete(`/api/v1/lifecycle-config/${id}/roles/${roleId}`, {
    params: { tenantId },
  });
}
