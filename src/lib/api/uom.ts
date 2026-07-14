import { apiClient } from './material-client';
import type {
  ArchiveUomConversionRequest,
  CreateTenantUomRequest,
  CreateUomConversionRequest,
  DeprecateTenantUomRequest,
  ListUomParams,
  TenantUomResponse,
  UomConversionResponse,
} from '@/lib/types/uom';

const principal = (p: string = 'SYSTEM') => ({ headers: { 'X-Principal': p } });

export async function listUom(params: ListUomParams): Promise<TenantUomResponse[]> {
  const { data } = await apiClient.get<TenantUomResponse[]>('/api/v1/uom', { params });
  return data;
}

export async function createUom(
  payload: CreateTenantUomRequest,
  p: string = 'SYSTEM',
): Promise<TenantUomResponse> {
  const { data } = await apiClient.post<TenantUomResponse>('/api/v1/uom', payload, principal(p));
  return data;
}

export async function deprecateUom(
  id: string,
  payload: DeprecateTenantUomRequest,
  p: string = 'SYSTEM',
): Promise<TenantUomResponse> {
  const { data } = await apiClient.post<TenantUomResponse>(
    `/api/v1/uom/${id}/deprecate`,
    payload,
    principal(p),
  );
  return data;
}

export async function resolveUom(params: {
  tenantId: string;
  siteId: string;
  code: string;
}): Promise<TenantUomResponse | null> {
  try {
    const { data } = await apiClient.get<TenantUomResponse>('/api/v1/uom/resolve', { params });
    return data;
  } catch (err: unknown) {
    const e = err as { response?: { status?: number } };
    if (e.response?.status === 404) return null;
    throw err;
  }
}

export async function listUomConversions(params: {
  tenantId: string;
  siteId: string;
  domain?: string;
  includeSystemGenerated?: boolean;
}): Promise<UomConversionResponse[]> {
  const { data } = await apiClient.get<UomConversionResponse[]>('/api/v1/uom-conversions', {
    params,
  });
  return data;
}

export async function createUomConversion(
  payload: CreateUomConversionRequest,
  p: string = 'SYSTEM',
): Promise<UomConversionResponse> {
  const { data } = await apiClient.post<UomConversionResponse>(
    '/api/v1/uom-conversions',
    payload,
    principal(p),
  );
  return data;
}

export async function archiveUomConversion(
  id: string,
  payload: ArchiveUomConversionRequest,
  p: string = 'SYSTEM',
): Promise<UomConversionResponse> {
  const { data } = await apiClient.post<UomConversionResponse>(
    `/api/v1/uom-conversions/${id}/archive`,
    payload,
    principal(p),
  );
  return data;
}
