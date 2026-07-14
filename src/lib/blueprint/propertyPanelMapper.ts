import type {
  ControlType,
  PropertyPanelDefinitionDto,
  ControlDefinitionDto,
} from '@/types/blueprint/propertyPanelDto';
import type {
  FieldType,
  FullPanelField,
  FullPanelSection,
  FullPanelTab,
  SelectOption,
  SourceType,
} from '@/types/blueprint/propertyPanel';

// =============================================================================
// Control type normalisation
// Maps DB SCREAMING_SNAKE_CASE widget names → FE snake_case FieldType union
// =============================================================================

const CONTROL_TYPE_MAP: Record<ControlType, FieldType> = {
  TEXT_INPUT: 'text_input',
  RICH_TEXT: 'rich_text',
  READONLY_BADGE: 'readonly_badge',
  DATE_PICKER: 'date_picker',
  DROPDOWN: 'dropdown',
  TOGGLE: 'toggle',
  TAG_INPUT: 'tag_input',
  ICON_PICKER: 'icon_picker',
  COLOR_PICKER: 'color_picker',
  MULTI_SELECT: 'multi_select',
  EXPRESSION_EDITOR: 'expression_editor',
  JSON_EDITOR: 'json_editor',
};

// =============================================================================
// Allowed values parser
// Handles both "OPT_A,OPT_B" and '["OPT_A","OPT_B"]' formats
// =============================================================================

function parseAllowedValues(raw?: string | null): SelectOption[] | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.map((rawValue: unknown) => {
        const s = String(rawValue);
        return { value: s, label: s };
      });
    }
  } catch {
    // not valid JSON — treat as comma-separated
  }
  return trimmed.split(',').map((rawValue) => {
    const s = rawValue.trim();
    return { value: s, label: s };
  });
}

// =============================================================================
// Control mapper
// =============================================================================

function mapControl(dto: ControlDefinitionDto): FullPanelField {
  return {
    id: dto.dataBindingKey,
    propCode: dto.dataBindingKey,
    label: dto.displayLabel,
    type: CONTROL_TYPE_MAP[dto.controlType] ?? 'text_input',
    dataType: dto.propertyDataType,
    sourceType: dto.sourceType as SourceType,
    backingRef: dto.dataBindingKey,
    applicableTypes: [],
    required: dto.requiredInPanel,
    readOnly: dto.isReadonly,
    defaultValue: null,
    description: dto.helpText ?? '',
    options: parseAllowedValues(dto.allowedValuesEnum),
  };
}

// =============================================================================
// Main mapper — DTO → FullPanelTab[]
// =============================================================================

/**
 * Converts a {@link PropertyPanelDefinitionDto} from the backend into the
 * {@link FullPanelTab}[] structure consumed by `PropertyPanel` and stored in
 * Redux. Invisible tabs and controls are filtered out; ordering follows
 * `displayOrder` on tabs and within each section.
 */
export function mapPropertyPanelDefinition(dto: PropertyPanelDefinitionDto): FullPanelTab[] {
  return dto.tabs
    .filter((tab) => tab.isVisible)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((tab) => {
      const sections: FullPanelSection[] = tab.sections.map((section) => {
        const fields: FullPanelField[] = section.controls
          .filter((c) => c.isVisible)
          .sort((a, b) => {
            if (a.rowNumber !== b.rowNumber && a.rowNumber != null && b.rowNumber != null) {
              return a.rowNumber - b.rowNumber;
            }
            return a.displayOrder - b.displayOrder;
          })
          .map(mapControl);

        return {
          id: section.sectionName.toLowerCase().replace(/\s+/g, '_'),
          label: section.sectionName,
          fields,
        } satisfies FullPanelSection;
      });

      return {
        id: tab.panelTabCode.toLowerCase(),
        label: tab.tabDisplayName,
        sections,
      } satisfies FullPanelTab;
    });
}
