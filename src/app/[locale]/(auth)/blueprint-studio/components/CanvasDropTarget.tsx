'use client';

import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useAppDispatch } from '@/lib/store/hooks';
import { selectNode } from '@/lib/store/slices/blueprintStudioSlice';

import styles from '../page.module.scss';

export const CANVAS_DROP_ID = 'canvas-drop-zone';

interface CanvasDropTargetProps {
  children: ReactNode;
}

/**
 * Wraps the canvas body and registers it as a @dnd-kit droppable target.
 * Must be rendered *inside* a DndContext.
 */
export default function CanvasDropTarget({ children }: CanvasDropTargetProps) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROP_ID });
  const dispatch = useAppDispatch();

  return (
    <div
      ref={setNodeRef}
      className={`${styles.canvasBody} ${isOver ? styles.canvasBodyOver : ''}`}
      onClick={() => dispatch(selectNode(null))}
      role="presentation"
    >
      {children}
    </div>
  );
}
