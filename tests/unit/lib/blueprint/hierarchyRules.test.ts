import { describe, it, expect } from 'vitest';
import { validateDropClientSide, getValidParentTypes } from '@/lib/blueprint/hierarchyRules';
import type { DropRuleMap } from '@/types/blueprint/canvas';

// ---------------------------------------------------------------------------
// Mock drop rule map (mirrors blueprint-studio-context.md hierarchy rules)
// ---------------------------------------------------------------------------
const MOCK_RULE_MAP: DropRuleMap = {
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
// Decision — always rejected (routing connector)
// ---------------------------------------------------------------------------

describe('validateDropClientSide — decision', () => {
  it('is rejected when dropped onto any target type', () => {
    const result = validateDropClientSide('decision', 'blueprint', MOCK_RULE_MAP);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/connector/i);
  });

  it('is rejected on the empty canvas root (null target)', () => {
    const result = validateDropClientSide('decision', null, MOCK_RULE_MAP);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Blueprint — only on empty canvas root
// ---------------------------------------------------------------------------

describe('validateDropClientSide — blueprint', () => {
  it('is valid on an empty canvas (null target, no existing blueprint)', () => {
    const result = validateDropClientSide('blueprint', null, MOCK_RULE_MAP, {
      hasBlueprintOnCanvas: false,
    });
    expect(result.valid).toBe(true);
  });

  it('is rejected when a blueprint already exists', () => {
    const result = validateDropClientSide('blueprint', null, MOCK_RULE_MAP, {
      hasBlueprintOnCanvas: true,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/one blueprint/i);
  });

  it('is rejected when dropped onto any existing node', () => {
    const result = validateDropClientSide('blueprint', 'blueprint', MOCK_RULE_MAP);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Standard parent–child rules
// ---------------------------------------------------------------------------

describe('validateDropClientSide — parent-child containment', () => {
  it('allows Step inside Blueprint', () => {
    expect(validateDropClientSide('step', 'blueprint', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Section inside Blueprint', () => {
    expect(validateDropClientSide('section', 'blueprint', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Fragment inside Blueprint', () => {
    expect(validateDropClientSide('fragment', 'blueprint', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Section inside Step', () => {
    expect(validateDropClientSide('section', 'step', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Instruction inside Step', () => {
    expect(validateDropClientSide('instruction', 'step', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Fragment inside Step', () => {
    expect(validateDropClientSide('fragment', 'step', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Field inside Section', () => {
    expect(validateDropClientSide('field', 'section', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Field Group inside Section', () => {
    expect(validateDropClientSide('field_group', 'section', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Table inside Section', () => {
    expect(validateDropClientSide('table', 'section', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Instruction inside Section', () => {
    expect(validateDropClientSide('instruction', 'section', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('rejects Fragment inside Section', () => {
    const result = validateDropClientSide('fragment', 'section', MOCK_RULE_MAP);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/cannot be placed inside/i);
  });

  it('rejects Field directly inside Blueprint', () => {
    expect(validateDropClientSide('field', 'blueprint', MOCK_RULE_MAP).valid).toBe(false);
  });

  it('rejects Table inside Step (must be inside Section)', () => {
    expect(validateDropClientSide('table', 'step', MOCK_RULE_MAP).valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Field Group rules
// ---------------------------------------------------------------------------

describe('validateDropClientSide — field_group', () => {
  it('allows Field inside Field Group', () => {
    expect(validateDropClientSide('field', 'field_group', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Field Group inside Section', () => {
    expect(validateDropClientSide('field_group', 'section', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('allows Field Group inside Field Group', () => {
    expect(validateDropClientSide('field_group', 'field_group', MOCK_RULE_MAP).valid).toBe(true);
  });

  it('rejects Field Group inside Table', () => {
    expect(validateDropClientSide('field_group', 'table', MOCK_RULE_MAP).valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Null target (canvas root drop zone)
// ---------------------------------------------------------------------------

describe('validateDropClientSide — null target (canvas root)', () => {
  it('rejects non-blueprint types when no blueprint on canvas', () => {
    const result = validateDropClientSide('step', null, MOCK_RULE_MAP, {
      hasBlueprintOnCanvas: false,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/blueprint/i);
  });

  it('rejects non-blueprint types when blueprint already on canvas', () => {
    const result = validateDropClientSide('section', null, MOCK_RULE_MAP, {
      hasBlueprintOnCanvas: true,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/container/i);
  });
});

// ---------------------------------------------------------------------------
// getValidParentTypes
// ---------------------------------------------------------------------------

describe('getValidParentTypes', () => {
  it('Field can live in section, field_group, table', () => {
    const parents = getValidParentTypes('field', MOCK_RULE_MAP);
    expect(parents).toContain('section');
    expect(parents).toContain('field_group');
    expect(parents).toContain('table');
  });

  it('Step can live in blueprint and step', () => {
    const parents = getValidParentTypes('step', MOCK_RULE_MAP);
    expect(parents).toContain('blueprint');
    expect(parents).toContain('step');
  });

  it('Fragment can live in blueprint and step only', () => {
    const parents = getValidParentTypes('fragment', MOCK_RULE_MAP);
    expect(parents).toContain('blueprint');
    expect(parents).toContain('step');
    expect(parents).not.toContain('section');
    expect(parents).not.toContain('field_group');
  });

  it('Decision has no valid tree parents', () => {
    expect(getValidParentTypes('decision', MOCK_RULE_MAP)).toHaveLength(0);
  });
});
