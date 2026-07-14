// ---------------------------------------------------------------------------
// Status → Carbon Tag type mapping
// ---------------------------------------------------------------------------

import { BlueprintStatus } from '@/types/blueprint';

type CarbonTagType = 'blue' | 'purple' | 'green' | 'teal' | 'gray';
export const BLUEPRINT_STATUS_TAG_TYPE: Record<BlueprintStatus, CarbonTagType> = {
  [BlueprintStatus.Draft]: 'blue',
  [BlueprintStatus.InGovernance]: 'purple',
  [BlueprintStatus.PendingReview]: 'blue',
  [BlueprintStatus.PendingApproval]: 'purple',
  [BlueprintStatus.Approved]: 'green',
  [BlueprintStatus.Effective]: 'teal',
  [BlueprintStatus.Retired]: 'gray',
  [BlueprintStatus.Canceled]: 'gray',
};
