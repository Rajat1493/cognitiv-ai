export type EntrySubType = 'ai-pick' | 'from-scratch';
export type EntryStatus = 'drafts' | 'pendingReview' | 'pendingApproval' | 'rejected';

export interface Entry {
  entryId: string;
  blueprintId?: string;
  versionId?: string;
  domainKeyId?: string;
  version: string;
  type: EntrySubType;
  category: string;
  aiConfidence: number;
  status: EntryStatus;
  // Present when status === 'pendingReview'
  reviewer?: string;
  dueDate?: string;
  timingStatus?: TimingStatus;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface EntryFilters {
  status?: EntryStatus;
  sub?: EntrySubType | 'all';
  search?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export type TimingStatus = 'on-time' | 'late';

export interface BlueprintSummaryResponse {
  blueprintId: string;
  name: string | null;
  type: string | null;
  /** DRAFT | IN_GOVERNANCE | PENDING_REVIEW | PENDING_APPROVAL | APPROVED | EFFECTIVE | RETIRED */
  status: string | null;
  versionId: string | null;
  version: string | null;
  domainKeyId?: string | null;
}

const BLUEPRINT_STATUS_MAP: Record<string, EntryStatus> = {
  DRAFT: 'drafts',
  IN_GOVERNANCE: 'pendingReview',
  PENDING_REVIEW: 'pendingReview',
  PENDING_APPROVAL: 'pendingApproval',
  APPROVED: 'pendingApproval',
  EFFECTIVE: 'pendingApproval',
  RETIRED: 'rejected',
};

export function blueprintToEntry(b: BlueprintSummaryResponse): Entry {
  return {
    entryId: b.blueprintId,
    blueprintId: b.blueprintId,
    versionId: b.versionId ?? undefined,
    domainKeyId: b.domainKeyId ?? undefined,
    version: b.version ?? '—',
    type: 'from-scratch',
    category: b.name ?? b.blueprintId,
    aiConfidence: 0,
    status: BLUEPRINT_STATUS_MAP[b.status ?? ''] ?? 'drafts',
  };
}

export interface PendingReviewEntry {
  entryId: string;
  version: string;
  category: string;
  reviewer: string;
  dueDate: string;
  timingStatus: TimingStatus;
}
