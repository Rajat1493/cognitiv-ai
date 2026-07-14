import { describe, it, expect } from 'vitest';
import { parseSchemaToCanvasNodes } from '@/lib/blueprint/schemaParser';
import type { SchemaOutputResponse, CanvasNode } from '@/types';
import sampleSchema from './sample-schema.json';

// Cast the imported JSON to the expected type
const schema = sampleSchema as unknown as SchemaOutputResponse;

describe('parseSchemaToCanvasNodes', () => {
  let nodes: CanvasNode[];

  // Parse once for all tests
  nodes = parseSchemaToCanvasNodes(schema);

  it('returns a non-empty flat array of CanvasNodes', () => {
    expect(Array.isArray(nodes)).toBe(true);
    expect(nodes.length).toBeGreaterThan(0);
  });

  it('creates a blueprint root node with the schema title', () => {
    const blueprint = nodes.find((n) => n.type === 'blueprint');
    expect(blueprint).toBeDefined();
    expect(blueprint!.id).toBe('node-blueprint');
    expect(blueprint!.name).toBe(schema.title);
    expect(blueprint!.parentId).toBeNull();
    expect(blueprint!.order).toBe(0);
  });

  it('creates a single section node under the blueprint root', () => {
    const sections = nodes.filter((n) => n.type === 'section');
    expect(sections).toHaveLength(1);
    expect(sections[0].parentId).toBe('node-blueprint');
    expect(sections[0].id).toBe('node-section-main');
  });

  it('maps top-level object properties to step nodes', () => {
    const prev1Step = nodes.find((n) => n.id === 'node-step-previous_result_1');
    expect(prev1Step).toBeDefined();
    expect(prev1Step!.type).toBe('step');
    expect(prev1Step!.name).toBe('Previous Result 1');
    expect(prev1Step!.parentId).toBe('node-section-main');
  });

  it('maps top-level array-of-objects properties to step nodes', () => {
    const sampleSitesStep = nodes.find((n) => n.id === 'node-step-sample_sites');
    expect(sampleSitesStep).toBeDefined();
    expect(sampleSitesStep!.type).toBe('step');
    expect(sampleSitesStep!.name).toBe('Sample Sites');
    expect(sampleSitesStep!.parentId).toBe('node-section-main');
  });

  it('creates field children for array-of-objects step', () => {
    const sampleSiteField = nodes.find((n) => n.id === 'node-field-sample_sites-sample_site');
    expect(sampleSiteField).toBeDefined();
    expect(sampleSiteField!.type).toBe('field');
    expect(sampleSiteField!.parentId).toBe('node-step-sample_sites');
  });

  it('creates a "General" step for scalar (non-object) top-level properties', () => {
    const generalStep = nodes.find((n) => n.id === 'node-step-general');
    expect(generalStep).toBeDefined();
    expect(generalStep!.type).toBe('step');
    expect(generalStep!.name).toBe('General');
    expect(generalStep!.parentId).toBe('node-section-main');
  });

  it('places scalar properties as fields under the General step', () => {
    const alertNumberField = nodes.find((n) => n.id === 'node-field-alert_number');
    expect(alertNumberField).toBeDefined();
    expect(alertNumberField!.type).toBe('field');
    expect(alertNumberField!.parentId).toBe('node-step-general');
  });

  it('marks required top-level properties correctly', () => {
    const alertNumberField = nodes.find((n) => n.id === 'node-field-alert_number');
    expect(alertNumberField!.required).toBe(true);
  });

  it('leaves non-required properties with required = false', () => {
    const numberField = nodes.find((n) => n.id === 'node-field-number');
    expect(numberField).toBeDefined();
    expect(numberField!.required).toBe(false);
  });

  it('does not add a validationState other than none on any node', () => {
    for (const node of nodes) {
      expect(node.validationState).toBe('none');
    }
  });

  it('marks required sample_sites step correctly', () => {
    const sampleSitesStep = nodes.find((n) => n.id === 'node-step-sample_sites');
    expect(sampleSitesStep!.required).toBe(true);
  });

  it('marks required sub-fields of sample_sites correctly', () => {
    // sample_site field is required within sample_sites items
    const sampleSiteField = nodes.find((n) => n.id === 'node-field-sample_sites-sample_site');
    expect(sampleSiteField!.required).toBe(true);

    // non_viable fields are not required
    const nonViableField = nodes.find((n) => n.id === 'node-field-sample_sites-non_viable_0_5_um');
    expect(nonViableField!.required).toBe(false);
  });

  it('assigns sequential order values to sibling step nodes', () => {
    const steps = nodes
      .filter((n) => n.type === 'step' && n.parentId === 'node-section-main')
      .sort((a, b) => a.order - b.order);

    const orders = steps.map((s) => s.order);
    const uniqueOrders = new Set(orders);
    expect(uniqueOrders.size).toBe(steps.length);
  });

  it('assigns sequential order values to sibling field nodes', () => {
    const generalFields = nodes
      .filter((n) => n.type === 'field' && n.parentId === 'node-step-general')
      .sort((a, b) => a.order - b.order);

    expect(generalFields.length).toBeGreaterThan(0);
    generalFields.forEach((field, idx) => {
      expect(field.order).toBe(idx);
    });
  });
});
