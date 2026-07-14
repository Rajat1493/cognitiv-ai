// Equipment Master Types

export enum EquipmentStatus {
  Active = 'ACTIVE',
  Inactive = 'INACTIVE',
  UnderMaintenance = 'UNDER_MAINTENANCE',
  Decommissioned = 'DECOMMISSIONED',
}

export enum EquipmentType {
  Reactor = 'REACTOR',
  Pump = 'PUMP',
  Valve = 'VALVE',
  Sensor = 'SENSOR',
  Compressor = 'COMPRESSOR',
  HeatExchanger = 'HEAT_EXCHANGER',
}

import type { EquipmentClassDefinition } from '@/components/equipment-master/equipmentClassesData';

// Equipment class query params
export type EquipmentClassSortBy = 'name' | 'classCode' | 'instanceCount' | 'lastModifiedAt';
export type SortDirection = 'asc' | 'desc';
export type ActiveStatus = 'active' | 'inactive' | 'both';
export type TemplateStatus = 'notConfigured' | 'draftOnly' | 'published' | 'archived';

export interface EquipmentClassQueryParams {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: EquipmentClassSortBy;
  sortDirection?: SortDirection;
  status?: ActiveStatus;
  domainFlags?: string[];
  templateStatus?: TemplateStatus;
}

// Equipment class paginated response
export interface EquipmentClassListResponse {
  content: EquipmentClassDefinition[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// Gate config
export interface GateConfig {
  id: string;
  name: string;
  default: boolean;
}

export interface GateConfigListResponse {
  content: GateConfig[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// Equipment class version history
export interface EquipmentClassVersionQueryParams {
  page?: number;
  size?: number;
  fromDate?: string;
  toDate?: string;
  createdBy?: string;
  reasonSearch?: string;
}

export interface EquipmentClassVersion {
  id: string;
  version: string;
  name: string;
  description: string;
  classCode: string;
  criticalityDefault: string;
  gxpDefault: string | null;
  domainFlagDefaults: string[];
  calibrationIntervalDaysDefault: number | null;
  pmIntervalDaysDefault: number | null;
  requalificationIntervalDaysDefault: number | null;
  reasonForChange: string;
  eSignatureId: string | null;
  createdAt: string;
  createdBy: string;
}

export interface EquipmentClassVersionListResponse {
  content: EquipmentClassVersion[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// Summary (list view)
export interface EquipmentSummaryResponse {
  equipmentId: string;
  name: string;
  type: EquipmentType;
  status: EquipmentStatus;
  location: string;
  updatedAt: string;
}
