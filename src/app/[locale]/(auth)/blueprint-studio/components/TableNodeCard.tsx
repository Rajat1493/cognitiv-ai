'use client';

import { useCallback, useState } from 'react';
import { ChevronUp, Draggable, Error as ErrorOutline } from '@carbon/react/icons';
import { TextInput } from '@carbon/react';
import { useTranslations } from 'next-intl';
import { useDroppable, useDraggable } from '@dnd-kit/core';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { toggleCollapse, selectNode } from '@/lib/store/slices/blueprintStudioSlice';
import { NODE_CONFIG } from '@/lib/blueprint/nodeConfig';
import { useAddNode } from '@/lib/blueprint/useAddNode';
import { useNodeRename } from '@/lib/blueprint/useNodeRename';
import { validateDropClientSide } from '@/lib/blueprint/hierarchyRules';
import type { CanvasNode } from '@/types';

// ── Row data model (local UI state — not persisted to Redux/API) ─────────────
interface TableRowData {
  id: string;
  /** Cell values keyed by column CanvasNode ID. */
  cells: Record<string, string>;
}

import { useActiveDragType } from './DragStateContext';
import ValidationChip from './ValidationChip';
import FieldDropZone from './FieldDropZone';
import NodeOverflowMenu from './NodeOverflowMenu';
import type { CanvasNodeProps } from './CanvasNode';
// Shared structural classes (dragHandle, nodeBadge, nodeName, nodeActionBtn, etc.)
import canvasStyles from './CanvasNode.module.scss';
import styles from './TableNodeCard.module.scss';

// ── Inline-editable column header cell ──────────────────────────────────────

interface ColumnHeaderCellProps {
  column: CanvasNode;
  readonly: boolean;
}

function ColumnHeaderCell({ column, readonly }: ColumnHeaderCellProps) {
  const t = useTranslations('blueprintStudio');
  const {
    isRenaming,
    renameValue,
    renameError,
    renameInputRef,
    setRenameValue,
    setRenameError,
    startRename,
    commitRename,
    cancelRename,
  } = useNodeRename(column, readonly);

  if (isRenaming) {
    return (
      <div
        className={`${styles.tableColHeaderCell} ${styles.tableColHeaderCellEditing}`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        role="presentation"
      >
        <TextInput
          ref={renameInputRef}
          id={`rename-col-${column.id}`}
          labelText={t('nodeInlineEditAriaLabel')}
          hideLabel
          placeholder={t('tableColumnNewPlaceholder')}
          value={renameValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setRenameValue(e.target.value);
            if (e.target.value.trim()) setRenameError('');
          }}
          onBlur={commitRename}
          onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitRename();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              cancelRename();
            }
          }}
          invalid={!!renameError}
          invalidText=""
          size="sm"
          className={styles.tableColHeaderInput}
        />
      </div>
    );
  }

  return (
    <div
      className={styles.tableColHeaderCell}
      onDoubleClick={(e) => {
        if (readonly) return;
        e.stopPropagation();
        startRename();
      }}
    >
      <span style={{ flex: '1 1 0', wordBreak: 'break-word' }}>
        {column.displayLabel || column.name || t('tableColumnNewPlaceholder')}
      </span>
    </div>
  );
}

export default function TableNodeCard({
  node,
  allNodes,
  depth: _depth,
  onStepExpand: _onStepExpand,
}: CanvasNodeProps) {
  const dispatch = useAppDispatch();
  const t = useTranslations('blueprintStudio');

  const collapsedNodes = useAppSelector((s) => s.blueprintStudio.collapsedNodes);
  const selectedNodeId = useAppSelector((s) => s.blueprintStudio.selectedNodeId);
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);

  const isCollapsed = collapsedNodes.includes(node.id);
  const isSelected = selectedNodeId === node.id;
  const cfg = NODE_CONFIG[node.type];

  // Inline rename
  const {
    isRenaming,
    renameValue,
    renameError,
    renameInputRef,
    setRenameValue,
    setRenameError,
    startRename,
    commitRename,
    cancelRename,
    handleDelete,
  } = useNodeRename(node, readonly);

  // Drop target
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `droppable-${node.id}`,
    data: { nodeId: node.id },
  });

  // Drag source (reorder)
  const {
    attributes: dragAttributes,
    listeners: dragListeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: `drag-${node.id}`,
    data: {
      nodeId: node.id,
      type: 'canvas-node',
      nodeType: node.type,
      parentId: node.parentId,
      name: node.name,
    },
    disabled: readonly,
  });

  const activeDragType = useActiveDragType();
  const dropRulesMap = useAppSelector((s) => s.blueprintStudio.dropRulesMap);

  let dropIndicator: 'valid' | 'invalid' | 'idle' = 'idle';
  let dropReason = '';
  if (isOver && activeDragType && dropRulesMap) {
    const hasBlueprintOnCanvas = allNodes.some((n) => n.type === 'blueprint');
    const result = validateDropClientSide(activeDragType, node.type, dropRulesMap, {
      hasBlueprintOnCanvas,
    });
    dropIndicator = result.valid ? 'valid' : 'invalid';
    dropReason = result.reason ?? '';
  }

  const handleSelect = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isRenaming) return;
      dispatch(selectNode(node.id));
    },
    [dispatch, node.id, isRenaming],
  );

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      dispatch(toggleCollapse(node.id));
    },
    [dispatch, node.id],
  );

  // Add Column
  const addNodeWithProperties = useAddNode();

  // Derived column nodes (child fields of this table, sorted by order)
  const columnNodes = allNodes
    .filter((n) => n.parentId === node.id)
    .sort((a, b) => a.order - b.order);

  // ── Row state ──────────────────────────────────────────────────────────────
  const [rows, setRows] = useState<TableRowData[]>([]);

  const handleAddColumn = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (readonly) return;
      const columnChildren = allNodes.filter((n) => n.parentId === node.id);
      await addNodeWithProperties(
        {
          id: `node-field-${Date.now()}`,
          type: 'field',
          name: '',
          parentId: node.id,
          order: columnChildren.length,
          validationState: 'none',
        },
        true,
      );
    },
    [readonly, allNodes, node.id, addNodeWithProperties],
  );

  const handleAddRow = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (readonly) return;
      const newRow: TableRowData = {
        id: `row-${Date.now()}`,
        cells: Object.fromEntries(columnNodes.map((col) => [col.id, ''])),
      };
      setRows((prev) => [...prev, newRow]);
    },
    [readonly, columnNodes],
  );

  const handleCellChange = useCallback((rowId: string, colId: string, value: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === rowId ? { ...row, cells: { ...row.cells, [colId]: value } } : row,
      ),
    );
  }, []);

  return (
    <div
      ref={setDropRef}
      className={`${styles.tableOuter} ${
        dropIndicator === 'valid'
          ? styles.tableDropValid
          : dropIndicator === 'invalid'
            ? styles.tableDropInvalid
            : ''
      }`}
      role="treeitem"
      tabIndex={0}
      aria-selected={isSelected}
      aria-expanded={!isCollapsed}
      data-drop-reason={dropReason || undefined}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect(e as unknown as React.MouseEvent);
        }
      }}
    >
      <div className={styles.tableContent}>
        <div className={styles.tableCard}>
          {/* ── Header row ── */}
          <div className={styles.tableNodeHeader}>
            <div className={styles.tableNodeLeft}>
              {!readonly && (
                <span
                  ref={setDragRef}
                  className={canvasStyles.dragHandle}
                  style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                  aria-label={t('ariaNodeDragHandle')}
                  onPointerDown={(e) => e.stopPropagation()}
                  {...dragListeners}
                  {...dragAttributes}
                >
                  <Draggable size={16} />
                </span>
              )}

              <span
                className={canvasStyles.nodeBadge}
                style={{ backgroundColor: cfg.badge, color: cfg.badgeText }}
              >
                {t(cfg.i18nKey as Parameters<typeof t>[0])}
              </span>

              {/* Inline rename or display name */}
              {isRenaming || (!node.name && !node.displayLabel) ? (
                <div
                  className={canvasStyles.renameWrapper}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  role="presentation"
                >
                  <TextInput
                    ref={renameInputRef}
                    id={`rename-${node.id}`}
                    labelText={t('nodeInlineEditAriaLabel')}
                    hideLabel
                    placeholder={t('tableNodeNamePlaceholder')}
                    value={renameValue}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      setRenameValue(e.target.value);
                      if (e.target.value.trim()) setRenameError('');
                    }}
                    onFocus={() => {
                      if (!isRenaming) startRename();
                    }}
                    onBlur={commitRename}
                    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitRename();
                      }
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelRename();
                      }
                    }}
                    invalid={false}
                    invalidText=""
                    size="sm"
                    className={canvasStyles.renameInput}
                  />
                  {renameError && (
                    <div className={canvasStyles.renameErrorChip} aria-live="polite">
                      <ErrorOutline size={16} />
                      <span>{t('nodeInlineEditErrorLabel')}</span>
                    </div>
                  )}
                </div>
              ) : (
                <span
                  className={node.displayLabel || node.name ? canvasStyles.nodeName : undefined}
                  style={{ color: '#94A3B8' }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startRename();
                  }}
                >
                  {node.displayLabel || node.name || t('tableNodeNamePlaceholder')}
                </span>
              )}
            </div>

            <div className={styles.tableNodeRight}>
              <ValidationChip state={node.validationState} />
              <button
                type="button"
                className={canvasStyles.nodeActionBtn}
                onClick={handleToggle}
                aria-label={isCollapsed ? t('ariaExpandNode') : t('ariaCollapseNode')}
              >
                <ChevronUp
                  size={16}
                  className={
                    isCollapsed ? canvasStyles.chevronCollapsed : canvasStyles.chevronExpanded
                  }
                />
              </button>
              <NodeOverflowMenu
                node={node}
                onDuplicate={() => {}}
                onSaveAsTemplate={() => {}}
                onSaveAsFragment={() => {}}
                onMoveTo={() => {}}
                onDelete={handleDelete}
              />
            </div>
          </div>

          {/* ── Static table skeleton ── */}
          {!isCollapsed && (
            <div
              className={styles.tablePreview}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              role="presentation"
            >
              {/* Column headers */}
              <div className={styles.tableHead}>
                {columnNodes.map((col) => (
                  <ColumnHeaderCell key={col.id} column={col} readonly={readonly} />
                ))}
                <div className={`${styles.tableColHeader} ${styles.tableColHeaderFlex}`}>
                  {!readonly && (
                    <button
                      type="button"
                      className={styles.tableAddColBtn}
                      onClick={handleAddColumn}
                      aria-label={t('tableAriaAddColumn')}
                    >
                      <span className={styles.addBoldPlus}>+</span>
                      <span className={styles.addTooltip}>{t('tableAddColumn')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Data rows */}
              <div className={styles.tableBody}>
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className={styles.tableRow}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    role="presentation"
                  >
                    {columnNodes.map((col) => (
                      <div key={col.id} className={styles.tableCell}>
                        <TextInput
                          id={`cell-${row.id}-${col.id}`}
                          labelText={col.displayLabel || col.name || t('tableRowCellPlaceholder')}
                          hideLabel
                          size="sm"
                          placeholder={t('tableRowCellPlaceholder')}
                          value={row.cells[col.id] ?? ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            handleCellChange(row.id, col.id, e.target.value)
                          }
                          className={styles.tableCellInput}
                        />
                      </div>
                    ))}
                    <div className={`${styles.tableColHeader} ${styles.tableColHeaderFlex}`} />
                  </div>
                ))}
                <div className={styles.tableAddRowRow}>
                  {!readonly && (
                    <button
                      type="button"
                      className={styles.tableAddRowBtn}
                      onClick={handleAddRow}
                      aria-label={t('tableAriaAddRow')}
                    >
                      <span className={styles.addBoldPlus}>+</span>
                      <span className={styles.addTooltip}>{t('tableAddRow')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drop zone for adding child fields (columns) via drag */}
      {!isCollapsed && !readonly && <FieldDropZone sectionId={node.id} />}
    </div>
  );
}
