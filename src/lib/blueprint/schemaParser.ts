import type { CanvasNode, SchemaOutputResponse } from '@/types';

/** Default name for the auto-generated root section node produced by the schema parser. */
const DEFAULT_SECTION_NAME = 'Section 1';

// ---------------------------------------------------------------------------
// Internal shape helpers — not exported
// ---------------------------------------------------------------------------

type RawProperty = {
  type?: string | string[];
  title?: string;
  properties?: Record<string, RawProperty>;
  items?: RawProperty;
  required?: string[];
};

function isObjectProp(prop: RawProperty): boolean {
  const t = Array.isArray(prop.type) ? prop.type[0] : prop.type;
  return t === 'object' && typeof prop.properties === 'object' && prop.properties !== null;
}

function isArrayOfObjectsProp(prop: RawProperty): boolean {
  if (prop.type !== 'array' || prop.items == null) return false;
  const itemType = Array.isArray(prop.items.type) ? prop.items.type[0] : prop.items.type;
  return itemType === 'object' && typeof prop.items.properties === 'object';
}

function appendFieldChildren(
  nodes: CanvasNode[],
  stepId: string,
  subProperties: Record<string, RawProperty>,
  subRequired?: string[],
): void {
  const requiredSet = new Set<string>(Array.isArray(subRequired) ? subRequired : []);
  let order = 0;
  const keyPrefix = stepId.replace(/^node-step-/, '');
  for (const [subKey, subProp] of Object.entries(subProperties)) {
    nodes.push({
      id: `node-field-${keyPrefix}-${subKey}`,
      type: 'field',
      name: subProp.title ?? subKey,
      parentId: stepId,
      order: order++,
      validationState: 'none',
      required: requiredSet.has(subKey),
    });
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Converts a SchemaOutputResponse (produced by Smart Authoring) into a flat
 * CanvasNode[] following the Blueprint Studio node hierarchy:
 *
 *   Blueprint → Section → Step → Attribute
 *
 * Mapping rules:
 *  - Schema root              → single `blueprint` node  (name = schema.title)
 *  - Schema                   → single default `section` node
 *  - Top-level object/array   → `step` node; nested properties → `field` nodes
 *  - Remaining scalar fields  → `field` nodes under a "General" `step` node
 *
 * The returned array is flat (no nested `children`); relationships are
 * expressed via `parentId` — matching how blueprintStudioSlice stores them.
 */
export function parseSchemaToCanvasNodes(schema: SchemaOutputResponse): CanvasNode[] {
  const nodes: CanvasNode[] = [];
  const topRequired = new Set<string>(Array.isArray(schema.required) ? schema.required : []);
  const properties = schema.properties as Record<string, RawProperty>;

  // ── Blueprint root ────────────────────────────────────────────────────────
  const blueprintId = 'node-blueprint';
  nodes.push({
    id: blueprintId,
    type: 'blueprint',
    name: schema.title,
    parentId: null,
    order: 0,
    validationState: 'none',
  });

  // ── Default section ───────────────────────────────────────────────────────
  const sectionId = 'node-section-main';
  nodes.push({
    id: sectionId,
    type: 'section',
    name: DEFAULT_SECTION_NAME,
    parentId: blueprintId,
    order: 0,
    validationState: 'none',
  });

  // ── Walk top-level properties ─────────────────────────────────────────────
  let stepOrder = 0;
  const simpleProps: Array<[string, RawProperty]> = [];

  for (const [key, prop] of Object.entries(properties)) {
    if (isObjectProp(prop)) {
      const stepId = `node-step-${key}`;
      nodes.push({
        id: stepId,
        type: 'step',
        name: prop.title ?? key,
        parentId: sectionId,
        order: stepOrder++,
        validationState: 'none',
        required: topRequired.has(key),
      });
      appendFieldChildren(nodes, stepId, prop.properties ?? {}, prop.required);
    } else if (isArrayOfObjectsProp(prop)) {
      const stepId = `node-step-${key}`;
      nodes.push({
        id: stepId,
        type: 'step',
        name: prop.title ?? key,
        parentId: sectionId,
        order: stepOrder++,
        validationState: 'none',
        required: topRequired.has(key),
      });
      appendFieldChildren(nodes, stepId, prop.items?.properties ?? {}, prop.items?.required);
    } else {
      simpleProps.push([key, prop]);
    }
  }

  // ── "General" step for all remaining scalar properties ───────────────────
  if (simpleProps.length > 0) {
    const generalStepId = 'node-step-general';
    nodes.push({
      id: generalStepId,
      type: 'step',
      name: 'General',
      parentId: sectionId,
      order: stepOrder,
      validationState: 'none',
    });
    let fieldOrder = 0;
    for (const [key, prop] of simpleProps) {
      nodes.push({
        id: `node-field-${key}`,
        type: 'field',
        name: prop.title ?? key,
        parentId: generalStepId,
        order: fieldOrder++,
        validationState: 'none',
        required: topRequired.has(key),
      });
    }
  }

  return nodes;
}
