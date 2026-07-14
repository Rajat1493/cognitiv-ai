'use client';

import { useState, useEffect, useCallback, type ComponentType } from 'react';
import { ChevronDown, Reset } from '@carbon/react/icons';
import FieldRenderer from '@/components/form/FieldRenderer';
import { BhriguOneSymbol } from '@/components/layout/BrandLogo';
import styles from '@/styles/components/blueprint-studio/PropertyPanel.module.scss';
import type {
  FullPanelField,
  FullPanelSection,
  FullPanelTab,
} from '@/types/blueprint/propertyPanel';
import { useTranslations } from 'next-intl';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  setPanelFieldValue,
  restorePanelTabValues,
  setNodeDisplayLabel,
  setNodeFieldValue,
  setNodeIconId,
} from '@/lib/store/slices/blueprintStudioSlice';
import { PROPERTY_DEPENDENCY_RULES } from '@/lib/blueprint/propertyDependencyRules';
import { NODE_CONFIG } from '@/lib/blueprint/nodeConfig';
import {
  Activity,
  Checkmark,
  DataBase,
  Locked,
  Notification,
  Settings,
  SettingsAdjust,
} from '@carbon/react/icons';

function Section({
  title,
  icon: Icon = Settings,
  children,
  defaultOpen = true,
}: {
  title: string;
  icon?: ComponentType<{ size?: number }>;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={styles.section}>
      <button type="button" className={styles.sectionHeader} onClick={() => setOpen((o) => !o)}>
        <Icon size={16} />
        <span className={styles.sectionTitle}>{title}</span>
        <ChevronDown size={20} className={open ? styles.chevronOpen : undefined} />
      </button>
      {open && <div className={styles.sectionBody}>{children}</div>}
    </div>
  );
}

const PROPERTY_PANEL_TABLIST = [
  { id: 'general', icon: Settings, label: 'General' },
  { id: 'data', icon: DataBase, label: 'Data' },
  {
    id: 'validation',
    icon: Checkmark,
    label: 'Validation',
  },
  {
    id: 'behavior',
    icon: Activity,
    label: 'Behaviour',
  },
  { id: 'alerts', icon: Notification, label: 'Alerts' },
  {
    id: 'context',
    icon: SettingsAdjust,
    label: 'Context',
  },
  { id: 'security', icon: Locked, label: 'Security' },
];

export default function PropertyPanel({ selectedNodeId }: { selectedNodeId?: string | null }) {
  const t = useTranslations('blueprintStudio');
  const dispatch = useAppDispatch();
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);

  const node = useAppSelector((state) =>
    selectedNodeId ? state.blueprintStudio.nodes.find((n) => n.id === selectedNodeId) : undefined,
  );
  const readonly = useAppSelector((state) => state.blueprintStudio.readonly);

  const allNodes = useAppSelector((state) => state.blueprintStudio.nodes);

  // Collect field codes for the expression editor autocomplete / Fields dropdown.
  // Reads the CODE propCode from the general tab of each field-type node.
  // Only includes nodes where a code value is actually present.
  const fieldBindingKeys: string[] = allNodes
    .filter((n) => n.type === 'field')
    .flatMap((n) =>
      (n.properties ?? [])
        .flatMap((tab) => tab.sections.flatMap((sec) => sec.fields))
        .filter((f) => f.propCode === 'CODE' && (f.value ?? f.defaultValue))
        .map((f) => String(f.value ?? f.defaultValue)),
    )
    .filter(Boolean);

  const apiDefinition = node?.properties ?? null;
  const selectedElement = node ? { id: node.id, label: node.name, type: node.type } : null;

  // Build a propCode → current value map across all tabs for dependency checks.
  // Falls back to defaultValue when the field has not been edited yet.
  const valuesByPropCode: Record<string, unknown> = {};
  apiDefinition?.forEach((tab) => {
    tab.sections.forEach((section) => {
      section.fields.forEach((field) => {
        valuesByPropCode[field.propCode] = field.value ?? field.defaultValue;
      });
    });
  });

  // Reset tab selection when the selected element changes
  useEffect(() => {
    setSelectedTabId(null);
  }, [selectedElement?.id]);

  const apiTab = apiDefinition?.find((tab) => tab.id === selectedTabId);

  // Snapshot of fieldValues at the moment the tab was opened — used as the "previous" baseline for isDirty
  const [savedFieldValues, setSavedFieldValues] = useState<Record<string, unknown>>({});
  useEffect(() => {
    const snapshot: Record<string, unknown> = {};
    apiTab?.sections.forEach((s: FullPanelSection) => {
      s.fields.forEach((f: FullPanelField) => {
        snapshot[f.id] = f.value;
      });
    });
    setSavedFieldValues(snapshot);
    // Only re-snapshot when the tab changes, not on every field value update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTabId, selectedElement?.id]);

  const handleFieldChange = useCallback(
    (fieldId: string, value: unknown, propCode?: string, fieldType?: string) => {
      if (!selectedNodeId) return;
      dispatch(setPanelFieldValue({ nodeId: selectedNodeId, fieldId, value }));
      // Sync canvas-visible properties directly onto the node
      if (propCode === 'DISPLAY_LABEL') {
        dispatch(setNodeDisplayLabel({ id: selectedNodeId, displayLabel: String(value ?? '') }));
      } else if (propCode === 'DEFAULT_VALUE') {
        dispatch(setNodeFieldValue({ id: selectedNodeId, fieldValue: String(value ?? '') }));
      } else if (fieldType === 'icon_picker') {
        dispatch(setNodeIconId({ id: selectedNodeId, iconId: String(value ?? '') }));
      }
    },
    [dispatch, selectedNodeId],
  );

  const handleReset = useCallback(() => {
    if (!apiTab || !selectedNodeId) return;
    dispatch(restorePanelTabValues({ nodeId: selectedNodeId, snapshot: savedFieldValues }));
  }, [dispatch, apiTab, selectedNodeId, savedFieldValues]);

  // isDirty: any field in this tab has a current value different from when the tab was opened
  const isDirty =
    apiTab?.sections.some((s: FullPanelSection) =>
      s.fields.some((f: FullPanelField) => f.value !== savedFieldValues[f.id]),
    ) ?? false;

  const hasElement = !!selectedElement;

  return (
    <div className={styles.propertiesContent}>
      <div className={styles.propertiesBody}>
        {hasElement ? (
          <div className={styles.elementHeader}>
            <span
              className={styles.elementTypeBadge}
              style={{
                backgroundColor:
                  NODE_CONFIG[node?.type as keyof typeof NODE_CONFIG]?.badge ?? '#94a3b8',
                color: NODE_CONFIG[node?.type as keyof typeof NODE_CONFIG]?.badgeText ?? '#ffffff',
              }}
            >
              {selectedElement.type ?? 'Field'}
            </span>
            <span className={styles.elementLabel}>
              {node?.displayLabel || selectedElement.label}
            </span>
          </div>
        ) : (
          <div className={styles.propertiesEmpty}>
            <BhriguOneSymbol size={32} />
            <span className={styles.emptyTitle}>{t('noElementSelected')}</span>
            <span className={styles.emptySub}>{t('selectNodeHint')}</span>
          </div>
        )}
        <div
          className={`${styles.propsContainer}${!hasElement ? ` ${styles.propsContainerDisabled}` : ''}`}
        >
          <div className={styles.propsGrid}>
            {PROPERTY_PANEL_TABLIST.map(({ id, icon: Icon, label }) => {
              const tabDef = apiDefinition?.find((tab: FullPanelTab) => tab.id === id);
              const hasContent = !!tabDef?.sections?.length;
              const isDisabled = !hasElement || !hasContent;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={isDisabled}
                  style={
                    hasElement && !hasContent ? { cursor: 'not-allowed', opacity: 0.4 } : undefined
                  }
                  className={`${styles.propItem}${selectedTabId === id ? ` ${styles.propItemActive}` : ''}`}
                  onClick={() => setSelectedTabId((prev) => (prev === id ? null : id))}
                >
                  <div className={styles.propIconWrap}>{Icon && <Icon size={24} />}</div>
                  <span className={styles.propLabel}>{label}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.panelForm}>
            {apiTab?.sections.map((section: FullPanelSection) => {
              const visibleFields = section.fields.filter((field) => {
                const rules = PROPERTY_DEPENDENCY_RULES[field.propCode];
                return (
                  !rules?.length ||
                  rules.some(
                    ({ dependencyId, dependecyValue }) =>
                      valuesByPropCode[dependencyId] === dependecyValue,
                  )
                );
              });
              if (!visibleFields.length) return null;
              return (
                <Section key={section.id} title={section.label}>
                  {visibleFields.map((field) => (
                    <FieldRenderer
                      key={field.id}
                      field={
                        {
                          ...field,
                          backingRef: '',
                          applicableTypes:
                            field.applicableTypes as FullPanelField['applicableTypes'],
                          options: field.options ?? undefined,
                          readOnly: readonly || field.readOnly,
                        } as FullPanelField
                      }
                      fieldBindingKeys={fieldBindingKeys}
                      onChange={(value) => handleFieldChange(field.id, value)}
                    />
                  ))}
                </Section>
              );
            })}
          </div>
        </div>

        {apiTab && (
          <button
            type="button"
            className={styles.resetButton}
            disabled={!isDirty || readonly}
            onClick={handleReset}
          >
            {t('reset')}
            <Reset size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
