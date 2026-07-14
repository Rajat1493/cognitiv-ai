import useSWR from 'swr';

import apiClient from '@/lib/api/axios';
import { fetcher } from '@/lib/api/fetcher';
import type { EquipmentClassDefinition, CreateEquipmentClassRequest } from '@/components/equipment-master/equipmentClassesData';
import type {
  EquipmentClassListResponse,
  EquipmentClassQueryParams,
  GateConfigListResponse,
  EquipmentClassVersionListResponse,
  EquipmentClassVersionQueryParams,
} from '@/types/equipment';

const BASE = '/api/equipment/equipment-classes';

/** Build a query-string key for SWR from the base path + params. */
function buildClassesKey(params?: EquipmentClassQueryParams): string {
  const qs = new URLSearchParams();
  if (params?.page != null) qs.set('page', String(params.page));
  if (params?.size != null) qs.set('size', String(params.size));
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  if (params?.status) qs.set('status', params.status);
  if (params?.templateStatus) qs.set('templateStatus', params.templateStatus);
  if (params?.domainFlags && params.domainFlags.length > 0) {
    params.domainFlags.forEach((flag) => qs.append('domainFlags', flag));
  }
  const query = qs.toString();
  return query ? `${BASE}?${query}` : BASE;
}

/** Fetch equipment classes (paginated). */
export function useEquipmentClasses(params?: EquipmentClassQueryParams) {
  return useSWR<EquipmentClassListResponse>(buildClassesKey(params), fetcher);
}

/** Fetch a single equipment class by classCode. */
export function useEquipmentClass(classCode: string | undefined) {
  return useSWR<EquipmentClassDefinition>(
    classCode ? `${BASE}/${encodeURIComponent(classCode)}` : null,
    fetcher,
  );
}

/** Fetch gate config list. */
export function useGateConfigs() {
  return useSWR<GateConfigListResponse>('/api/equipment/gate-configs', fetcher);
}

/** Create a new equipment class. */
export async function createEquipmentClass(
  data: CreateEquipmentClassRequest,
): Promise<EquipmentClassDefinition> {
  const res = await apiClient.post<EquipmentClassDefinition>(BASE, {
    ...data,
    reasonForChange: 'changes',
    eSignatureId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  });
  return res.data;
}

/** Update an existing equipment class by id. */
export async function updateEquipmentClass(
  id: string,
  data: Partial<CreateEquipmentClassRequest> & { isActive?: boolean },
): Promise<EquipmentClassDefinition> {
  const { classCode, ...payload } = data;
  const res = await apiClient.patch<EquipmentClassDefinition>(
    `${BASE}/${encodeURIComponent(id)}`,
    {
      ...payload,
      reasonForChange: 'changes',
      eSignatureId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    },
  );
  return res.data;
}

/** Check if an equipment class name or code already exists. */
export async function checkEquipmentClassExists(
  payload: { name: string; classCode: string },
): Promise<{ nameExists: boolean; classCodeExists: boolean }> {
  const params = new URLSearchParams({ name: payload.name, classCode: payload.classCode });
  const res = await apiClient.get<{ nameExists: boolean; classCodeExists: boolean }>(
    `${BASE}/exists?${params.toString()}`,
  );
  return res.data;
}

/** Fetch version history for an equipment class (paginated). */
export function useEquipmentClassVersions(
  classId: string | undefined,
  params?: EquipmentClassVersionQueryParams,
) {
  const key = classId ? buildVersionsKey(classId, params) : null;
  return useSWR<EquipmentClassVersionListResponse>(key, fetcher);
}

function buildVersionsKey(classId: string, params?: EquipmentClassVersionQueryParams): string {
  const base = `${BASE}/${encodeURIComponent(classId)}/versions`;
  const qs = new URLSearchParams();
  if (params?.page != null) qs.set('page', String(params.page));
  if (params?.size != null) qs.set('size', String(params.size));
  if (params?.fromDate) qs.set('fromDate', params.fromDate);
  if (params?.toDate) qs.set('toDate', params.toDate);
  if (params?.createdBy) qs.set('createdBy', params.createdBy);
  if (params?.reasonSearch) qs.set('reasonSearch', params.reasonSearch);
  const query = qs.toString();
  return query ? `${base}?${query}` : base;
}
