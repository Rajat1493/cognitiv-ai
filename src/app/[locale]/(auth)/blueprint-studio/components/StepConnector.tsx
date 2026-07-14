'use client';

import { useDroppable } from '@dnd-kit/core';
import { ArrowDown, Add } from '@carbon/react/icons';
import { useTranslations } from 'next-intl';

import { useActiveDragType } from './DragStateContext';
import styles from './CanvasNode.module.scss';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface StepConnectorProps {
  /** ID of the Step node this connector trails from (used as part of droppable ID). */
  fromStepId: string;
}

// ---------------------------------------------------------------------------
// StepConnector
//
// Rendered between consecutive Step siblings to visualise STEP_FOLLOWS_STEP.
// When a Decision tile is being dragged it becomes an active drop zone, letting
// the user insert a Decision gateway between those two Steps.
// ---------------------------------------------------------------------------
export default function StepConnector({ fromStepId }: StepConnectorProps) {
  const t = useTranslations('blueprintStudio');

  const { setNodeRef, isOver } = useDroppable({
    id: `connector-${fromStepId}`,
    data: { connectorFromStepId: fromStepId },
  });

  const activeDragType = useActiveDragType();
  const isDecisionDrag = activeDragType === 'decision';

  return (
    <div
      ref={setNodeRef}
      className={`${styles.stepConnector} ${isDecisionDrag ? styles.stepConnectorDragActive : ''} ${
        isOver && isDecisionDrag ? styles.stepConnectorOver : ''
      }`}
      aria-label={t('stepConnectorAriaLabel')}
      role="separator"
    >
      {/* Vertical line */}
      <div className={styles.stepConnectorLine} />

      {/* Arrow / drop indicator */}
      <div
        className={`${styles.stepConnectorBadge} ${
          isOver && isDecisionDrag ? styles.stepConnectorBadgeOver : ''
        }`}
      >
        {isOver && isDecisionDrag ? (
          <>
            <Add size={12} />
            <span className={styles.stepConnectorLabel}>{t('stepConnectorDropHint')}</span>
          </>
        ) : (
          <ArrowDown size={12} />
        )}
      </div>

      {/* Bottom line segment */}
      <div className={styles.stepConnectorLine} />
    </div>
  );
}
