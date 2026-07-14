// =============================================================================
// Types — Lifecycle Template version history (Story #1F)
// =============================================================================

export type DiffOp = 'add' | 'mod' | 'rem';
export type VersionKind = 'major' | 'minor';

export interface VersionPublisher {
  /** Stable user id (Auth0 sub or platform user id). */
  id: string;
  /** Display name. */
  name: string;
  /** Display role at publish time — snapshotted, NOT live. */
  role: string;
  /** 1–2 char initials for the timeline dot. */
  initials: string;
}

export interface DiffEntry {
  op: DiffOp;
  /** Snake_case code of the changed element (state_code, property_code, transition name). */
  code: string;
  /** Human-readable summary of the change. */
  label: string;
}

export interface VersionDiff {
  states: DiffEntry[];
  properties: DiffEntry[];
  transitions: DiffEntry[];
}

export interface VersionPayloadState {
  stateCode: string;
  displayName: string;
  isInitial?: boolean;
  isTerminal?: boolean;
  description?: string;
}

export interface VersionPayloadProperty {
  propertyCode: string;
  displayName: string;
  dataType: string;
  isRequired?: boolean;
  description?: string;
}

export interface VersionPayloadTransition {
  name: string;
  displayName?: string;
  fromStates: string[];
  toState: string;
}

export interface VersionPayload {
  states: VersionPayloadState[];
  properties: VersionPayloadProperty[];
  transitions: VersionPayloadTransition[];
}

export interface LifecycleTemplateVersion {
  /** Immutable ULID assigned at publish time. */
  version_id: string;
  /** Sequential, immutable. v1 is the first publication. */
  version_number: number;
  /** True iff this is the head of the published timeline. */
  is_current: boolean;
  /** Versions can be archived but not deleted — they remain retrievable. */
  is_archived: boolean;
  /** Server-side classification. */
  kind: VersionKind;
  /** ISO-8601 UTC. */
  published_at: string;
  published_by: string | null;
  /** Required at publish time (CFR 21 Part 11). */
  reason_for_change: string;
  state_count: number;
  property_count: number;
  transition_count: number;
  /** null for v1. */
  diff_from_prev: VersionDiff | null;
  /** Full payload — only populated when fetched via getVersion detail. */
  payload?: VersionPayload | null;
}

export interface VersionHistoryTemplate {
  id: string;
  name: string;
  classDisplayName: string;
  isActive: boolean;
  currentVersionNumber: number;
}

export interface LookupResult {
  ok: boolean;
  match?: LifecycleTemplateVersion;
  error?: string;
}
