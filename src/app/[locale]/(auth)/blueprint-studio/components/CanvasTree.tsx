'use client';

import { useTranslations } from 'next-intl';
import { useAppSelector } from '@/lib/store/hooks';
import styles from './CanvasTree.module.scss';
import CanvasNodeCard from './CanvasNode';

// ---------------------------------------------------------------------------
// Public component
// ---------------------------------------------------------------------------
interface CanvasTreeProps {
  /** Called when the author expands a Step node — triggers lazy child loading. */
  onStepExpand?: (stepId: string) => void;
}

export default function CanvasTree({ onStepExpand }: CanvasTreeProps) {
  const t = useTranslations('blueprintStudio');
  const nodes = useAppSelector((s) => s.blueprintStudio.nodes);

  const roots = nodes.filter((n) => n.parentId === null).sort((a, b) => a.order - b.order);

  if (roots.length === 0) return null;

  return (
    <div className={styles.tree} role="tree" aria-label={t('ariaCanvasNodes')}>
      {roots.map((root) => (
        <CanvasNodeCard
          key={root.id}
          node={root}
          allNodes={nodes}
          depth={0}
          onStepExpand={onStepExpand}
        />
      ))}
    </div>
  );
}
