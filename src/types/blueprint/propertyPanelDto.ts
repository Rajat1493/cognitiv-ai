// =============================================================================
// Property Panel Definition — API wire-format (DTO) types
//
// These mirror the backend DB schema:
//   ui.ui_control_type_catalog  → ControlType
//   ui.ui_control_definition    → ControlDefinitionDto
//   ui.ui_panel_tab_config      → PanelTabDto
//   ui.ui_layout / ui_layout_version → PropertyPanelDefinitionDto
//
// Do NOT use these types beyond the mapper layer. Consume FullPanelTab[] in all
// UI code (see src/types/blueprint/propertyPanel.ts for the UI model).
// =============================================================================

/** Widget types from ui_control_type_catalog. */
export type ControlType =
  | 'TEXT_INPUT'
  | 'RICH_TEXT'
  | 'READONLY_BADGE'
  | 'DATE_PICKER'
  | 'DROPDOWN'
  | 'TOGGLE'
  | 'TAG_INPUT'
  | 'ICON_PICKER'
  | 'COLOR_PICKER'
  | 'MULTI_SELECT'
  | 'EXPRESSION_EDITOR'
  | 'JSON_EDITOR';

/** Values of ui_control_definition.source_type */
export type ControlSourceType =
  | 'ONTOLOGY'
  | 'UI_CONTROL'
  | 'COMPUTED'
  | 'UI_ALERT'
  | 'UI_SIGNATURE';

/** Values of ui_panel_tab_config.panel_tab_code */
export type PanelTabCode =
  | 'GENERAL'
  | 'DATA'
  | 'VALIDATION'
  | 'BEHAVIOR'
  | 'ALERTS'
  | 'CONTEXT'
  | 'SECURITY';

/**
 * Single control row from ui_control_definition.
 * Field names are camelCase representations of the DB column names.
 */
export interface ControlDefinitionDto {
  /** ui_control_definition_id */
  controlDefinitionId: string;
  /** Matches ui_control_type_catalog widget type */
  controlType: ControlType;
  sourceType: ControlSourceType;
  /** Human-readable label shown in the panel */
  displayLabel: string;
  placeholder?: string | null;
  helpText?: string | null;
  /** The attribute / property key used when persisting the value */
  dataBindingKey: string;
  /** Logical data type: STRING | NUMBER | BOOLEAN | ENUM | DATE | JSON */
  propertyDataType: string;
  /** Comma-separated values or JSON array string for select/multi-select controls */
  allowedValuesEnum?: string | null;
  /** Boolean expression string that controls visibility at runtime */
  visibilityExpression?: string | null;
  /** Visual grid positioning within the section */
  rowNumber?: number | null;
  columnNumber?: number | null;
  displayOrder: number;
  widthPercentage?: number | null;
  isVisible: boolean;
  isReadonly: boolean;
  requiredInPanel: boolean;
  isCollapsedByDefault?: boolean;
  /** Whether a value must be entered before advancing */
  blockCompletionRule?: boolean;
}

/**
 * A visual group/accordion within a tab.
 * Corresponds to the `section` column in ui_control_definition.
 */
export interface PanelSectionDto {
  /** The section label displayed as an accordion header in the panel */
  sectionName: string;
  controls: ControlDefinitionDto[];
}

/**
 * A single tab entry from ui_panel_tab_config, enriched with its controls
 * grouped into sections.
 */
export interface PanelTabDto {
  panelTabCode: PanelTabCode;
  tabDisplayName: string;
  isVisible: boolean;
  displayOrder: number;
  sections: PanelSectionDto[];
}

/**
 * Top-level response from GET /api/v1/property-panel/definition?objectTypeCode=STEP
 *
 * Derived from:
 *   ui_layout (context = 'DESIGNER')
 *   → ui_layout_version
 *   → ui_panel_tab_config (tabs)
 *   → ui_control_definition (controls, pre-grouped by section)
 */
export interface PropertyPanelDefinitionDto {
  objectTypeId: string;
  objectTypeCode: string;
  layoutId: string;
  layoutVersionId: string;
  tabs: PanelTabDto[];
}
