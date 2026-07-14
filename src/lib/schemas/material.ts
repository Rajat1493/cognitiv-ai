import { z } from 'zod';
import {
  MATERIAL_TYPES,
  ORIGIN_CATEGORIES,
  PHYSICAL_STATES,
  SOURCE_SYSTEMS,
  REGULATORY_IMPACT_CLASSES,
  STABILITY_CATEGORIES,
  TSE_BSE_RISK_TIERS,
} from '@/lib/types/material';

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values).optional().or(z.literal('').transform(() => undefined));

const optionalString = () =>
  z.string().optional().or(z.literal('').transform(() => undefined));

const jsonObjectString = () =>
  z
    .string()
    .optional()
    .refine(
      (v) => {
        if (!v || v.trim() === '') return true;
        try {
          const parsed = JSON.parse(v);
          return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
        } catch {
          return false;
        }
      },
      { message: 'Must be a valid JSON object' },
    );

export const createMaterialSchema = z.object({
  tenantId: z.string().uuid('Must be a valid UUID'),
  siteId: z.string().uuid('Must be a valid UUID'),
  materialCode: z.string().min(1, 'Required').max(100),
  name: z.string().min(1, 'Required').max(255),
  materialType: z.enum(MATERIAL_TYPES),
  baseUom: z.string().min(1, 'Required').max(20),
  physicalState: optionalEnum(PHYSICAL_STATES),
  originCategory: optionalEnum(ORIGIN_CATEGORIES),
  countryOfOrigin: z
    .string()
    .max(2, 'ISO alpha-2 code (2 characters)')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  sourceSystem: optionalEnum(SOURCE_SYSTEMS),
  sourceKey: optionalString(),
  identityExtendedJson: jsonObjectString(),
});

export type CreateMaterialFormValues = z.infer<typeof createMaterialSchema>;

export const updateIdentitySchema = z.object({
  name: z.string().max(255).optional().or(z.literal('').transform(() => undefined)),
  materialType: optionalEnum(MATERIAL_TYPES),
  baseUom: z.string().max(20).optional().or(z.literal('').transform(() => undefined)),
  physicalState: optionalEnum(PHYSICAL_STATES),
  originCategory: optionalEnum(ORIGIN_CATEGORIES),
  countryOfOrigin: z
    .string()
    .max(2, 'ISO alpha-2 code (2 characters)')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  sourceKey: optionalString(),
  identityExtendedJson: jsonObjectString(),
});

export type UpdateIdentityFormValues = z.infer<typeof updateIdentitySchema>;

const optionalNumber = () =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? undefined : Number(v)))
    .refine((v) => v === undefined || !Number.isNaN(v), { message: 'Must be a number' });

export const updateDraftSchema = z.object({
  regulatoryImpactClass: optionalEnum(REGULATORY_IMPACT_CLASSES),
  batchManaged: z.enum(['', 'true', 'false']).optional(),
  serialized: z.enum(['', 'true', 'false']).optional(),
  shelfLifeTotalDays: optionalNumber(),
  minimumRemainingShelfLifeDays: optionalNumber(),
  retestIntervalDays: optionalNumber(),
  storageConditions: optionalString(),
  storageTempMinC: optionalNumber(),
  storageTempMaxC: optionalNumber(),
  coldChainRequired: z.enum(['', 'true', 'false']).optional(),
  stabilityCategory: optionalEnum(STABILITY_CATEGORIES),
  hygroscopic: z.enum(['', 'true', 'false']).optional(),
  tseBseRiskTier: optionalEnum(TSE_BSE_RISK_TIERS),
  hazmatClassification: optionalString(),
  specificationCode: optionalString(),
  coaRequired: z.enum(['', 'true', 'false']).optional(),
  inspectionRequiredOnReceipt: z.enum(['', 'true', 'false']).optional(),
  extendedAttributesJson: jsonObjectString(),
  regulatedSubstanceIdentifiersJson: jsonObjectString(),
});

export type UpdateDraftFormValues = z.infer<typeof updateDraftSchema>;
