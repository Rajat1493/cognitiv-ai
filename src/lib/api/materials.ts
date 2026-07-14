import { apiClient } from './material-client';
import type {
  ApproveVersionRequest,
  ArchiveMaterialRequest,
  CreateDraftRequest,
  CreateMaterialRequest,
  DiscardVersionRequest,
  ListMaterialsParams,
  MaterialDetailResponse,
  MaterialMetaResponse,
  MaterialMfgVersionResponse,
  MaterialSummaryResponse,
  MaterialVersionCompareResponse,
  PagedResponse,
  RequestChangesRequest,
  SubmitVersionRequest,
  UnarchiveMaterialRequest,
  UpdateMaterialIdentityRequest,
  UpdateMaterialMfgDraftRequest,
} from '@/lib/types/material';

const principalHeaders = (principal: string = 'SYSTEM') => ({
  headers: { 'X-Principal': principal },
});

export async function listMaterials(
  params: ListMaterialsParams,
): Promise<PagedResponse<MaterialSummaryResponse>> {
  const { data } = await apiClient.get<PagedResponse<MaterialSummaryResponse>>(
    '/api/v1/materials',
    { params },
  );
  return data;
}

export async function createMaterial(
  payload: CreateMaterialRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialDetailResponse> {
  const { data } = await apiClient.post<MaterialDetailResponse>(
    '/api/v1/materials',
    payload,
    principalHeaders(principal),
  );
  return data;
}

export async function getMaterialById(
  id: string,
  tenantId: string,
  siteId: string,
): Promise<MaterialDetailResponse> {
  const { data } = await apiClient.get<MaterialDetailResponse>(`/api/v1/materials/${id}`, {
    params: { tenantId, siteId },
  });
  return data;
}

/**
 * Resolve a material by tenant-scoped key. The backend matches against both
 * `materialCode` and ERP `sourceKey` (verified live). Returns null on 404.
 * Used for dedupe-on-create in CreateMaterialPanel.
 */
export async function resolveByKey(params: {
  tenantId: string;
  siteId: string;
  key: string;
  signal?: AbortSignal;
}): Promise<MaterialDetailResponse | null> {
  const { tenantId, siteId, key, signal } = params;
  try {
    const { data } = await apiClient.get<MaterialDetailResponse>(
      '/api/v1/materials/resolve',
      { params: { tenantId, siteId, key }, signal },
    );
    return data;
  } catch (err: unknown) {
    const e = err as { response?: { status?: number }; code?: string };
    if (e.response?.status === 404) return null;
    if (e.code === 'ERR_CANCELED') return null;
    throw err;
  }
}

/**
 * Field metadata for the create / draft-edit forms. Tenant-agnostic.
 * Used to drive dropdown options and labels from the backend with the
 * existing `as const` arrays in `material.ts` as the runtime fallback.
 */
export async function getPropertyMeta(): Promise<MaterialMetaResponse> {
  const { data } = await apiClient.get<MaterialMetaResponse>(
    '/api/v1/materials/meta/properties',
  );
  return data;
}

export async function updateMaterialIdentity(
  id: string,
  tenantId: string,
  siteId: string,
  payload: UpdateMaterialIdentityRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialDetailResponse> {
  const { data } = await apiClient.patch<MaterialDetailResponse>(
    `/api/v1/materials/${id}/identity`,
    payload,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function archiveMaterial(
  id: string,
  tenantId: string,
  siteId: string,
  body: ArchiveMaterialRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialDetailResponse> {
  const { data } = await apiClient.post<MaterialDetailResponse>(
    `/api/v1/materials/${id}/archive`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function unarchiveMaterial(
  id: string,
  tenantId: string,
  siteId: string,
  body: UnarchiveMaterialRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialDetailResponse> {
  const { data } = await apiClient.post<MaterialDetailResponse>(
    `/api/v1/materials/${id}/unarchive`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function listVersions(
  materialId: string,
  tenantId: string,
  siteId: string,
  page: number = 0,
  size: number = 20,
): Promise<PagedResponse<MaterialMfgVersionResponse>> {
  const { data } = await apiClient.get<PagedResponse<MaterialMfgVersionResponse>>(
    `/api/v1/materials/${materialId}/mfg/versions`,
    { params: { tenantId, siteId, page, size } },
  );
  return data;
}

export async function getVersion(
  materialId: string,
  versionId: string,
  tenantId: string,
  siteId: string,
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.get<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/${versionId}`,
    { params: { tenantId, siteId } },
  );
  return data;
}

export async function createDraft(
  materialId: string,
  tenantId: string,
  siteId: string,
  body: CreateDraftRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.post<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/draft`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function updateDraft(
  materialId: string,
  versionId: string,
  tenantId: string,
  siteId: string,
  payload: UpdateMaterialMfgDraftRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.patch<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/${versionId}/draft`,
    payload,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function submitVersion(
  materialId: string,
  versionId: string,
  tenantId: string,
  siteId: string,
  body: SubmitVersionRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.post<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/${versionId}/submit`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function approveVersion(
  materialId: string,
  versionId: string,
  tenantId: string,
  siteId: string,
  body: ApproveVersionRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.post<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/${versionId}/approve`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function requestChanges(
  materialId: string,
  versionId: string,
  tenantId: string,
  siteId: string,
  body: RequestChangesRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.post<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/${versionId}/request-changes`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function discardVersion(
  materialId: string,
  versionId: string,
  tenantId: string,
  siteId: string,
  body: DiscardVersionRequest,
  principal: string = 'SYSTEM',
): Promise<MaterialMfgVersionResponse> {
  const { data } = await apiClient.post<MaterialMfgVersionResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/${versionId}/discard`,
    body,
    {
      params: { tenantId, siteId },
      headers: { 'X-Principal': principal },
    },
  );
  return data;
}

export async function compareVersions(
  materialId: string,
  tenantId: string,
  siteId: string,
  versionAId: string,
  versionBId: string,
): Promise<MaterialVersionCompareResponse> {
  const { data } = await apiClient.get<MaterialVersionCompareResponse>(
    `/api/v1/materials/${materialId}/mfg/versions/compare`,
    { params: { tenantId, siteId, v1: versionAId, v2: versionBId } },
  );
  return data;
}
