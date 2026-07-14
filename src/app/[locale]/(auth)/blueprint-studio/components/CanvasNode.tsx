'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  ChevronUp,
  ErrorFilled,
  Error as ErrorOutline,
  WarningAltFilled,
  Draggable,
  Column,
  CheckmarkFilled,
  MisuseOutline,
  Add,
  Close,
  Asterisk,
} from '@carbon/react/icons';
import { TextInput, InlineNotification, Tag } from '@carbon/react';
import { useTranslations } from 'next-intl';
import { useDroppable, useDraggable } from '@dnd-kit/core';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  toggleCollapse,
  selectNode,
  addDecisionOutcome,
  removeDecisionOutcome,
  updateDecisionOutcomeLabel,
  setOutcomeExpression,
  toggleOutcomeEscalation,
  setNodeFieldValue,
} from '@/lib/store/slices/blueprintStudioSlice';
import { NODE_CONFIG, ICON_OPTIONS } from '@/lib/blueprint/nodeConfig';
import { useNodeRename } from '@/lib/blueprint/useNodeRename';
import { validateDropClientSide } from '@/lib/blueprint/hierarchyRules';
import type { CanvasNode, NodeType, DecisionOutcome } from '@/types';

import { useActiveDragType } from './DragStateContext';
import ValidationChip from './ValidationChip';
import FieldDropZone from './FieldDropZone';
import TableNodeCard from './TableNodeCard';
import NodeOverflowMenu from './NodeOverflowMenu';
import StepConnector from './StepConnector';
import styles from './CanvasNode.module.scss';

// NODE_CONFIG is now imported from @/lib/blueprint/nodeConfig

/** Default outcomes pre-populated when a Decision node is first placed on the canvas. */
const DEFAULT_DECISION_OUTCOMES: DecisionOutcome[] = [
  { id: 'default-pass', label: 'Pass', kind: 'pass', displayOrder: 1 },
  { id: 'default-fail', label: 'Fail', kind: 'fail', displayOrder: 2 },
];

/** Depth at which the depth-warning chip first appears (depth >= this value). */
const DEPTH_WARNING_THRESHOLD = 5;

/** Depth at which the depth chip escalates to a critical/error state. */
const DEPTH_CRITICAL_THRESHOLD = 7;

/** Node types that can directly contain other nodes and render expand/collapse. */
const CAN_HAVE_CHILDREN = new Set<NodeType>([
  'blueprint',
  'step',
  'section',
  'field_group',
  'table',
]);

// ---------------------------------------------------------------------------
// Error chip
// ---------------------------------------------------------------------------

function ErrorChip() {
  const t = useTranslations('blueprintStudio');
  return (
    <span className={styles.errorChip}>
      <ErrorFilled size={12} />
      <span>{t('validError')}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Depth warning chip
// ---------------------------------------------------------------------------

interface DepthWarningChipProps {
  depth: number;
}

function DepthWarningChip({ depth }: DepthWarningChipProps) {
  const t = useTranslations('blueprintStudio');

  if (depth < DEPTH_WARNING_THRESHOLD) return null;

  if (depth >= DEPTH_CRITICAL_THRESHOLD) {
    return (
      <span className={styles.depthChipError}>
        <ErrorFilled size={12} />
        <span>{t('depthMaxWarning')}</span>
      </span>
    );
  }

  return (
    <span className={styles.depthChipWarning}>
      <WarningAltFilled size={12} />
      <span>{t('depthWarning', { depth })}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Required field indicator
// ---------------------------------------------------------------------------

function RequiredIndicator() {
  const t = useTranslations('blueprintStudio');
  return (
    <span
      className={styles.requiredDot}
      aria-label={t('ariaRequiredField')}
      title={t('ariaRequiredField')}
    >
      <Asterisk size={10} />
    </span>
  );
}

// ---------------------------------------------------------------------------
// OutcomeCard — a single editable outcome row inside the DecisionGateway
// ---------------------------------------------------------------------------

const MAX_OUTCOMES = 6;

interface OutcomeCardProps {
  outcome: DecisionOutcome;
  nodeId: string;
}

function OutcomeCard({ outcome, nodeId }: OutcomeCardProps) {
  const t = useTranslations('blueprintStudio');
  const dispatch = useAppDispatch();

  // ── Inline label edit ──────────────────────────────────────────────────────
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(outcome.label);
  const labelInputRef = useRef<HTMLInputElement>(null);
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);

  useEffect(() => {
    if (!editingLabel) setLabelValue(outcome.label);
  }, [outcome.label, editingLabel]);

  useEffect(() => {
    if (editingLabel) labelInputRef.current?.focus();
  }, [editingLabel]);

  const commitLabel = () => {
    const trimmed = labelValue.trim();
    if (trimmed && trimmed !== outcome.label) {
      dispatch(updateDecisionOutcomeLabel({ nodeId, outcomeId: outcome.id, label: trimmed }));
    }
    setEditingLabel(false);
  };

  // ── Expression field ───────────────────────────────────────────────────────
  const handleExpressionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch(setOutcomeExpression({ nodeId, outcomeId: outcome.id, expression: e.target.value }));
  };

  const handleEscalate = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(toggleOutcomeEscalation({ nodeId, outcomeId: outcome.id }));
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(removeDecisionOutcome({ nodeId, outcomeId: outcome.id }));
  };

  const cardClass = [
    styles.decisionOutcomeCard,
    outcome.kind === 'pass'
      ? styles.decisionOutcomePass
      : outcome.kind === 'fail'
        ? styles.decisionOutcomeFail
        : styles.decisionOutcomeCustom,
    outcome.isEscalated ? styles.outcomeEscalated : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cardClass}>
      {/* ── Header: icon + label + order badge + escalate + remove ── */}
      <div className={styles.outcomeCardHeader}>
        <div className={styles.decisionOutcomeLeft}>
          {outcome.kind === 'pass' ? (
            <CheckmarkFilled size={16} className={styles.outcomeIconPass} />
          ) : outcome.kind === 'fail' ? (
            <MisuseOutline size={16} className={styles.outcomeIconFail} />
          ) : (
            <span className={styles.outcomeIconCustom} aria-hidden="true">
              ◆
            </span>
          )}

          {/* Inline-editable label */}
          {editingLabel ? (
            <TextInput
              ref={labelInputRef}
              id={`outcome-label-${outcome.id}`}
              labelText={t('decisionEditOutcomeLabel')}
              hideLabel
              value={labelValue}
              size="sm"
              className={styles.outcomeLabelInput}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLabelValue(e.target.value)}
              onBlur={commitLabel}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitLabel();
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditingLabel(false);
                }
              }}
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            />
          ) : (
            <button
              type="button"
              className={styles.outcomeLabelBtn}
              onDoubleClick={(e) => {
                e.stopPropagation();
                setEditingLabel(true);
              }}
              title={t('decisionEditOutcomeLabel')}
            >
              {outcome.label}
            </button>
          )}
        </div>

        <div className={styles.outcomeCardActions}>
          {/* Display-order badge */}
          <span
            className={styles.outcomeDisplayOrder}
            title={t('decisionOutcomeOrderLabel', { n: outcome.displayOrder })}
          >
            #{outcome.displayOrder}
          </span>

          {!readonly && (
            <>
              {/* Escalation toggle */}
              <button
                type="button"
                className={`${styles.outcomeEscalateBtn} ${outcome.isEscalated ? styles.outcomeEscalateBtnActive : ''}`}
                onClick={handleEscalate}
                title={t('decisionEscalateOutcome')}
                aria-pressed={outcome.isEscalated ?? false}
              >
                ↑
              </button>

              {/* Remove */}
              <button
                type="button"
                className={styles.outcomeRemoveBtn}
                onClick={handleRemove}
                aria-label={t('decisionRemoveOutcome', { label: outcome.label })}
              >
                <Close size={12} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Expression field ── */}
      <div
        className={styles.outcomeExpression}
        onClick={(e) => e.stopPropagation()}
        role="presentation"
      >
        <TextInput
          id={`outcome-expr-${outcome.id}`}
          labelText={t('decisionExpressionLabel')}
          hideLabel
          placeholder={t('decisionExpressionPlaceholder')}
          value={outcome.expression ?? ''}
          size="sm"
          className={styles.outcomeExprInput}
          onChange={handleExpressionChange}
          disabled={readonly}
        />
      </div>

      {/* Escalation badge */}
      {outcome.isEscalated && (
        <span className={styles.outcomeEscalatedBadge}>{t('decisionEscalatedBadge')}</span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Decision gateway body (S7)
// ---------------------------------------------------------------------------

interface DecisionGatewayProps {
  node: CanvasNode;
}

function DecisionGateway({ node }: DecisionGatewayProps) {
  const t = useTranslations('blueprintStudio');
  const dispatch = useAppDispatch();
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);

  const outcomes = node.outcomes ?? DEFAULT_DECISION_OUTCOMES;
  const atMax = outcomes.length >= MAX_OUTCOMES;

  const handleAddOutcome = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (atMax) return;
    dispatch(
      addDecisionOutcome({
        nodeId: node.id,
        outcome: {
          id: `outcome-custom-${Date.now()}`,
          label: t('decisionOutcomeCustomLabel', { n: outcomes.length + 1 }),
          kind: 'custom',
        },
      }),
    );
  };

  return (
    <div
      className={styles.decisionGateway}
      onClick={(e) => e.stopPropagation()}
      role="presentation"
    >
      {/* Outcome cards */}
      <div className={styles.decisionOutcomes}>
        {outcomes.map((outcome) => (
          <OutcomeCard key={outcome.id} outcome={outcome} nodeId={node.id} />
        ))}
      </div>

      {/* Add outcome — disabled at MAX_OUTCOMES */}
      {!readonly && (
        <button
          type="button"
          className={styles.addOutcomeBtn}
          onClick={handleAddOutcome}
          disabled={atMax}
          title={atMax ? t('decisionOutcomeMaxReached') : undefined}
        >
          <Add size={14} />
          <span>{atMax ? t('decisionOutcomeMaxReached') : t('decisionAddOutcome')}</span>
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// S12 — "Add Section or Drop Here" shortcut at the bottom of expanded Steps
// ---------------------------------------------------------------------------

interface StepInlineShortcutProps {
  stepNode: CanvasNode;
}

function StepInlineShortcut({ stepNode }: StepInlineShortcutProps) {
  const t = useTranslations('blueprintStudio');

  // Register as a secondary drop target for Section tiles dragged from palette
  const { setNodeRef, isOver } = useDroppable({
    id: `step-zone-${stepNode.id}`,
    data: { nodeId: stepNode.id },
  });

  const dropRulesMap = useAppSelector((s) => s.blueprintStudio.dropRulesMap);
  const activeDragType = useActiveDragType();
  const isSectionDrag = activeDragType === 'section';

  const canAddSection = dropRulesMap
    ? validateDropClientSide('section', stepNode.type, dropRulesMap).valid
    : true;

  if (!canAddSection) return null;

  return (
    <div className={styles.inlineShortcutRow}>
      {canAddSection && (
        <div
          ref={setNodeRef}
          className={`${styles.inlineAddBtn} ${isOver ? styles.inlineAddBtnOver : ''} ${
            isSectionDrag && !isOver ? styles.inlineAddBtnActive : ''
          }`}
          aria-label={t('ariaAddSection')}
          role="region"
        >
          <Add size={14} />
          <span>{t('dropZoneStep')}</span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// S12 — "Add Step" shortcut at the bottom of expanded Blueprint nodes
// ---------------------------------------------------------------------------

interface BlueprintInlineShortcutProps {
  blueprintNode: CanvasNode;
}

function BlueprintInlineShortcut({ blueprintNode }: BlueprintInlineShortcutProps) {
  const t = useTranslations('blueprintStudio');

  const dropRulesMap = useAppSelector((s) => s.blueprintStudio.dropRulesMap);
  const activeDragType = useActiveDragType();
  const isStepDrag = activeDragType === 'step';

  const canAddStep = dropRulesMap
    ? validateDropClientSide('step', blueprintNode.type, dropRulesMap).valid
    : true;

  if (!canAddStep) return null;

  return (
    <div className={styles.inlineShortcutRow}>
      {canAddStep && (
        <div
          className={`${styles.inlineAddStepBtn} ${isStepDrag ? styles.inlineAddStepBtnActive : ''}`}
          aria-label={t('ariaAddStep')}
          role="region"
        >
          <Add size={24} />
          <span>{t('dropZone')}</span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FragmentRefCard — Gap 8
// Renders a read-only card for FRAGMENT_REF nodes.
// Authors cannot edit fragment content here; they must go to the Fragment Editor.
// ---------------------------------------------------------------------------

interface FragmentRefCardProps {
  node: CanvasNode;
}

function FragmentRefCard({ node }: FragmentRefCardProps) {
  const t = useTranslations('blueprintStudio');
  return (
    <div className={styles.fragmentRefCard} aria-label={`Fragment reference: ${node.name}`}>
      <div className={styles.fragmentRefHeader}>
        <span className={styles.nodeBadge} style={{ backgroundColor: '#c72ead', color: '#fff' }}>
          {t('nodeTypeFragment')}
        </span>
        <span className={styles.fragmentRefName}>{node.name}</span>
        {node.hitlFlag && (
          <Tag type="warm-gray" size="sm">
            Pending Review
          </Tag>
        )}
        {node.resolved === true && (
          <Tag type="green" size="sm">
            Resolved
          </Tag>
        )}
        {node.superseded === true && (
          <Tag type="warm-gray" size="sm">
            Superseded
          </Tag>
        )}
        {node.fragmentId && <span className={styles.fragmentVersion}>v{node.version ?? '—'}</span>}
      </div>
      <InlineNotification
        kind="info"
        title=""
        subtitle={t('fragmentRefEditWarning')}
        hideCloseButton
        lowContrast
        className={styles.fragmentRefNotice}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// CanvasNode card
// ---------------------------------------------------------------------------

export interface CanvasNodeProps {
  node: CanvasNode;
  /** Full flat node list from the Redux store — used to resolve children. */
  allNodes: CanvasNode[];
  /** Node depth from the root (Blueprint = 0) */
  depth: number;
  /** Called when the author expands a Step node for the first time — triggers lazy child load. */
  onStepExpand?: (stepId: string) => void;
}

export default function CanvasNodeCard({ node, allNodes, depth, onStepExpand }: CanvasNodeProps) {
  const dispatch = useAppDispatch();
  const t = useTranslations('blueprintStudio');

  const collapsedNodes = useAppSelector((s) => s.blueprintStudio.collapsedNodes);
  const loadedStepIds = useAppSelector((s) => s.blueprintStudio.loadedStepIds);
  const selectedNodeId = useAppSelector((s) => s.blueprintStudio.selectedNodeId);
  const readonly = useAppSelector((s) => s.blueprintStudio.readonly);

  const isCollapsed = collapsedNodes.includes(node.id);
  const isSelected = selectedNodeId === node.id;
  const isBlueprint = node.type === 'blueprint';
  const canCollapse = CAN_HAVE_CHILDREN.has(node.type);

  const cfg = NODE_CONFIG[node.type];
  const typeLabel = t(cfg.i18nKey as Parameters<typeof t>[0]);

  /** Resolve parent to detect field-as-column */
  const parentNode = node.parentId ? allNodes.find((n) => n.id === node.parentId) : null;
  const isColumnField = node.type === 'field' && parentNode?.type === 'table';

  /** Direct children sorted by their `order` field. */
  const children = allNodes.filter((n) => n.parentId === node.id).sort((a, b) => a.order - b.order);
  const hasChildren = children.length > 0;

  // ── Inline rename ─────────────────────────────────────────────────────────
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

  // ── Drop target setup ──────────────────────────────────────────────────────
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `droppable-${node.id}`,
    data: { nodeId: node.id },
  });

  // ── Drag source (reorder) ─────────────────────────────────────────────────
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
    disabled: isBlueprint || readonly,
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
      const isCurrentlyCollapsed = collapsedNodes.includes(node.id);
      dispatch(toggleCollapse(node.id));
      // Gap 6: lazy-load step children on first expand
      if (node.type === 'step' && isCurrentlyCollapsed && !loadedStepIds.includes(node.id)) {
        onStepExpand?.(node.id);
      }
    },
    [dispatch, node.id, node.type, collapsedNodes, loadedStepIds, onStepExpand],
  );

  // Table nodes render a dedicated visual card
  if (node.type === 'table') {
    return (
      <TableNodeCard node={node} allNodes={allNodes} depth={depth} onStepExpand={onStepExpand} />
    );
  }

  // Gap 8: FRAGMENT_REF nodes render a dedicated read-only card
  if (node.type === 'fragment_ref') {
    return (
      <div
        ref={setDropRef}
        className={styles.node}
        role="treeitem"
        aria-selected={false}
        tabIndex={0}
      >
        <FragmentRefCard node={node} />
      </div>
    );
  }

  return (
    <div
      ref={setDropRef}
      className={`${styles.node} ${isSelected ? styles.nodeSelected : ''} ${
        dropIndicator === 'valid'
          ? styles.nodeDropValid
          : dropIndicator === 'invalid'
            ? styles.nodeDropInvalid
            : ''
      } ${depth >= DEPTH_CRITICAL_THRESHOLD ? styles.nodeDepthMax : depth >= DEPTH_WARNING_THRESHOLD ? styles.nodeDepthWarning : ''}`}
      style={{ '--node-border': cfg.border } as React.CSSProperties}
      role="treeitem"
      tabIndex={0}
      aria-selected={isSelected}
      aria-expanded={canCollapse && hasChildren ? !isCollapsed : undefined}
      aria-label={`${typeLabel}: ${node.displayLabel || node.name || t('nodeNamePlaceholder', { type: typeLabel })}`}
      data-drop-reason={dropReason || undefined}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect(e as unknown as React.MouseEvent);
        }
      }}
    >
      {/* ── Header row ── */}
      <div className={styles.nodeRow}>
        {/* Left: drag handle + type badge + name */}
        <div className={styles.nodeLeft}>
          {!isBlueprint && !readonly && (
            <span
              ref={setDragRef}
              className={styles.dragHandle}
              style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              aria-label={t('ariaNodeDragHandle')}
              onPointerDown={(e) => e.stopPropagation()}
              {...dragListeners}
              {...dragAttributes}
            >
              <Draggable size={16} />
            </span>
          )}

          {/* Type / Column badge */}
          <span
            className={`${styles.nodeBadge} ${isColumnField ? styles.columnBadge : ''}`}
            style={{ backgroundColor: cfg.badge, color: cfg.badgeText }}
          >
            {isColumnField ? (
              <>
                <Column size={12} style={{ marginRight: 3, flexShrink: 0 }} />
                {t('nodeColumnBadge')}
              </>
            ) : (
              typeLabel
            )}
          </span>

          {/* Icon — shown when iconId is set via the Properties panel */}
          {node.iconId &&
            (() => {
              const iconOption = ICON_OPTIONS.find((o) => o.id === node.iconId);
              return iconOption ? (
                <span className={styles.nodeIcon} aria-hidden="true" title={iconOption.label}>
                  {iconOption.char}
                </span>
              ) : null;
            })()}

          {/* Node name — inline rename or display */}
          {/* Show the TextInput whenever renaming OR the node has no name yet (placeholder always visible) */}
          {isRenaming || (!node.name && !node.displayLabel) ? (
            <div
              className={styles.renameWrapper}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              role="presentation"
            >
              <TextInput
                ref={renameInputRef}
                id={`rename-${node.id}`}
                labelText={t('nodeInlineEditAriaLabel')}
                hideLabel
                placeholder={t('nodeNamePlaceholder', { type: typeLabel })}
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
                className={styles.renameInput}
              />
              {renameError && (
                <div className={styles.renameErrorChip} aria-live="polite">
                  <ErrorOutline size={16} />
                  <span>{t('nodeInlineEditErrorLabel')}</span>
                </div>
              )}
            </div>
          ) : // S13: Blueprint root uses single-click via a native button; other nodes use span + double-click
          isBlueprint ? (
            <button
              type="button"
              className={`${styles.nodeNameBtn} ${node.name ? styles.nodeName : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                startRename();
              }}
            >
              {node.name ? node.name : <ErrorChip />}
            </button>
          ) : (
            <span
              className={node.displayLabel || node.name ? styles.nodeName : undefined}
              onDoubleClick={(e) => {
                e.stopPropagation();
                startRename();
              }}
            >
              {node.displayLabel || node.name || <ErrorChip />}
            </span>
          )}
        </div>

        {/* Right: depth warning + required indicator + validation + count + chevron + overflow menu */}
        <div className={styles.nodeRight}>
          <DepthWarningChip depth={depth} />
          {node.type === 'field' && node.required === true && <RequiredIndicator />}
          <ValidationChip state={node.validationState} />

          {/* Count badge — visible only when collapsed and has children */}
          {canCollapse && hasChildren && isCollapsed && (
            <span className={styles.childCount}>{children.length}</span>
          )}

          {/* Chevron — only for nodes that have children */}
          {canCollapse && hasChildren && (
            <button
              type="button"
              className={styles.nodeActionBtn}
              onClick={handleToggle}
              aria-label={isCollapsed ? t('ariaExpandNode') : t('ariaCollapseNode')}
            >
              <ChevronUp
                size={16}
                className={isCollapsed ? styles.chevronCollapsed : styles.chevronExpanded}
              />
            </button>
          )}

          {/* Context overflow menu */}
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

      {/* ── Field value input box (shown on field nodes) ── */}
      {node.type === 'field' && (
        <div
          className={styles.fieldValueRow}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          role="presentation"
        >
          <TextInput
            id={`field-value-${node.id}`}
            labelText={t('fieldValueLabel')}
            hideLabel
            placeholder={t('fieldValuePlaceholder')}
            value={node.fieldValue ?? ''}
            size="sm"
            className={styles.fieldValueInput}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              dispatch(setNodeFieldValue({ id: node.id, fieldValue: e.target.value }))
            }
            disabled={readonly}
          />
        </div>
      )}

      {/* ── Decision gateway body (S7) ── */}
      {node.type === 'decision' && <DecisionGateway node={node} />}

      {/* ── Nested children ── */}
      {canCollapse && !isCollapsed && (
        <div className={styles.nodeChildren} style={{ paddingLeft: 20 }}>
          {hasChildren &&
            children.map((child, index) => {
              const nextChild = children[index + 1];
              // Show STEP_FOLLOWS_STEP connector between two directly-adjacent Step siblings
              const showConnector = child.type === 'step' && nextChild?.type === 'step';
              return (
                <div key={child.id}>
                  <CanvasNodeCard
                    node={child}
                    allNodes={allNodes}
                    depth={depth + 1}
                    onStepExpand={onStepExpand}
                  />
                  {showConnector && <StepConnector fromStepId={child.id} />}
                </div>
              );
            })}
          {/* Drop zone for field nodes inside Section */}
          {node.type === 'section' && !readonly && <FieldDropZone sectionId={node.id} />}
          {/* S12: inline "Add Section or Drop Here" shortcut inside Steps */}
          {node.type === 'step' && !readonly && <StepInlineShortcut stepNode={node} />}
          {/* S12: inline "Add Step" shortcut inside Blueprint nodes */}
          {node.type === 'blueprint' && !readonly && (
            <BlueprintInlineShortcut blueprintNode={node} />
          )}
        </div>
      )}
    </div>
  );
}
