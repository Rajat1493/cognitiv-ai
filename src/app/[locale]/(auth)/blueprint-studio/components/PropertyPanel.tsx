'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  TextInput,
  TextArea,
  Toggle,
  Select,
  SelectItem,
  Tabs,
  Tab,
  TabList,
  TabPanels,
  TabPanel,
  Button,
} from '@carbon/react';
import {
  Settings,
  DataBase,
  Checkmark,
  Activity,
  Notification,
  SettingsAdjust,
  Locked,
  Bookmark,
  ToolBox,
  TrashCan,
} from '@carbon/react/icons';
import { useTranslations } from 'next-intl';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  renameNode,
  deleteNode,
  selectNode,
  updateFieldType,
  setNodeRequired,
  setNodeDescription,
} from '@/lib/store/slices/blueprintStudioSlice';
// ---------------------------------------------------------------------------
// @deprecated — This panel is a canvas-page-local copy kept for legacy reasons.
// The canonical implementation is src/components/blueprint-studio/PropertyPanel.tsx.
// Do not add features here; migrate to the shared component instead.
// ---------------------------------------------------------------------------

import type { CanvasNode, NodeType, FieldType } from '@/types';
import { NODE_CONFIG } from '@/lib/blueprint/nodeConfig';
import styles from './PropertyPanel.module.scss';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function getAncestors(node: CanvasNode, allNodes: CanvasNode[]): CanvasNode[] {
  const ancestors: CanvasNode[] = [];
  let current: CanvasNode | undefined = node;
  while (current) {
    const pid: string | null = current.parentId;
    if (pid === null) break;
    const parent: CanvasNode | undefined = allNodes.find((n) => n.id === pid);
    if (!parent) break;
    ancestors.unshift(parent);
    current = parent;
  }
  return ancestors;
}

// ---------------------------------------------------------------------------
// Coming soon tab panel
// ---------------------------------------------------------------------------
function ComingSoonPanel() {
  const t = useTranslations('blueprintStudio');
  return (
    <div className={styles.comingSoon}>
      <span className={styles.comingSoonText}>{t('propComingSoon')}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PropertyPanel
// ---------------------------------------------------------------------------
export default function PropertyPanel() {
  const t = useTranslations('blueprintStudio');
  const dispatch = useAppDispatch();
  const nodes = useAppSelector((s) => s.blueprintStudio.nodes);
  const selectedNodeId = useAppSelector((s) => s.blueprintStudio.selectedNodeId);

  const node = nodes.find((n) => n.id === selectedNodeId) ?? null;

  // ── Local state for editable name ─────────────────────────────────────────
  const [nameValue, setNameValue] = useState(node?.name ?? '');
  const [nameError, setNameError] = useState('');
  const [descriptionValue, setDescriptionValue] = useState(node?.description ?? '');

  // Sync local state when selected node changes
  useEffect(() => {
    setNameValue(node?.name ?? '');
    setNameError('');
    setDescriptionValue(node?.description ?? '');
  }, [selectedNodeId, node?.name, node?.description]);

  const commitName = useCallback(() => {
    if (!node) return;
    const trimmed = nameValue.trim();
    if (!trimmed) {
      setNameError(t('nodeInlineEditError'));
      return;
    }
    setNameError('');
    dispatch(renameNode({ id: node.id, name: trimmed }));
  }, [node, nameValue, dispatch, t]);

  const commitDescription = useCallback(() => {
    if (!node) return;
    dispatch(setNodeDescription({ id: node.id, description: descriptionValue }));
  }, [node, descriptionValue, dispatch]);

  const handleDelete = useCallback(() => {
    if (!node) return;
    const hasChildren = nodes.some((n) => n.parentId === node.id);
    if (node.type === 'blueprint' && hasChildren) {
      if (!window.confirm(t('propDeleteConfirm'))) return;
    }
    dispatch(deleteNode(node.id));
    dispatch(selectNode(null));
  }, [node, nodes, dispatch, t]);

  if (!node) return null;

  const ancestors = getAncestors(node, nodes);
  const badgeColor = NODE_CONFIG[node.type].badge;
  const typeLabel = t(NODE_CONFIG[node.type].i18nKey as Parameters<typeof t>[0]);

  // Only field nodes show the Data tab
  const showDataTab = node.type === 'field' || node.type === 'table';

  return (
    <div className={styles.panel}>
      {/* ── Header ── */}
      <div className={styles.header}>
        {/* Type badge */}
        <div className={styles.headerTop}>
          <span className={styles.typeBadge} style={{ backgroundColor: badgeColor, color: '#fff' }}>
            {typeLabel}
          </span>
        </div>

        {/* Editable name */}
        <TextInput
          id={`prop-name-${node.id}`}
          labelText={t('propNodeName')}
          value={nameValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setNameValue(e.target.value);
            if (e.target.value.trim()) setNameError('');
          }}
          onBlur={commitName}
          onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitName();
            }
          }}
          invalid={!!nameError}
          invalidText={nameError}
          size="sm"
          className={styles.nameInput}
        />

        {/* Hierarchy breadcrumb */}
        {ancestors.length > 0 && (
          <div className={styles.breadcrumb} aria-label={t('propNodeHierarchy')}>
            {ancestors.map((ancestor) => (
              <span key={ancestor.id} className={styles.breadcrumbItem}>
                <button
                  type="button"
                  className={styles.breadcrumbChip}
                  onClick={() => dispatch(selectNode(ancestor.id))}
                >
                  {ancestor.name ||
                    t('nodeNamePlaceholder', {
                      type: t(NODE_CONFIG[ancestor.type].i18nKey as Parameters<typeof t>[0]),
                    })}
                </button>
                <span className={styles.breadcrumbSep} aria-hidden="true">
                  ›
                </span>
              </span>
            ))}
            <span className={styles.breadcrumbCurrent}>
              {node.name || t('nodeNamePlaceholder', { type: typeLabel })}
            </span>
          </div>
        )}

        {/* Required toggle */}
        <div className={styles.requiredRow}>
          <Toggle
            id={`prop-required-${node.id}`}
            labelText={t('propNodeRequired')}
            labelA=""
            labelB=""
            toggled={node.required ?? false}
            onToggle={(checked: boolean) =>
              dispatch(setNodeRequired({ id: node.id, required: checked }))
            }
            size="sm"
          />
        </div>
      </div>

      {/* ── Tab navigation ── */}
      <div className={styles.tabsWrapper}>
        <Tabs>
          <TabList aria-label={t('properties')}>
            <Tab renderIcon={Settings}>{t('propGeneral')}</Tab>
            {showDataTab && <Tab renderIcon={DataBase}>{t('propData')}</Tab>}
            <Tab renderIcon={Checkmark}>{t('propValidation')}</Tab>
            <Tab renderIcon={Activity}>{t('propBehaviour')}</Tab>
            <Tab renderIcon={Notification}>{t('propAlerts')}</Tab>
            <Tab renderIcon={SettingsAdjust}>{t('propContext')}</Tab>
            <Tab renderIcon={Locked}>{t('propSecurity')}</Tab>
            <Tab renderIcon={Bookmark}>{t('propAudit')}</Tab>
            <Tab renderIcon={ToolBox}>{t('propAdvanced')}</Tab>
          </TabList>
          <TabPanels>
            {/* General tab */}
            <TabPanel>
              <div className={styles.tabContent}>
                <TextArea
                  id={`prop-desc-${node.id}`}
                  labelText={t('propNodeDescription')}
                  value={descriptionValue}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setDescriptionValue(e.target.value)
                  }
                  onBlur={commitDescription}
                  rows={4}
                  className={styles.descriptionArea}
                />
              </div>
            </TabPanel>

            {/* Data tab (field/table only) */}
            {showDataTab && (
              <TabPanel>
                <div className={styles.tabContent}>
                  {node.type === 'field' && (
                    <Select
                      id={`prop-fieldtype-${node.id}`}
                      labelText={t('propFieldType')}
                      value={node.fieldType ?? ''}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        dispatch(
                          updateFieldType({
                            id: node.id,
                            fieldType: e.target.value as FieldType,
                          }),
                        )
                      }
                      size="sm"
                    >
                      <SelectItem value="" text="" />
                      <SelectItem value="text" text={t('propFieldTypeText')} />
                      <SelectItem value="number" text={t('propFieldTypeNumber')} />
                      <SelectItem value="date" text={t('propFieldTypeDate')} />
                      <SelectItem value="boolean" text={t('propFieldTypeBoolean')} />
                      <SelectItem value="select" text={t('propFieldTypeSelect')} />
                      <SelectItem value="multi_select" text={t('propFieldTypeMultiSelect')} />
                    </Select>
                  )}
                  {node.type === 'table' && <ComingSoonPanel />}
                </div>
              </TabPanel>
            )}

            {/* Remaining tabs — coming soon */}
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
            <TabPanel>
              <ComingSoonPanel />
            </TabPanel>
          </TabPanels>
        </Tabs>
      </div>

      {/* ── Delete button ── */}
      <div className={styles.deleteRow}>
        <Button kind="danger--ghost" size="sm" renderIcon={TrashCan} onClick={handleDelete}>
          {t('propDelete')}
        </Button>
      </div>
    </div>
  );
}
