import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  BlueprintStudioState,
  CanvasNode,
  FieldType,
  DecisionOutcome,
  GetCanvasResponse,
  NodeType,
} from '@/types';
import type {
  FullPanelField,
  FullPanelSection,
  FullPanelTab,
} from '@/types/blueprint/propertyPanel';
import type {
  BlueprintStructureResponse,
  DropRuleMap,
  FieldEnrichmentResponse,
  StepChildrenResponse,
} from '@/types/blueprint/canvas';
import { BlueprintReadonlyStatuses, BlueprintStatus } from '@/types/blueprint';
import { STATIC_DROP_RULE_MAP } from '@/lib/blueprint/hierarchyRules';

/**
 * Transforms the API's flat properties map (tabId → fieldId → field) into the
 * FullPanelTab[] structure expected by PropertyPanel. Section IDs are derived
 * from field-ID convention: `{tabId}__{sectionId}__{fieldKey}`.
 */
function buildTabsFromDto(raw: Record<string, Record<string, unknown>>): FullPanelTab[] {
  return Object.entries(raw).map(([tabId, fieldMap]) => {
    const sectionMap = new Map<string, FullPanelField[]>();
    Object.values(fieldMap).forEach((field) => {
      const f = field as FullPanelField;
      const parts = f.id.split('__');
      // field IDs follow: {tabId}__{sectionId}__{fieldKey}
      const sectionId = parts.length >= 2 ? parts[1] : 'default';
      if (!sectionMap.has(sectionId)) sectionMap.set(sectionId, []);
      sectionMap.get(sectionId)!.push(f);
    });
    const sections: FullPanelSection[] = Array.from(sectionMap.entries()).map(
      ([sectionId, fields]) => ({
        id: sectionId,
        label: sectionId.charAt(0).toUpperCase() + sectionId.slice(1),
        fields,
      }),
    );
    return {
      id: tabId,
      label: tabId.charAt(0).toUpperCase() + tabId.slice(1),
      sections,
    } satisfies FullPanelTab;
  });
}

const initialState: BlueprintStudioState = {
  nodes: [],
  selectedNodeId: null,
  viewMode: 'visual',
  lastModified: null,
  zoom: 1,
  collapsedNodes: [],
  undoHistory: [],
  pendingEditNodeId: null,
  blueprintId: null,
  versionId: null,
  blueprintName: null,
  blueprintType: null,
  version: null,
  status: null,
  loadedStepIds: [],
  hitlPendingCount: 0,
  dropRulesMap: STATIC_DROP_RULE_MAP,
  dropRulesVersion: STATIC_DROP_RULE_MAP.rule_map_version,
  dropRulesAvailable: true,
  readonly: false,
};

export const blueprintStudioSlice = createSlice({
  name: 'blueprintStudio',
  initialState,
  reducers: {
    addNode(state, action: PayloadAction<CanvasNode>) {
      state.undoHistory.push([...state.nodes]);
      state.nodes.push(action.payload);
    },
    /** Adds a node and flags it for immediate inline rename (S12). */
    addNodeAndEdit(state, action: PayloadAction<CanvasNode>) {
      state.undoHistory.push([...state.nodes]);
      state.nodes.push(action.payload);
      state.selectedNodeId = action.payload.id;
      state.pendingEditNodeId = action.payload.id;
    },
    /**
     * Adds a table node together with a single default column as one atomic
     * undo unit. The table name auto-focuses for rename (selectedNodeId +
     * pendingEditNodeId point to the table). The default column already has
     * name='New' so no further rename prompt is needed on drop.
     */
    addTableNodeWithDefaultColumn(
      state,
      action: PayloadAction<{ table: CanvasNode; defaultColumn: CanvasNode }>,
    ) {
      state.undoHistory.push([...state.nodes]);
      state.nodes.push(action.payload.table);
      state.nodes.push(action.payload.defaultColumn);
      state.selectedNodeId = action.payload.table.id;
      state.pendingEditNodeId = action.payload.table.id;
    },
    clearPendingEditNodeId(state) {
      state.pendingEditNodeId = null;
    },
    deleteNode(state, action: PayloadAction<string>) {
      // Collect all descendant IDs recursively
      const getAllDescendantIds = (id: string): string[] => {
        const directChildren = state.nodes.filter((n) => n.parentId === id);
        return directChildren.flatMap((c) => [c.id, ...getAllDescendantIds(c.id)]);
      };

      const idsToRemove = new Set([action.payload, ...getAllDescendantIds(action.payload)]);
      state.undoHistory.push([...state.nodes]);
      state.nodes = state.nodes.filter((n) => !idsToRemove.has(n.id));
      if (state.selectedNodeId && idsToRemove.has(state.selectedNodeId)) {
        state.selectedNodeId = null;
      }
    },
    renameNode(state, action: PayloadAction<{ id: string; name: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        state.undoHistory.push([...state.nodes]);
        node.name = action.payload.name;
      }
    },
    reorderNode(state, action: PayloadAction<{ id: string; newOrder: number }>) {
      const nodeIdx = state.nodes.findIndex((n) => n.id === action.payload.id);
      if (nodeIdx !== -1) {
        const { parentId } = state.nodes[nodeIdx];
        state.undoHistory.push([...state.nodes]);
        state.nodes.forEach((n, i) => {
          if (
            n.parentId === parentId &&
            n.id !== action.payload.id &&
            n.order >= action.payload.newOrder
          ) {
            state.nodes[i].order += 1;
          }
        });
        state.nodes[nodeIdx].order = action.payload.newOrder;
      }
    },
    selectNode(state, action: PayloadAction<string | null>) {
      state.selectedNodeId = action.payload;
    },
    toggleCollapse(state, action: PayloadAction<string>) {
      const idx = state.collapsedNodes.indexOf(action.payload);
      if (idx === -1) {
        state.collapsedNodes.push(action.payload);
      } else {
        state.collapsedNodes.splice(idx, 1);
      }
    },
    setViewMode(state, action: PayloadAction<'visual' | 'code'>) {
      state.viewMode = action.payload;
    },
    setZoom(state, action: PayloadAction<number>) {
      state.zoom = action.payload;
    },
    markSaved(state) {
      state.lastModified = new Date().toISOString();
      state.undoHistory = [];
    },
    undoLastAction(state) {
      const previous = state.undoHistory.pop();
      if (previous) {
        state.nodes = previous;
      }
    },
    initNodes(state, action: PayloadAction<CanvasNode[]>) {
      state.nodes = action.payload;
      state.undoHistory = [];
    },
    loadCanvas(state, action: PayloadAction<GetCanvasResponse>) {
      const { blueprintId, blueprintName, blueprintType, versionId, version, status, nodes } =
        action.payload;
      state.blueprintId = blueprintId;
      state.versionId = versionId;
      state.blueprintName = blueprintName;
      state.blueprintType = blueprintType;
      state.version = version;
      state.status = status;
      state.nodes = nodes.map((dto) => ({
        id: dto.nodeId,
        type: (dto.nodeType as NodeType) ?? 'field',
        name: dto.nodeName,
        parentId: dto.parentId ?? null,
        order: dto.sequenceNo,
        validationState: 'none',
        properties: dto.properties
          ? buildTabsFromDto(dto.properties as Record<string, Record<string, unknown>>)
          : undefined,
      }));
      state.selectedNodeId = null;
      state.undoHistory = [];
      state.readonly = BlueprintReadonlyStatuses.has(status);
    },
    updateFieldType(state, action: PayloadAction<{ id: string; fieldType: FieldType }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        state.undoHistory.push([...state.nodes]);
        node.fieldType = action.payload.fieldType;
      }
    },
    setNodeRequired(state, action: PayloadAction<{ id: string; required: boolean }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        state.undoHistory.push([...state.nodes]);
        node.required = action.payload.required;
      }
    },
    setNodeDescription(state, action: PayloadAction<{ id: string; description: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        state.undoHistory.push([...state.nodes]);
        node.description = action.payload.description;
      }
    },
    // ── Decision outcome management (S7) ─────────────────────────────────────
    addDecisionOutcome(
      state,
      action: PayloadAction<{ nodeId: string; outcome: Omit<DecisionOutcome, 'displayOrder'> }>,
    ) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      if (node) {
        state.undoHistory.push([...state.nodes]);
        if (!node.outcomes) node.outcomes = [];
        const newOutcome: DecisionOutcome = {
          ...action.payload.outcome,
          displayOrder: node.outcomes.length + 1,
        };
        node.outcomes.push(newOutcome);
      }
    },
    removeDecisionOutcome(state, action: PayloadAction<{ nodeId: string; outcomeId: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      if (node?.outcomes) {
        state.undoHistory.push([...state.nodes]);
        node.outcomes = node.outcomes.filter((o) => o.id !== action.payload.outcomeId);
      }
    },
    updateDecisionOutcomeLabel(
      state,
      action: PayloadAction<{ nodeId: string; outcomeId: string; label: string }>,
    ) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      const outcome = node?.outcomes?.find((o) => o.id === action.payload.outcomeId);
      if (outcome) {
        state.undoHistory.push([...state.nodes]);
        outcome.label = action.payload.label;
      }
    },
    setOutcomeExpression(
      state,
      action: PayloadAction<{ nodeId: string; outcomeId: string; expression: string }>,
    ) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      const outcome = node?.outcomes?.find((o) => o.id === action.payload.outcomeId);
      if (outcome) {
        outcome.expression = action.payload.expression;
      }
    },
    toggleOutcomeEscalation(state, action: PayloadAction<{ nodeId: string; outcomeId: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      const outcome = node?.outcomes?.find((o) => o.id === action.payload.outcomeId);
      if (outcome) {
        state.undoHistory.push([...state.nodes]);
        outcome.isEscalated = !outcome.isEscalated;
      }
    },
    setNodeDisplayLabel(state, action: PayloadAction<{ id: string; displayLabel: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        node.displayLabel = action.payload.displayLabel || undefined;
      }
    },
    setNodeFieldValue(state, action: PayloadAction<{ id: string; fieldValue: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        node.fieldValue = action.payload.fieldValue;
      }
    },
    setNodeIconId(state, action: PayloadAction<{ id: string; iconId: string }>) {
      const node = state.nodes.find((n) => n.id === action.payload.id);
      if (node) {
        node.iconId = action.payload.iconId || undefined;
      }
    },
    setPanelFieldValue(
      state,
      action: PayloadAction<{ nodeId: string; fieldId: string; value: unknown }>,
    ) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      if (!node?.properties) return;
      for (const tab of node.properties) {
        for (const section of tab.sections) {
          const field = section.fields.find((f) => f.id === action.payload.fieldId);
          if (field) {
            field.value = action.payload.value;
            return;
          }
        }
      }
    },
    restorePanelTabValues(
      state,
      action: PayloadAction<{ nodeId: string; snapshot: Record<string, unknown> }>,
    ) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      if (!node?.properties) return;
      for (const tab of node.properties) {
        for (const section of tab.sections) {
          for (const field of section.fields) {
            if (field.id in action.payload.snapshot) {
              field.value = action.payload.snapshot[field.id];
            }
          }
        }
      }
    },
    // ── Blueprint structure lazy-load (Gap 3) ──────────────────────────────────
    /**
     * Loads the blueprint skeleton from GET /api/v1/blueprints/{id}/structure.
     * Nodes are stub entries: name + child_count + hitl_flag only.
     * Children are loaded lazily when the author expands a Step.
     */
    loadStructure(state, action: PayloadAction<BlueprintStructureResponse>) {
      const { blueprint_id, blueprint_name, blueprint_type, version_id, version, status, nodes } =
        action.payload;
      state.blueprintId = blueprint_id;
      state.versionId = version_id;
      state.blueprintName = blueprint_name;
      state.blueprintType = blueprint_type;
      state.version = version;
      state.status = status;
      state.nodes = nodes.map((dto) => ({
        id: dto.node_id,
        type: (dto.object_type_code.toLowerCase() as NodeType) ?? 'step',
        name: dto.node_name,
        parentId: dto.parent_node_id,
        order: dto.sequence_no,
        validationState: 'none' as const,
        childCount: dto.child_count,
        hitlFlag: dto.hitl_flag,
      }));
      state.loadedStepIds = [];
      state.selectedNodeId = null;
      state.undoHistory = [];
      state.hitlPendingCount = nodes.filter((n) => n.hitl_flag).length;
    },
    /**
     * Merges children loaded from GET /api/v1/canvas/steps/{id}/children
     * into the flat nodes array. Idempotent: existing children for this step
     * are replaced before the new ones are appended.
     */
    loadStepChildren(state, action: PayloadAction<{ stepId: string; children: CanvasNode[] }>) {
      const { stepId, children } = action.payload;
      // Remove any previously loaded children for this step (idempotent)
      const idsToRemove = new Set<string>();
      const collectDescendants = (parentId: string) => {
        state.nodes.forEach((n) => {
          if (n.parentId === parentId) {
            idsToRemove.add(n.id);
            collectDescendants(n.id);
          }
        });
      };
      collectDescendants(stepId);
      state.nodes = state.nodes.filter((n) => !idsToRemove.has(n.id));
      // Append the fresh children
      state.nodes.push(...children);
      // Mark this step as loaded
      if (!state.loadedStepIds.includes(stepId)) {
        state.loadedStepIds.push(stepId);
      }
      // Update HITL count
      state.hitlPendingCount = state.nodes.filter((n) => n.hitlFlag).length;
    },
    // ── Drop rules (Gap 4) ─────────────────────────────────────────────────────────
    /** Stores the server-fetched drop rule map and enables DnD. */
    setDropRules(state, action: PayloadAction<DropRuleMap>) {
      state.dropRulesMap = action.payload;
      state.dropRulesVersion = action.payload.rule_map_version;
      state.dropRulesAvailable = true;
    },
    /** Marks DnD as unavailable (Stage 2 server rule map fetch failed). Canvas stays viewable. */
    setDropRulesUnavailable(state) {
      state.dropRulesAvailable = false;
    },
    // ── Field enrichment (Gap 5) ───────────────────────────────────────────────────
    /**
     * Merges field enrichment data (validation rules, GXP flags, enum values)
     * into a field node's property panel values. Only triggered after the
     * author explicitly clicks a field or table-column node.
     */
    applyFieldEnrichment(
      state,
      action: PayloadAction<{ nodeId: string; enrichment: FieldEnrichmentResponse }>,
    ) {
      const node = state.nodes.find((n) => n.id === action.payload.nodeId);
      if (!node) return;
      const { enrichment } = action.payload;
      // Merge top-level fields that map directly to CanvasNode
      if (enrichment.is_required !== undefined) node.required = enrichment.is_required;
      // Merge into the property panel if it exists
      if (node.properties) {
        for (const tab of node.properties) {
          for (const section of tab.sections) {
            for (const field of section.fields) {
              // Match by propCode convention (DATA_TYPE, IS_REQUIRED, etc.)
              if (field.propCode === 'IS_REQUIRED') field.value = enrichment.is_required;
              if (field.propCode === 'IS_READ_ONLY' && enrichment.is_read_only !== undefined)
                field.value = enrichment.is_read_only;
              if (field.propCode === 'DEFAULT_VALUE' && enrichment.default_value !== undefined)
                field.value = enrichment.default_value;
              if (field.propCode === 'FIELD_DATA_TYPE') field.value = enrichment.field_data_type;
              if (field.propCode === 'PLACEHOLDER' && enrichment.placeholder !== undefined)
                field.value = enrichment.placeholder;
            }
          }
        }
      }
    },
    updateBlueprintStatus(
      state,
      action: PayloadAction<{ targetStatus: BlueprintStatus; lastModifiedAt: string }>,
    ) {
      const { targetStatus, lastModifiedAt } = action.payload;
      state.status = targetStatus;
      state.lastModified = lastModifiedAt;
      state.undoHistory = [];
      state.readonly = BlueprintReadonlyStatuses.has(targetStatus);
    },
  },
});

export const {
  addNode,
  addNodeAndEdit,
  addTableNodeWithDefaultColumn,
  clearPendingEditNodeId,
  deleteNode,
  renameNode,
  reorderNode,
  selectNode,
  toggleCollapse,
  setViewMode,
  setZoom,
  markSaved,
  undoLastAction,
  initNodes,
  loadCanvas,
  loadStructure,
  loadStepChildren,
  setDropRules,
  setDropRulesUnavailable,
  applyFieldEnrichment,
  updateFieldType,
  setNodeRequired,
  setNodeDescription,
  addDecisionOutcome,
  removeDecisionOutcome,
  updateDecisionOutcomeLabel,
  setOutcomeExpression,
  toggleOutcomeEscalation,
  setNodeDisplayLabel,
  setNodeFieldValue,
  setNodeIconId,
  setPanelFieldValue,
  restorePanelTabValues,
  updateBlueprintStatus,
} = blueprintStudioSlice.actions;

export default blueprintStudioSlice.reducer;
