import useSWR from 'swr';

import apiClient from '@/lib/api/axios';
import { fetcher } from '@/lib/api/fetcher';
import type {
  LifecycleTemplate,
  LifecycleTemplateDraft,
  LifecycleTemplatePayload,
  LifecycleTemplateVersion,
  LifecycleTemplateWithVersion,
  LifecycleClassTemplateResponse,
  LifecycleClassDraftResponse,
  LifecycleVersionQueryParams,
  LifecycleVersionListResponse,
  PublishDraftRequest,
  ArchiveTemplateRequest,
  ReactivateTemplateRequest,
} from '@/types/lifecycle';

const BASE = '/api/equipment/lifecycle-templates';

// ── SWR hooks ─────────────────────────────────────────────────────────────────

/** Fetch the lifecycle template for a given equipment class. */
export function useLifecycleTemplate(equipmentClassId: string | undefined) {
  return useSWR<LifecycleTemplateWithVersion>(
    equipmentClassId ? `${BASE}/by-class/${encodeURIComponent(equipmentClassId)}` : null,
    fetcher,
  );
}

/** Fetch the lifecycle template for a given equipment class (camelCase response). */
export function useLifecycleClassTemplate(classId: string | undefined) {
  return useSWR<LifecycleClassTemplateResponse>(
    classId ? `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template` : null,
    fetcher,
    { revalidateOnFocus: false, revalidateOnReconnect: false, dedupingInterval: 30000 },
  );
}

/** Create or get the lifecycle draft for a given equipment class (POST). */
export async function createLifecycleClassDraft(classId: string): Promise<LifecycleClassDraftResponse> {
  const res = await apiClient.post<LifecycleClassDraftResponse>(
    `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template/draft`,
  );
  return res.data;
}

/** Create a new lifecycle template for a given equipment class (POST). */
export async function createNewLifecycleClassTemplate(classId: string): Promise<LifecycleClassTemplateResponse> {
  const res = await apiClient.post<LifecycleClassTemplateResponse>(
    `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template`,
  );
  return res.data;
}

/** Fetch the current admin's draft for a template. */
export function useLifecycleDraft(templateId: string | undefined) {
  return useSWR<LifecycleTemplateDraft>(
    templateId ? `${BASE}/${encodeURIComponent(templateId)}/draft` : null,
    fetcher,
  );
}

/** Fetch paginated version history for a lifecycle template (by equipment class id). */
export function useLifecycleTemplateVersions(
  classId: string | undefined,
  params?: LifecycleVersionQueryParams,
) {
  const key = classId ? buildLifecycleVersionsKey(classId, params) : null;
  return useSWR<LifecycleVersionListResponse>(key, fetcher);
}

function buildLifecycleVersionsKey(classId: string, params?: LifecycleVersionQueryParams): string {
  const base = `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template/versions`;
  const qs = new URLSearchParams();
  if (params?.page != null) qs.set('page', String(params.page));
  if (params?.size != null) qs.set('size', String(params.size));
  if (params?.reasonSearch) qs.set('reasonSearch', params.reasonSearch);
  if (params?.versionSearch) qs.set('versionSearch', params.versionSearch);
  const query = qs.toString();
  return query ? `${base}?${query}` : base;
}

/** Fetch a specific published version. */
export function useLifecycleVersion(templateId: string | undefined, versionNumber: number | undefined) {
  return useSWR<LifecycleTemplateVersion>(
    templateId && versionNumber != null
      ? `${BASE}/${encodeURIComponent(templateId)}/versions/${versionNumber}`
      : null,
    fetcher,
  );
}

// ── Mutations ─────────────────────────────────────────────────────────────────

/** Create a lifecycle template for an equipment class (1:1). */
export async function createLifecycleTemplate(
  equipmentClassId: string,
): Promise<LifecycleTemplate> {
  const res = await apiClient.post<LifecycleTemplate>(BASE, { equipment_class_id: equipmentClassId });
  return res.data;
}

/** Create or get the current admin's draft for a template. */
export async function createOrGetDraft(
  templateId: string,
): Promise<LifecycleTemplateDraft> {
  const res = await apiClient.post<LifecycleTemplateDraft>(
    `${BASE}/${encodeURIComponent(templateId)}/draft`,
  );
  return res.data;
}

/** Save draft payload. */
export async function saveDraft(
  templateId: string,
  payload: LifecycleTemplatePayload,
): Promise<LifecycleTemplateDraft> {
  const res = await apiClient.put<LifecycleTemplateDraft>(
    `${BASE}/${encodeURIComponent(templateId)}/draft`,
    { payload },
  );
  return res.data;
}

/** Discard draft. */
export async function discardDraft(templateId: string): Promise<void> {
  await apiClient.delete(`${BASE}/${encodeURIComponent(templateId)}/draft`);
}

/** Publish draft (requires reason + e-signature). */
export async function publishDraft(
  templateId: string,
  data: PublishDraftRequest,
): Promise<LifecycleTemplateVersion> {
  const res = await apiClient.post<LifecycleTemplateVersion>(
    `${BASE}/${encodeURIComponent(templateId)}/publish`,
    data,
  );
  return res.data;
}

/** Archive a lifecycle template. */
export async function archiveTemplate(
  templateId: string,
  data: ArchiveTemplateRequest,
): Promise<LifecycleTemplate> {
  const res = await apiClient.post<LifecycleTemplate>(
    `${BASE}/${encodeURIComponent(templateId)}/archive`,
    data,
  );
  return res.data;
}

/** Reactivate an archived lifecycle template. */
export async function reactivateTemplate(
  templateId: string,
  data: ReactivateTemplateRequest,
): Promise<LifecycleTemplate> {
  const res = await apiClient.post<LifecycleTemplate>(
    `${BASE}/${encodeURIComponent(templateId)}/reactivate`,
    data,
  );
  return res.data;
}
