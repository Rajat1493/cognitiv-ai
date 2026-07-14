// =============================================================================
// Node-type → visual config  (shared between CanvasNode and PropertyPanel)
// =============================================================================

import type { NodeType } from '@/types';

export interface NodeVisualConfig {
  /** Card border colour */
  border: string;
  /** Badge background colour */
  badge: string;
  /** Badge text colour */
  badgeText: string;
  /** Translation key suffix inside blueprintStudio namespace */
  i18nKey: string;
}

export const NODE_CONFIG: Record<NodeType, NodeVisualConfig> = {
  blueprint: {
    border: '#008aad',
    badge: '#008aad',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeBlueprint',
  },
  step: { border: '#ff832b', badge: '#ff832b', badgeText: '#ffffff', i18nKey: 'nodeTypeStep' },
  section: {
    border: '#198038',
    badge: '#198038',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeSection',
  },
  field: { border: '#8a3ffc', badge: '#8a3ffc', badgeText: '#ffffff', i18nKey: 'nodeTypeField' },
  field_group: {
    border: '#94a3b8',
    badge: '#94a3b8',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeFieldGroup',
  },
  table: { border: '#4589FF', badge: '#4589FF', badgeText: '#ffffff', i18nKey: 'nodeTypeTable' },
  instruction: {
    border: '#034666',
    badge: '#034666',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeInstruction',
  },
  fragment: {
    border: '#c72ead',
    badge: '#c72ead',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeFragment',
  },
  fragment_ref: {
    border: '#c72ead',
    badge: '#c72ead',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeFragment',
  },
  decision: {
    border: '#b57a00',
    badge: '#b57a00',
    badgeText: '#ffffff',
    i18nKey: 'nodeTypeDecision',
  },
};

// =============================================================================
// Icon catalogue — shared between FormIconPicker and CanvasNode
// =============================================================================

export interface IconOption {
  id: string;
  label: string;
  char: string;
}

export const ICON_OPTIONS: IconOption[] = [
  { id: 'settings', label: 'Settings', char: '⚙' },
  { id: 'warning', label: 'Warning', char: '⚠' },
  { id: 'checkmark', label: 'Checkmark', char: '✔' },
  { id: 'data', label: 'Data', char: '🗄' },
  { id: 'time', label: 'Time', char: '⏱' },
  { id: 'locked', label: 'Locked', char: '🔒' },
  { id: 'notification', label: 'Notification', char: '🔔' },
  { id: 'activity', label: 'Activity', char: '📈' },
];
