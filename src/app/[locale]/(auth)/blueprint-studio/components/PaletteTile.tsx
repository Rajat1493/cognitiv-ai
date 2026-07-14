'use client';

import type { ComponentType } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  Category,
  DecisionNode,
  Draggable,
  Fragments,
  Information,
  Layers,
  ListChecked,
  Table,
  TableOfContents,
  TextCreation,
} from '@carbon/react/icons';

import type { PaletteItemData } from './PaletteContent';
import styles from './PaletteContent.module.scss';

// ---------------------------------------------------------------------------
// Icon mapping — one per canonical NodeType
// ---------------------------------------------------------------------------
const NODE_ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  blueprint: Layers,
  step: ListChecked,
  section: TableOfContents,
  field: TextCreation,
  field_group: Category,
  table: Table,
  instruction: Information,
  fragment: Fragments,
  decision: DecisionNode,
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface PaletteTileProps {
  item: PaletteItemData;
  /** When true, the tile is greyed out and cannot be dragged */
  disabled?: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function PaletteTile({ item, disabled = false }: PaletteTileProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    data: item,
  });

  const transformStyle = transform ? CSS.Translate.toString(transform) : undefined;
  const Icon = NODE_ICONS[item.type];

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: transformStyle,
        opacity: disabled ? 0.45 : isDragging ? 0.4 : undefined,
        cursor: disabled ? 'not-allowed' : undefined,
        pointerEvents: disabled ? 'none' : undefined,
      }}
      className={`${styles.paletteItem} ${isDragging ? styles.paletteItemDragging : ''} ${
        disabled ? styles.paletteItemDisabled : ''
      }`}
      {...(disabled ? {} : listeners)}
      {...attributes}
      aria-disabled={disabled || undefined}
    >
      <div className={styles.itemInfo}>
        <span className={styles.itemSwatch} style={{ backgroundColor: item.color }} />
        {Icon && <Icon size={16} className={styles.itemIcon} />}
        <span className={styles.itemName}>{item.name}</span>
      </div>
      <Draggable size={16} className={styles.dragHandle} />
    </div>
  );
}
