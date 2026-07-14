'use client';

import { Add } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';
import { useDroppable } from '@dnd-kit/core';

import { useActiveDragType } from './DragStateContext';
import styles from './FieldDropZone.module.scss';

interface FieldDropZoneProps {
  sectionId: string;
}

export default function FieldDropZone({ sectionId }: FieldDropZoneProps) {
  const t = useTranslations('blueprintStudio');
  const { setNodeRef, isOver } = useDroppable({
    id: `field-zone-${sectionId}`,
    data: { nodeId: sectionId },
  });
  const activeDragType = useActiveDragType();
  const isSectionValidDrag =
    activeDragType !== null &&
    (['field', 'field_group', 'table', 'section', 'instruction'] as const).includes(
      activeDragType as 'field' | 'field_group' | 'table' | 'section' | 'instruction',
    );

  return (
    <div
      ref={setNodeRef}
      className={`${styles.fieldDropZone} ${isOver ? styles.fieldDropZoneOver : ''} ${
        isSectionValidDrag && !isOver ? styles.fieldDropZoneActive : ''
      }`}
      aria-label={t('fieldDropZoneAriaLabel')}
      role="region"
    >
      <Add size={14} />
      <span>{t('dropZoneSection')}</span>
    </div>
  );
}
