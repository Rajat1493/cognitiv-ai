// =============================================================================
// Public entrypoint — mount VersionHistoryPage from the host router.
//
// import VersionHistoryPage from '@/lifecycle-editor/version-history';
// =============================================================================

export { default } from './VersionHistoryPage';
export { default as VersionHistoryPage } from './VersionHistoryPage';
export type {
  VersionHistoryPageProps,
  ListVersionsFn,
  GetVersionFn,
  VersionFilterParams,
} from './VersionHistoryPage';
export type {
  LifecycleTemplateVersion,
  VersionHistoryTemplate,
  VersionDiff,
  DiffEntry,
  DiffOp,
  VersionKind,
} from './types';
