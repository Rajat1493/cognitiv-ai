// =============================================================================
// Shared field / section / tab types for the Blueprint Property Panel
// =============================================================================

export type FieldType =
  | 'text_input'
  | 'rich_text'
  | 'readonly_badge'
  | 'date_picker'
  | 'dropdown'
  | 'toggle'
  | 'tag_input'
  | 'icon_picker'
  | 'color_picker'
  | 'multi_select'
  | 'expression_editor'
  | 'json_editor';

export interface SelectOption {
  value: string;
  label: string;
}

export interface PanelField<T = unknown> {
  id: string;
  label: string;
  type: FieldType;
  defaultValue: T;
  value: T;
  disabled: boolean;
  hidden: boolean;
  /** Available options for select / radio fields */
  options?: SelectOption[];
}

export interface PanelSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  fields: PanelField[];
}

export interface PanelTab {
  id: string;
  icon?: React.ComponentType<{ size?: number }>;
  label?: string;
  available: boolean;
  sections?: PanelSection[];
}

// =============================================================================
// Full-definition types — source of truth driven by FULL_PROPERTY_PANEL_DEFINITION
// =============================================================================

export type ObjectType = 'BP' | 'STEP' | 'SEC' | 'FLD' | 'TBL' | 'DEC' | 'FG' | 'FRAG' | 'INSTR';

export type SourceType = 'ONTOLOGY' | 'UI_CONTROL' | 'COMPUTED' | 'UI_ALERT' | 'UI_SIGNATURE';

export interface FullPanelField {
  id: string;
  /** Prop code from the spec sheet  e.g. 'NAME' */
  propCode: string;
  label: string;
  type: FieldType;
  /** Logical data type  e.g. 'STRING' | 'NUMBER' | 'BOOLEAN' | 'ENUM' */
  dataType: string;
  sourceType: SourceType;
  /** Backend attribute / column this value persists to */
  backingRef: string;
  /** Object types that expose this property in their panel */
  applicableTypes: ObjectType[];
  required: boolean;
  /** Property is computed/readonly — no user input */
  readOnly: boolean;
  defaultValue: unknown;
  /** Runtime-editable value — undefined until the user or cloneFullTabs initialises it */
  value?: unknown;
  description: string;
  options?: SelectOption[];
}

export interface FullPanelSection {
  id: string;
  label: string;
  icon?: React.ComponentType<{ size?: number }>;
  fields: FullPanelField[];
}

export interface FullPanelTab {
  id: string;
  label: string;
  icon?: React.ComponentType<{ size?: number }>;
  sections: FullPanelSection[];
}

/** A node / element selected on the Blueprint Studio canvas */
export interface CanvasElement {
  id: string;
  label: string;
  type?: string;
  properties?: FullPanelTab[];
}
