'use client';

import { createContext, useContext } from 'react';
import type { NodeType } from '@/types';

/**
 * Provides the NodeType of the item currently being dragged from the palette,
 * or null when no drag is in progress.
 *
 * Consumed by CanvasNode to compute drop validity without prop-drilling.
 * Must be rendered inside the DndContext in page.tsx.
 */
export const DragStateContext = createContext<NodeType | null>(null);

export function useActiveDragType(): NodeType | null {
  return useContext(DragStateContext);
}
