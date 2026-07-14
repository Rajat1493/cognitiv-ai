// ---------------------------------------------------------------------------
// Status → Carbon Tag type mapping for Equipment
// ---------------------------------------------------------------------------

import { EquipmentStatus } from '@/types/equipment';

type CarbonTagType = 'green' | 'gray' | 'blue' | 'red';
export const EQUIPMENT_STATUS_TAG_TYPE: Record<EquipmentStatus, CarbonTagType> = {
  [EquipmentStatus.Active]: 'green',
  [EquipmentStatus.Inactive]: 'gray',
  [EquipmentStatus.UnderMaintenance]: 'blue',
  [EquipmentStatus.Decommissioned]: 'red',
};
