'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslations } from 'next-intl';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  renameNode,
  deleteNode,
  clearPendingEditNodeId,
} from '@/lib/store/slices/blueprintStudioSlice';
import type { CanvasNode } from '@/types';

export interface UseNodeRenameResult {
  isRenaming: boolean;
  renameValue: string;
  renameError: string;
  renameInputRef: React.RefObject<HTMLInputElement | null>;
  setRenameValue: (value: string) => void;
  setRenameError: (error: string) => void;
  startRename: () => void;
  commitRename: () => void;
  cancelRename: () => void;
  handleDelete: (e: React.MouseEvent) => void;
}

/**
 * Encapsulates all inline-rename state and the pending-edit auto-focus trigger
 * that is shared between CanvasNodeCard and TableNodeCard.
 */
export function useNodeRename(node: CanvasNode, readonly: boolean): UseNodeRenameResult {
  const dispatch = useAppDispatch();
  const t = useTranslations('blueprintStudio');

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(node.name);
  const [renameError, setRenameError] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  // Keep renameValue in sync with node.name when not actively editing
  useEffect(() => {
    if (!isRenaming) setRenameValue(node.name);
  }, [node.name, isRenaming]);

  // Auto-focus and select when rename starts
  useEffect(() => {
    if (isRenaming) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [isRenaming]);

  const startRename = useCallback(() => {
    if (readonly) return;
    setRenameValue(node.name);
    setRenameError('');
    setIsRenaming(true);
  }, [node.name, readonly]);

  const commitRename = useCallback(() => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError(t('nodeInlineEditError'));
      return;
    }
    dispatch(renameNode({ id: node.id, name: trimmed }));
    setIsRenaming(false);
    setRenameError('');
  }, [renameValue, dispatch, node.id, t]);

  const cancelRename = useCallback(() => {
    setIsRenaming(false);
    setRenameError('');
  }, []);

  // Auto-enter rename when the node was just created via an inline shortcut
  const pendingEditNodeId = useAppSelector((s) => s.blueprintStudio.pendingEditNodeId);
  useEffect(() => {
    if (pendingEditNodeId === node.id) {
      dispatch(clearPendingEditNodeId());
      startRename();
    }
  }, [pendingEditNodeId, node.id, dispatch, startRename]);

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      dispatch(deleteNode(node.id));
    },
    [dispatch, node.id],
  );

  return {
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
  };
}
