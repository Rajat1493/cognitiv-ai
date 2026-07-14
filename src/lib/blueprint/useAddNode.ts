'use client';

import { useCallback } from 'react';
import { useAppDispatch } from '@/lib/store/hooks';
import {
  addNode,
  addNodeAndEdit,
  addTableNodeWithDefaultColumn,
  applyFieldEnrichment,
} from '@/lib/store/slices/blueprintStudioSlice';
import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import { env } from '@/lib/env';
import type { CanvasNode } from '@/types';
import type { FullPanelTab } from '@/types/blueprint/propertyPanel';
import type { PropertyPanelDefinitionDto } from '@/types/blueprint/propertyPanelDto';
import { mapPropertyPanelDefinition } from '@/lib/blueprint/propertyPanelMapper';
import { fetchFieldEnrichment } from '@/lib/api/canvas';

type NewNodePayload = Omit<CanvasNode, 'properties'>;

/**
 * Returns an async helper that fetches the property panel definition for the
 * node type, then dispatches addNode (default) or addNodeAndEdit (andEdit=true).
 *
 * For field and table nodes, also fires a lazy enrichment fetch
 * (GET /api/v1/fields/{id}/enrichment) after the node is dispatched.
 * Enrichment is never pre-fetched — only triggered when the author adds the node.
 */
export function useAddNode() {
  const dispatch = useAppDispatch();

  return useCallback(
    async (payload: NewNodePayload, andEdit = false) => {
      let properties: FullPanelTab[] | null = null;

      try {
        const { data } = await apiClient.get<FullPanelTab | FullPanelTab[]>(
          `/api/v1/property-panel/definition?objectTypeCode=${payload.type}`,
          { baseURL: PROXY_ROUTES.uiService },
        );
        properties = Array.isArray(data) ? data : [data];
      } catch (error) {
        console.error('[useAddNode] property panel definition fetch failed', error);
      }

      // Table nodes get a default "New" column so the header row is never empty
      if (payload.type === 'table' && !andEdit) {
        dispatch(
          addTableNodeWithDefaultColumn({
            table: { ...payload, properties },
            defaultColumn: {
              id: `node-field-${Date.now()}`,
              type: 'field',
              name: 'New',
              parentId: payload.id,
              order: 0,
              validationState: 'none',
            },
          }),
        );
      } else {
        dispatch((andEdit ? addNodeAndEdit : addNode)({ ...payload, properties }));
      }

      // Lazy enrichment for field and table nodes (Gap 5)
      if (
        (payload.type === 'field' || payload.type === 'table') &&
        env.NEXT_PUBLIC_CANVAS_ENABLED === 'true'
      ) {
        fetchFieldEnrichment(payload.id, '')
          .then((enrichment) => dispatch(applyFieldEnrichment({ nodeId: payload.id, enrichment })))
          .catch(() => {
            // Enrichment fetch failed — property panel values remain at defaults
          });
      }
    },
    [dispatch],
  );
}
