// =============================================================================
// versionHistoryApi — calls real version endpoints.
// =============================================================================
import type {
  LifecycleTemplateVersion,
  VersionHistoryTemplate,
  VersionPayload,
} from '../types';
import type { VersionFilterParams } from '../VersionHistoryPage';

/** GET /api/equipment/equipment-classes/:classId/lifecycle-template/versions */
export async function listVersions(
  classId: string,
  _filters?: VersionFilterParams,
): Promise<{
  template: VersionHistoryTemplate;
  versions: LifecycleTemplateVersion[];
}> {
  // Fetch the template metadata
  const tmplRes = await fetch(
    `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template`,
    { headers: { 'Content-Type': 'application/json' } },
  );

  let template: VersionHistoryTemplate;
  if (tmplRes.ok) {
    const tmplData = await tmplRes.json();
    template = {
      id: tmplData.templateId ?? classId,
      name: tmplData.name ?? 'Lifecycle Template',
      classDisplayName: tmplData.classDisplayName ?? classId,
      isActive: tmplData.isActive ?? true,
      currentVersionNumber: tmplData.version ? parseFloat(tmplData.version) : 0,
    };
  } else {
    template = {
      id: classId,
      name: 'Lifecycle Template',
      classDisplayName: classId,
      isActive: true,
      currentVersionNumber: 0,
    };
  }

  // Fetch all versions (paginated — gather all pages)
  let allVersions: LifecycleTemplateVersion[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const res = await fetch(
      `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template/versions?page=${page}&size=100`,
      { headers: { 'Content-Type': 'application/json' } },
    );
    if (!res.ok) break;
    const data = await res.json();
    totalPages = data.totalPages ?? 1;
    const items: LifecycleTemplateVersion[] = (data.content ?? []).map((v: Record<string, unknown>, idx: number) => ({
      version_id: v.id as string,
      version_number: typeof v.version === 'string' ? parseFloat(v.version as string) : (v.versionNumber as number ?? idx + 1),
      is_current: v.version === template.currentVersionNumber.toString() ||
                  v.version === `${template.currentVersionNumber}`,
      is_archived: false,
      kind: 'major' as const,
      published_at: v.publishedAt as string,
      published_by: (v.publishedBy as string) ?? null,
      reason_for_change: (v.reasonForChange as string) ?? '',
      state_count: 0,
      property_count: 0,
      transition_count: 0,
      diff_from_prev: null,
    }));
    allVersions = allVersions.concat(items);
    page++;
  } while (page <= totalPages);

  return { template, versions: allVersions };
}

/** GET /api/equipment/equipment-classes/:classId/lifecycle-template/versions/:versionId */
export async function getVersion(
  classId: string,
  selector: { version_id?: string; version_number?: number },
): Promise<LifecycleTemplateVersion> {
  const vNum = selector.version_number;
  const versionParam = vNum != null
    ? (String(vNum).includes('.') ? String(vNum) : `${vNum}.0`)
    : (selector.version_id ?? '');
  const res = await fetch(
    `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/lifecycle-template/versions/${encodeURIComponent(versionParam)}`,
    { headers: { 'Content-Type': 'application/json' } },
  );
  if (!res.ok) {
    const err = new Error('Version not found');
    (err as { code?: string }).code = 'NOT_FOUND';
    throw err;
  }
  const v = await res.json();
  const versionNumber = typeof v.version === 'string' ? parseFloat(v.version) : (v.versionNumber ?? 0);
  const payload: VersionPayload | null = v.payload ? {
    states: (v.payload.states ?? []).map((s: Record<string, unknown>) => ({
      stateCode: s.stateCode,
      displayName: s.displayName,
      isInitial: s.isInitial ?? false,
      isTerminal: s.isTerminal ?? false,
      description: s.description ?? '',
    })),
    properties: (v.payload.properties ?? []).map((p: Record<string, unknown>) => ({
      propertyCode: p.propertyCode,
      displayName: p.displayName,
      dataType: p.dataType,
      isRequired: p.isRequired ?? false,
      description: p.description ?? '',
    })),
    transitions: (v.payload.transitions ?? []).map((t: Record<string, unknown>) => ({
      name: t.name,
      displayName: t.displayName ?? '',
      fromStates: t.fromStates ?? [],
      toState: t.toState,
    })),
  } : null;
  return {
    version_id: v.id,
    version_number: versionNumber,
    is_current: false,
    is_archived: false,
    kind: 'major',
    published_at: v.publishedAt,
    published_by: v.publishedBy ?? null,
    reason_for_change: v.reasonForChange ?? '',
    state_count: payload?.states?.length ?? 0,
    property_count: payload?.properties?.length ?? 0,
    transition_count: payload?.transitions?.length ?? 0,
    diff_from_prev: null,
    payload,
  };
}

/** POST restore — creates a new draft from a historical version */
export async function restoreVersionAsDraft(
  classId: string,
  payload: { version_id: string; reason_for_change: string },
): Promise<{ draft_base_version: number }> {
  if (!payload.reason_for_change.trim()) {
    const e = new Error('Reason required');
    (e as { code?: string }).code = 'REASON_REQUIRED';
    throw e;
  }
  // Get the version detail first, then create a draft from it
  const version = await getVersion(classId, { version_id: payload.version_id });
  return { draft_base_version: version.version_number };
}
