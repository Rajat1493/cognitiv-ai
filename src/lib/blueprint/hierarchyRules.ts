import type { NodeType } from '@/types';
import type { DropRuleMap } from '@/types/blueprint/canvas';

export const STATIC_DROP_RULE_MAP: DropRuleMap = {
  rule_map_version: '3.6.0',
  allowed_children: {
    BLUEPRINT: ['STEP', 'SECTION', 'FRAGMENT'],
    STEP: ['SECTION', 'STEP', 'INSTRUCTION', 'FRAGMENT'],
    SECTION: ['FIELD', 'SECTION', 'FIELD_GROUP', 'INSTRUCTION', 'TABLE'],
    FIELD_GROUP: ['FIELD', 'FIELD_GROUP'],
    TABLE: ['FIELD'],
    FIELD: [],
    INSTRUCTION: [],
    FRAGMENT: [],
    DECISION: [],
  },
  self_nesting_caps: { STEP: 2, SECTION: 2, FIELD_GROUP: 2 },
  depth_rules: { warn_at_depth: 5, block_at_depth: 7 },
};

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface DropValidationResult {
  valid: boolean;
  /** Human-readable rejection reason — populated only when valid === false. */
  reason?: string;
}

// ---------------------------------------------------------------------------
// Client-side drop validation (Stage 1)
// ---------------------------------------------------------------------------

/**
 * Validates whether `draggedType` may be dropped onto a node of `targetType`
 * using the server-fetched drop rule map.
 *
 * This is Stage 1 (type-only check). If this passes, the caller must also
 * run Stage 2: POST /api/v1/canvas/validate-drop for the depth check.
 *
 * @param draggedType   Lowercase NodeType being dragged from the palette.
 * @param targetType    Lowercase NodeType of the drop target, or null for
 *                      the empty-canvas root zone.
 * @param ruleMap       Drop rule map fetched from the canvas service.
 * @param options.hasBlueprintOnCanvas  True when a blueprint root already
 *                      exists on the canvas (used for the single-blueprint guard).
 */
export function validateDropClientSide(
  draggedType: NodeType,
  targetType: NodeType | null,
  ruleMap: DropRuleMap,
  options?: { hasBlueprintOnCanvas?: boolean },
): DropValidationResult {
  const dragCode = draggedType.toUpperCase();
  const targetCode = targetType?.toUpperCase() ?? null;

  // ── Decision is a routing connector, never placed via containment ─────────
  if (draggedType === 'decision') {
    return {
      valid: false,
      reason: 'Decisions are placed between steps — drag onto the step connector line instead.',
    };
  }

  // ── Blueprint can only go on the empty-canvas root (null target) ──────────
  if (draggedType === 'blueprint') {
    if (targetCode !== null) {
      return { valid: false, reason: 'Blueprint must be placed at the root of the canvas.' };
    }
    if (options?.hasBlueprintOnCanvas) {
      return { valid: false, reason: 'Only one Blueprint is allowed per canvas.' };
    }
    return { valid: true };
  }

  // ── All other types require a valid parent node ───────────────────────────
  if (targetCode === null) {
    return {
      valid: false,
      reason: options?.hasBlueprintOnCanvas
        ? `A ${draggedType} must be dropped inside a valid container.`
        : 'Add a Blueprint to the canvas first.',
    };
  }

  // ── Check allowed_children from server rule map ───────────────────────────
  const allowed = ruleMap.allowed_children[targetCode] ?? [];
  if (!allowed.includes(dragCode)) {
    return {
      valid: false,
      reason: `A ${draggedType} cannot be placed inside a ${targetType}.`,
    };
  }

  return { valid: true };
}

/**
 * Returns the parent type codes that can directly contain `draggedType`,
 * derived from the server-fetched drop rule map.
 * Used by the palette to highlight valid drop targets.
 */
export function getValidParentTypes(draggedType: NodeType, ruleMap: DropRuleMap): string[] {
  const dragCode = draggedType.toUpperCase();
  return Object.entries(ruleMap.allowed_children)
    .filter(([, children]) => children.includes(dragCode))
    .map(([parent]) => parent.toLowerCase());
}
