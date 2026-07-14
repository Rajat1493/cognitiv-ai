// =============================================================================
// equipmentVersionsApi — adapts equipment-class version endpoints to the
// shared VersionHistoryPage types (LifecycleTemplateVersion shape).
// =============================================================================
import type {
  LifecycleTemplateVersion,
  VersionHistoryTemplate,
} from '../types';
import type { VersionFilterParams } from '../VersionHistoryPage';

/**
 * GET /api/equipment/equipment-classes/:classId/versions
 * Fetches all equipment class versions and maps them to the shared shape.
 */
export async function listEquipmentVersions(
  classId: string,
  filters?: VersionFilterParams,
): Promise<{
  template: VersionHistoryTemplate;
  versions: LifecycleTemplateVersion[];
}> {
  // Fetch equipment class metadata
  const classRes = await fetch(
    `/api/equipment/equipment-classes/${encodeURIComponent(classId)}`,
    { headers: { 'Content-Type': 'application/json' } },
  );

  let template: VersionHistoryTemplate;
  if (classRes.ok) {
    const cls = await classRes.json();
    template = {
      id: cls.id ?? classId,
      name: cls.name ?? 'Equipment Class',
      classDisplayName: cls.name ?? classId,
      isActive: cls.isActive ?? true,
      currentVersionNumber: cls.version ? parseFloat(cls.version) : 0,
    };
  } else {
    template = {
      id: classId,
      name: 'Equipment Class',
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
    const qs = new URLSearchParams({ page: String(page), size: '100' });
    if (filters?.reasonSearch) qs.set('reasonSearch', filters.reasonSearch);
    if (filters?.fromDate) qs.set('fromDate', new Date(filters.fromDate).toISOString());
    if (filters?.toDate) qs.set('toDate', new Date(filters.toDate + 'T23:59:59').toISOString());
    if (filters?.createdBy) qs.set('createdBy', filters.createdBy);
    const res = await fetch(
      `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/versions?${qs.toString()}`,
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
      published_at: (v.createdAt as string) ?? '',
      published_by: (v.createdBy as string) ?? null,
      reason_for_change: (v.reasonForChange as string) ?? '',
      state_count: 0,
      property_count: 0,
      transition_count: 0,
      diff_from_prev: null,
      // Store extra equipment fields in payload for detail pane
      payload: null,
      // Attach raw equipment data as extra metadata
      _equipmentMeta: {
        name: v.name,
        classCode: v.classCode,
        description: v.description,
        criticalityDefault: v.criticalityDefault,
        gxpDefault: v.gxpDefault,
        domainFlagDefaults: v.domainFlagDefaults,
        calibrationIntervalDaysDefault: v.calibrationIntervalDaysDefault,
        pmIntervalDaysDefault: v.pmIntervalDaysDefault,
        requalificationIntervalDaysDefault: v.requalificationIntervalDaysDefault,
      },
    }));
    allVersions = allVersions.concat(items);
    page++;
  } while (page <= totalPages);

  return { template, versions: allVersions };
}

/**
 * GET /api/equipment/equipment-classes/:classId/versions/:versionId
 * Fetches a single equipment class version.
 */
export async function getEquipmentVersion(
  classId: string,
  selector: { version_id?: string; version_number?: number },
): Promise<LifecycleTemplateVersion> {
  const vNum = selector.version_number;
  const versionParam = vNum != null
    ? (String(vNum).includes('.') ? String(vNum) : `${vNum}.0`)
    : (selector.version_id ?? '');
  const res = await fetch(
    `/api/equipment/equipment-classes/${encodeURIComponent(classId)}/versions/${encodeURIComponent(versionParam)}`,
    { headers: { 'Content-Type': 'application/json' } },
  );
  if (!res.ok) {
    const err = new Error('Version not found');
    (err as { code?: string }).code = 'NOT_FOUND';
    throw err;
  }
  const v = await res.json();
  const versionNumber = typeof v.version === 'string' ? parseFloat(v.version) : (v.versionNumber ?? 0);
  return {
    version_id: v.id,
    version_number: versionNumber,
    is_current: false,
    is_archived: false,
    kind: 'major',
    published_at: v.createdAt ?? '',
    published_by: v.createdBy ?? null,
    reason_for_change: v.reasonForChange ?? '',
    state_count: 0,
    property_count: 0,
    transition_count: 0,
    diff_from_prev: null,
    payload: null,
    _equipmentMeta: {
      name: v.name,
      classCode: v.classCode,
      description: v.description,
      criticalityDefault: v.criticalityDefault,
      gxpDefault: v.gxpDefault,
      domainFlagDefaults: v.domainFlagDefaults,
      calibrationIntervalDaysDefault: v.calibrationIntervalDaysDefault,
      pmIntervalDaysDefault: v.pmIntervalDaysDefault,
      requalificationIntervalDaysDefault: v.requalificationIntervalDaysDefault,
    },
  } as LifecycleTemplateVersion;
}
