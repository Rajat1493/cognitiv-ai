'use client';

import { type ComponentType, useState, useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Select, SelectItem, InlineNotification } from '@carbon/react';
import {
  Add,
  Calendar,
  Checkmark,
  Close,
  CloudAuditing,
  Code,
  DocumentWordProcessor,
  Export,
  FitToScreen,
  Grid,
  Legend,
  Locked,
  Maximize,
  Minimize,
  NewTab,
  Save,
  SidePanelClose,
  SidePanelCloseFilled,
  SidePanelOpen,
  SidePanelOpenFilled,
  Template,
  Time,
  Unlocked,
  View,
  ZoomInArea,
  ZoomOutArea,
} from '@carbon/react/icons';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  pointerWithin,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';

import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import RoleGuard from '@/components/auth/RoleGuard';
import { Role } from '@/lib/auth';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  setViewMode,
  initNodes,
  undoLastAction,
  setZoom,
  loadCanvas,
  loadStructure,
  loadStepChildren,
  markSaved,
} from '@/lib/store/slices/blueprintStudioSlice';
import { useAddNode } from '@/lib/blueprint/useAddNode';
import { saveCanvas } from '@/lib/api/blueprint';
import type { SaveCanvasNodeRequest } from '@/lib/api/blueprint';
import { parseSchemaToCanvasNodes } from '@/lib/blueprint/schemaParser';
import { validateDropClientSide } from '@/lib/blueprint/hierarchyRules';
import { getBlueprintStructure } from '@/lib/api/blueprints';
import { fetchStepChildren } from '@/lib/api/canvas';
import type { NodeType } from '@/types';
import { BlueprintStatus } from '@/types/blueprint';
import { usePaletteData } from '@/lib/blueprint/usePaletteData';
import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import { env } from '@/lib/env';
import type { FullPanelTab } from '@/types/blueprint/propertyPanel';
import PaletteContent from './components/PaletteContent';
import type { PaletteItemData } from './components/PaletteContent';
import CanvasTree from './components/CanvasTree';
import CanvasDropTarget, { CANVAS_DROP_ID } from './components/CanvasDropTarget';
import { DragStateContext } from './components/DragStateContext';
import CanvasCodeEditor from './components/CanvasCodeEditor';
import { formatDate, formatTime } from '@/lib/utils/formatDate';
import CanvasBreadcrumbs from './components/CanvasBreadcrumbs';
import ActionsMenu from './components/ActionsMenu';
import styles from './page.module.scss';

import PropertyPanel from '@/components/blueprint-studio/PropertyPanel';
import ShortcutCenter from '@/components/blueprint-studio/ShortcutCenter';
import TransitionDialog from './components/TransitionDialog';

// =============================================================================
// Button HOC — icon buttons: text left + icon right; text buttons: text centered
// =============================================================================
type IconButtonProps = {
  children: React.ReactNode;
  icon?: ComponentType<{ size?: number }>;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
};

function IconButton({ children, icon: Icon, className, onClick, disabled }: IconButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.iconButton} ${className ?? ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className={styles.iconButtonText}>{children}</span>
      {Icon && (
        <span className={styles.iconButtonIcon}>
          <Icon size={16} />
        </span>
      )}
    </button>
  );
}

// =============================================================================
// Collapsed panel component
// =============================================================================
function CollapsedPanel({
  label,
  onExpand,
  className,
  icon: Icon = SidePanelOpen,
}: {
  label: string;
  onExpand: () => void;
  className?: string;
  icon?: ComponentType<{ size?: number }>;
}) {
  return (
    <div className={`${styles.collapsedPanel} ${className ?? ''}`}>
      <button
        type="button"
        className={styles.collapsedExpandBtn}
        onClick={onExpand}
        aria-label={`Expand ${label.toLowerCase()}`}
      >
        <Icon size={16} />
      </button>
      <div className={styles.collapsedDivider} />
      <div className={styles.collapsedTextWrap}>
        <span className={styles.collapsedLabel}>{label}</span>
      </div>
    </div>
  );
}

// =============================================================================
// Helpers
// =============================================================================

/** Flattens a node's property panel tabs into the wire-format object expected by the API. */
function serializeNodeProperties(
  tabs: FullPanelTab[] | null | undefined,
): Record<string, Record<string, unknown>> | undefined {
  if (!tabs?.length) return undefined;
  const result: Record<string, Record<string, unknown>> = {};
  for (const tab of tabs) {
    const tabFields: Record<string, unknown> = {};
    for (const section of tab.sections) {
      for (const field of section.fields) {
        tabFields[field.id] = field;
      }
    }
    if (Object.keys(tabFields).length > 0) {
      result[tab.id] = tabFields;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

/** Resolves the canvas drop-target node ID from a droppable container ID string. */
function resolveDropTargetId(overId: string): string | null {
  if (overId === CANVAS_DROP_ID) return null;
  if (overId.startsWith('field-zone-')) return overId.replace('field-zone-', '');
  if (overId.startsWith('step-zone-')) return overId.replace('step-zone-', '');
  return overId.replace(/^droppable-/, '');
}

// Valid node types that can be dragged from the palette onto the canvas.
const ALL_NODE_TYPES: NodeType[] = [
  'blueprint',
  'step',
  'section',
  'field',
  'field_group',
  'table',
  'instruction',
  'fragment',
  'decision',
];

// =============================================================================
// Page
// =============================================================================
export default function BlueprintStudioPage() {
  const t = useTranslations('blueprintStudio');
  const dispatch = useAppDispatch();
  const viewMode = useAppSelector((state) => state.blueprintStudio.viewMode);
  const nodes = useAppSelector((state) => state.blueprintStudio.nodes);
  const selectedNodeId = useAppSelector((state) => state.blueprintStudio.selectedNodeId);
  const lastModified = useAppSelector((state) => state.blueprintStudio.lastModified);
  const uploadedFiles = useAppSelector((state) => state.uploadedFiles.files);
  const dropRulesMap = useAppSelector((state) => state.blueprintStudio.dropRulesMap);
  // TODO: restore when canvas/Redis Stage 2 (server depth check) is implemented:
  // const dropRulesAvailable = useAppSelector((state) => state.blueprintStudio.dropRulesAvailable);
  // const dropRulesVersion = useAppSelector((state) => state.blueprintStudio.dropRulesVersion);
  const loadedStepIds = useAppSelector((state) => state.blueprintStudio.loadedStepIds);
  const blueprintStatus = useAppSelector((state) => state.blueprintStudio.status);
  const readonly = useAppSelector((state) => state.blueprintStudio.readonly);
  const addNodeWithProperties = useAddNode();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const runId = searchParams.get('runId');
  const documentId = searchParams.get('documentId');
  const blueprintId = searchParams.get('blueprintId');
  const versionId = searchParams.get('versionId');
  const domainKeyIdParam = searchParams.get('domainKeyId');
  const [isSaving, setIsSaving] = useState(false);
  const [paletteExpanded, setPaletteExpanded] = useState(true);
  const [propertiesExpanded, setPropertiesExpanded] = useState(true);
  const [selectedDomainKeyId, setSelectedDomainKeyId] = useState(domainKeyIdParam ?? '');
  const [activeDragItem, setActiveDragItem] = useState<PaletteItemData | null>(null);
  const [transitioningTo, setTransitioningTo] = useState<BlueprintStatus | null>(null);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const rootNode = nodes.find((n) => n.type === 'blueprint');
      const mappedNodes: SaveCanvasNodeRequest[] = nodes.map((n) => {
        const properties = serializeNodeProperties(n.properties);
        return {
          structureNodeId: n.id,
          parentNodeId: n.parentId,
          nodeName: n.name,
          nodeType: n.type,
          sequenceNo: n.order,
          contentText: n.description,
          active: true,
          required: n.required,
          // New fields from updated CanvasNode shape (Gap 14)
          ontologyId: n.ontologyId,
          currentDepth: n.currentDepth,
          hitlFlag: n.hitlFlag,
          fragmentId: n.fragmentId,
          properties,
        };
      });
      const result = await saveCanvas({
        blueprintId,
        versionId,
        blueprintName: rootNode?.name ?? 'Untitled',
        blueprintType: 'STANDARD',
        status: BlueprintStatus.Draft,
        nodes: mappedNodes,
        parameters: [],
      });
      dispatch(markSaved());
      const params = new URLSearchParams(searchParams.toString());
      params.set('blueprintId', result.blueprintId);
      params.set('versionId', result.versionId);
      if (selectedDomainKeyId) {
        params.set('domainKeyId', selectedDomainKeyId);
      }
      router.replace(`${pathname}?${params.toString()}`);
    } finally {
      setIsSaving(false);
    }
  }, [
    nodes,
    blueprintId,
    versionId,
    selectedDomainKeyId,
    searchParams,
    pathname,
    router,
    dispatch,
  ]);

  // Fetch domains from ontology service
  const { domains, objectTypeSchemas } = usePaletteData(selectedDomainKeyId);
  const selectedDomainObj = domains.find((d) => d.domainKeyId === selectedDomainKeyId);
  const selectedDomain = selectedDomainObj?.name ?? selectedDomainObj?.code ?? '';
  const isPalettePopulated = objectTypeSchemas.length > 0;
  const hasCanvasContent = nodes.length > 0;

  // ── Zoom & fullscreen state ───────────────────────────────────────────────
  const zoom = useAppSelector((state) => state.blueprintStudio.zoom);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Canvas DOM refs
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const canvasScrollableRef = useRef<HTMLDivElement>(null);
  const canvasContentRef = useRef<HTMLDivElement>(null);

  // Keep a stable ref to zoom for use inside event handlers (avoids re-registering listeners)
  const zoomRef = useRef(zoom);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const ZOOM_STEP = 0.1;
  const ZOOM_MIN = 0.25;
  const ZOOM_MAX = 2;

  const handleZoomIn = useCallback(() => {
    dispatch(setZoom(Math.min(ZOOM_MAX, parseFloat((zoomRef.current + ZOOM_STEP).toFixed(1)))));
  }, [dispatch]);

  const handleZoomOut = useCallback(() => {
    dispatch(setZoom(Math.max(ZOOM_MIN, parseFloat((zoomRef.current - ZOOM_STEP).toFixed(1)))));
  }, [dispatch]);

  const handleFitToScreen = useCallback(() => {
    dispatch(setZoom(1));
  }, [dispatch]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      canvasWrapRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, []);

  // ── Sync fullscreen state ─────────────────────────────────────────────────
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // ── Ctrl/Cmd + scroll wheel zoom ──────────────────────────────────────────
  useEffect(() => {
    const el = canvasScrollableRef.current;
    if (!el) return undefined;
    const handleWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.deltaY < 0) {
        dispatch(setZoom(Math.min(ZOOM_MAX, parseFloat((zoomRef.current + ZOOM_STEP).toFixed(1)))));
      } else {
        dispatch(setZoom(Math.max(ZOOM_MIN, parseFloat((zoomRef.current - ZOOM_STEP).toFixed(1)))));
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [dispatch]);

  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    setActiveDragItem(active.data.current as PaletteItemData);
  }, []);

  const handleDragEnd = useCallback(
    async ({ active, over }: DragEndEvent) => {
      setActiveDragItem(null);
      if (!over) return;

      const item = active.data.current as PaletteItemData;
      const draggedType: NodeType = ALL_NODE_TYPES.includes(item.type as NodeType)
        ? (item.type as NodeType)
        : 'field';

      // ── Connector drop: Decision placed between two Steps (STEP_FOLLOWS_STEP) ──
      const overId = String(over.id);
      if (overId.startsWith('connector-')) {
        if (draggedType !== 'decision') return;
        const fromStepId = overId.replace('connector-', '');
        const fromStep = nodes.find((n) => n.id === fromStepId);
        if (!fromStep) return;
        await addNodeWithProperties({
          id: `node-decision-${Date.now()}`,
          type: 'decision',
          name: '',
          parentId: fromStep.parentId,
          // Insert immediately after fromStep by using a fractional order
          order: fromStep.order + 0.5,
          validationState: 'none',
          outcomes: [
            { id: `outcome-pass-${Date.now()}`, label: 'Pass', kind: 'pass', displayOrder: 1 },
            { id: `outcome-fail-${Date.now()}`, label: 'Fail', kind: 'fail', displayOrder: 2 },
          ],
        });
        return;
      }

      // ── Standard node drop onto canvas node, root drop zone, or field-zone ──
      const targetNodeId = resolveDropTargetId(overId);

      // ── Stage 1: client-side type check against the static hierarchy rule map ──
      const targetNode = nodes.find((n) => n.id === targetNodeId);
      const targetType = targetNode?.type ?? null;
      const hasBlueprintOnCanvas = nodes.some((n) => n.type === 'blueprint');

      const { valid } = validateDropClientSide(draggedType, targetType, dropRulesMap, {
        hasBlueprintOnCanvas,
      });
      if (!valid) return;

      // TODO: Stage 2 — server-side depth check via POST /api/v1/canvas/validate-drop
      // pending canvas/Redis service implementation.

      const parentId = targetNodeId;
      const siblings = nodes.filter((n) => n.parentId === parentId);
      const nodeId = `node-${draggedType}-${Date.now()}`;

      await addNodeWithProperties({
        id: nodeId,
        type: draggedType,
        name: item.name,
        parentId,
        order: siblings.length,
        validationState: 'none',
      });
    },

    [addNodeWithProperties, nodes, dropRulesMap],
  );

  const handleDragCancel = useCallback(() => {
    setActiveDragItem(null);
  }, []);

  useEffect(() => {
    if (!runId && !documentId) return;
    const file = runId
      ? uploadedFiles.find((f) => f.schemaRunId === runId)
      : uploadedFiles.find((f) => f.documentId === documentId);
    if (file?.schemaOutput) {
      dispatch(initNodes(parseSchemaToCanvasNodes(file.schemaOutput)));
    }
  }, [runId, documentId, uploadedFiles, dispatch]);

  // ── Expand callback for Step nodes: lazy-load children from canvas service ─
  const handleStepExpand = useCallback(
    async (stepId: string) => {
      if (loadedStepIds.includes(stepId) || env.NEXT_PUBLIC_CANVAS_ENABLED !== 'true') return;
      try {
        const response = await fetchStepChildren(stepId, '');
        const children = response.children.map((dto) => ({
          id: dto.node_id,
          type: dto.object_type_code.toLowerCase() as NodeType,
          name: dto.node_name,
          parentId: dto.parent_node_id,
          order: dto.display_order,
          validationState: 'none' as const,
          currentDepth: dto.current_depth,
          hitlFlag: dto.hitl_flag,
          ontologyId: dto.ontology_id,
          triggersDecision: dto.triggers_decision,
          decisionRef: dto.decision_ref,
          fragmentId: dto.fragment_id,
          resolved: dto.resolved,
          superseded: dto.superseded,
        }));
        dispatch(loadStepChildren({ stepId, children }));
      } catch {
        // Step expand failed — children remain unloaded; user can retry by re-expanding
      }
    },
    [loadedStepIds, dispatch],
  );

  // ── Load blueprint structure from URL params (Gap 6) ───────────────────────
  useEffect(() => {
    if (!blueprintId || !versionId) return;
    getBlueprintStructure(blueprintId, versionId, '')
      .then((structure) => dispatch(loadStructure(structure)))
      .catch(() => {
        // Fall back to legacy full canvas load if structure endpoint is unavailable
        apiClient
          .get(
            `/v1/blueprints/${encodeURIComponent(blueprintId)}/versions/${encodeURIComponent(versionId)}/canvas`,
            { baseURL: PROXY_ROUTES.blueprint },
          )
          .then((res) => dispatch(loadCanvas(res.data)))
          .catch(() => {});
      });
  }, [blueprintId, versionId, dispatch]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA';

      // Ctrl/Cmd+Z — undo (skip when typing)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        if (isEditing) return;
        e.preventDefault();
        dispatch(undoLastAction());
        return;
      }

      // Skip zoom shortcuts when typing
      if (isEditing) return;

      // +/= → zoom in, - → zoom out, 0 → reset (with or without Ctrl/Cmd)
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        dispatch(setZoom(Math.min(ZOOM_MAX, parseFloat((zoomRef.current + ZOOM_STEP).toFixed(1)))));
      } else if (e.key === '-') {
        e.preventDefault();
        dispatch(setZoom(Math.max(ZOOM_MIN, parseFloat((zoomRef.current - ZOOM_STEP).toFixed(1)))));
      } else if (e.key === '0') {
        e.preventDefault();
        dispatch(setZoom(1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch]);

  const handleSubmitForReview = () => {
    // TODO - Pre-gate checks will be added as a follow up task
    // Clicking Submit for Review must trigger the pre-submit gate checks:
    // Zero blocking validation errors (E-Series)
    // Completeness check (at least one Step → Section → Parameter)
    // All required workflow stage configured.

    setTransitioningTo(BlueprintStatus.PendingReview);
  };

  return (
    <RoleGuard allowedRoles={[Role.ADMIN, Role.AUTHOR]}>
      <DndContext
        collisionDetection={(args) => {
          const pointer = pointerWithin(args);
          return pointer.length > 0 ? pointer : closestCenter(args);
        }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <DragStateContext.Provider value={(activeDragItem?.type as NodeType | null) ?? null}>
          <div className={styles.page}>
            {/* ── 1. Top Header Row ── */}
            <div className={styles.headerRow}>
              <h1 className={styles.pageTitle}>{t('title')}</h1>
            </div>

            {/* ── 2. Controls Row ── */}
            <div className={styles.controlsRow}>
              <div className={styles.controlsLeft}>
                <span className={styles.domainLabel}>{t('chooseDomain')}</span>
                <Select
                  id="blueprint-domain"
                  labelText={t('chooseDomain')}
                  hideLabel
                  className={styles.domainSelect}
                  value={selectedDomainKeyId}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setSelectedDomainKeyId(e.target.value)
                  }
                >
                  <SelectItem value="" text={t('chooseDomain')} />
                  {domains.map((d) => (
                    <SelectItem
                      key={d.domainKeyId}
                      value={d.domainKeyId ?? ''}
                      text={d.name ?? d.code ?? ''}
                    />
                  ))}
                </Select>
              </div>
              {hasCanvasContent && (
                <div className={styles.controlsRight}>
                  <ActionsMenu
                    label={t('actions')}
                    groups={[
                      [
                        { label: t('checkIn'), icon: Locked, onClick: () => {} },
                        { label: t('checkOut'), icon: Unlocked, onClick: () => {} },
                        { label: t('undoCheckOut'), icon: View, onClick: () => {} },
                      ],
                      [
                        { label: t('newDraft'), icon: NewTab, onClick: () => {} },
                        {
                          label: t('submitForReview'),
                          icon: DocumentWordProcessor,
                          onClick: handleSubmitForReview,
                          hidden:
                            !blueprintId || !versionId || blueprintStatus !== BlueprintStatus.Draft,
                        },
                        {
                          label: t('cancel'),
                          icon: Close,
                          onClick: () => setTransitioningTo(BlueprintStatus.Canceled),
                          hidden:
                            !blueprintId || !versionId || blueprintStatus !== BlueprintStatus.Draft,
                        },
                      ],
                      [
                        { label: t('preview'), icon: View, onClick: () => {} },
                        { label: t('auditTrail'), icon: CloudAuditing, onClick: () => {} },
                        { label: t('export'), icon: Export, onClick: () => {}, hasSubmenu: true },
                      ],
                    ]}
                  />
                  {!readonly && (
                    <IconButton
                      icon={Save}
                      className={styles.primaryBtn}
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      {t('save')}
                    </IconButton>
                  )}
                </div>
              )}
            </div>

            {/* ── 3. Body (3 columns) ── */}
            <div className={styles.body}>
              {/* Left: Palette Panel */}
              {paletteExpanded ? (
                <div className={styles.paletteExpanded}>
                  <div className={styles.panelHeader}>
                    <span className={styles.panelTitle}>{t('palette')}</span>
                    <button
                      type="button"
                      className={styles.collapseBtn}
                      onClick={() => setPaletteExpanded(false)}
                      aria-label={t('ariaCollapsePalette')}
                    >
                      <SidePanelCloseFilled size={16} />
                    </button>
                  </div>
                  <PaletteContent
                    selectedDomain={selectedDomain}
                    selectedDomainKeyId={selectedDomainKeyId}
                  />
                </div>
              ) : (
                <CollapsedPanel label={t('palette')} onExpand={() => setPaletteExpanded(true)} />
              )}

              {/* Center: Canvas */}
              <div className={styles.canvas} ref={canvasWrapRef}>
                <div className={styles.canvasToolbar}>
                  <div className={styles.canvasToolbarLeft}>
                    <span className={styles.panelTitle}>{t('canvas')}</span>
                  </div>
                  <div className={styles.canvasToolbarRight}>
                    {/* Grid/Code toggle */}
                    <div className={styles.viewToggle}>
                      <button
                        type="button"
                        className={`${styles.toggleBtn} ${viewMode === 'visual' ? styles.toggleBtnActive : ''}`}
                        onClick={() => dispatch(setViewMode('visual'))}
                        aria-label={t('ariaGridView')}
                      >
                        <Grid size={16} />
                      </button>
                      <button
                        type="button"
                        className={`${styles.toggleBtn} ${viewMode === 'code' ? styles.toggleBtnActive : ''}`}
                        onClick={() => dispatch(setViewMode('code'))}
                        aria-label={t('ariaCodeView')}
                      >
                        <Code size={16} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className={styles.toolbarIconBtn}
                      onClick={handleFitToScreen}
                      aria-label={t('ariaFitToScreen')}
                    >
                      <FitToScreen size={16} />
                    </button>
                    <button
                      type="button"
                      className={styles.toolbarIconBtn}
                      onClick={handleZoomOut}
                      aria-label={t('ariaZoomOut')}
                    >
                      <ZoomOutArea size={16} />
                    </button>
                    <button
                      type="button"
                      className={`${styles.zoomLabel} ${styles.zoomLabelBtn}`}
                      onClick={handleFitToScreen}
                      aria-label={t('ariaResetZoom')}
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      className={styles.toolbarIconBtn}
                      onClick={handleZoomIn}
                      aria-label={t('ariaZoomIn')}
                    >
                      <ZoomInArea size={16} />
                    </button>
                    <button
                      type="button"
                      className={styles.toolbarIconBtn}
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? t('ariaExitFullscreen') : t('ariaFullscreen')}
                    >
                      {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                    </button>
                    <IconButton icon={Checkmark} className={styles.validateBtn}>
                      {t('validate')}
                    </IconButton>
                    <IconButton icon={Template} className={styles.outlineBtn}>
                      {t('templates')}
                    </IconButton>
                  </div>
                </div>
                {/* Gap 12: live canvas breadcrumbs above the scroll area */}
                {selectedNodeId && <CanvasBreadcrumbs />}
                <div className={styles.canvasScrollable} ref={canvasScrollableRef}>
                  {/* TODO: restore DnD unavailable banner when canvas/Redis service is back online */}
                  {/* {env.NEXT_PUBLIC_CANVAS_SERVICE_URL && !dropRulesAvailable && (
                    <InlineNotification
                      kind="warning"
                      title="Drag-and-drop unavailable."
                      subtitle="Reload to retry."
                      hideCloseButton
                      lowContrast
                    />
                  )} */}
                  {viewMode === 'code' ? (
                    <CanvasCodeEditor />
                  ) : (
                    <>
                      {/* CSS zoom scales layout + visual size, giving correct scroll behaviour */}
                      <div
                        className={styles.canvasZoomedContent}
                        ref={canvasContentRef}
                        style={{ zoom } as React.CSSProperties}
                      >
                        <CanvasDropTarget>
                          {nodes.length > 0 ? (
                            <CanvasTree onStepExpand={handleStepExpand} />
                          ) : (
                            <div className={styles.dropZone}>
                              <Add size={24} className={styles.dropIcon} />
                              <span className={styles.dropText}>{t('dropZoneHint')}</span>
                            </div>
                          )}
                        </CanvasDropTarget>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right: Properties Panel */}
              <div
                className={styles.propertiesExpanded}
                style={propertiesExpanded ? undefined : { display: 'none' }}
              >
                <div className={styles.panelHeader}>
                  <span className={styles.panelTitle}>Properties</span>
                  <button
                    type="button"
                    className={styles.collapseBtn}
                    onClick={() => setPropertiesExpanded(false)}
                    aria-label="Collapse properties"
                  >
                    <SidePanelOpenFilled size={16} />
                  </button>
                </div>
                <PropertyPanel selectedNodeId={selectedNodeId} />
              </div>
              {!propertiesExpanded && (
                <CollapsedPanel
                  label="Properties"
                  onExpand={() => setPropertiesExpanded(true)}
                  icon={SidePanelClose}
                />
              )}
            </div>

            {/* ── 4. Status Bar ── */}
            <div className={styles.statusBar}>
              <ShortcutCenter />
              {isPalettePopulated && (
                <div className={styles.statusChip}>
                  <Legend size={16} />
                  <span className={styles.statusChipLabel}>{t('legend')}</span>
                  <span className={styles.legendDot} style={{ background: '#ff832b' }} />
                  <span className={styles.legendText}>{t('nodeTypeStep')}</span>
                  <span className={styles.legendDot} style={{ background: '#198038' }} />
                  <span className={styles.legendText}>{t('nodeTypeSection')}</span>
                  <span className={styles.legendDot} style={{ background: '#8a3ffc' }} />
                  <span className={styles.legendText}>{t('nodeTypeField')}</span>
                  <span className={styles.legendDot} style={{ background: '#94a3b8' }} />
                  <span className={styles.legendText}>{t('nodeTypeFieldGroup')}</span>
                  <span className={styles.legendDot} style={{ background: '#007d79' }} />
                  <span className={styles.legendText}>{t('nodeTypeTable')}</span>
                  <span className={styles.legendDot} style={{ background: '#034666' }} />
                  <span className={styles.legendText}>{t('nodeTypeInstruction')}</span>
                  <span className={styles.legendDot} style={{ background: '#c72ead' }} />
                  <span className={styles.legendText}>{t('nodeTypeFragment')}</span>
                  <span className={styles.legendDot} style={{ background: '#b57a00' }} />
                  <span className={styles.legendText}>{t('nodeTypeDecision')}</span>
                </div>
              )}
              {hasCanvasContent && (
                <div className={styles.lastModifiedChip}>
                  <span className={styles.lastModifiedLabel}>{t('lastModified')}</span>
                  <Calendar size={16} />
                  <span className={styles.lastModifiedValue}>{formatDate(lastModified)}</span>
                  <Time size={16} />
                  <span className={styles.lastModifiedValue}>{formatTime(lastModified)}</span>
                </div>
              )}
            </div>
          </div>
        </DragStateContext.Provider>

        {/* DragOverlay — ghost tile that follows the cursor while dragging */}
        <DragOverlay dropAnimation={null}>
          {activeDragItem && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                height: 48,
                padding: '4px 16px',
                background: 'var(--bhrigu-white)',
                border: '1px solid var(--bhrigu-grey-00)',
                borderRadius: 12,
                boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                cursor: 'grabbing',
                opacity: 0.9,
                minWidth: 160,
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: activeDragItem.color,
                  flexShrink: 0,
                }}
              />
              <span
                style={{ fontSize: 14, fontWeight: 500, color: '#2d2d2d', whiteSpace: 'nowrap' }}
              >
                {activeDragItem.name}
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {transitioningTo && (
        <TransitionDialog target={transitioningTo} onClose={() => setTransitioningTo(null)} />
      )}
    </RoleGuard>
  );
}
