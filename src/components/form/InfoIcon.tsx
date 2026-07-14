'use client';

import { useState } from 'react';
import type React from 'react';
import { Information } from '@carbon/react/icons';
import styles from '@/styles/components/form/InfoIcon.module.scss';

interface Props {
  description: string;
}

export default function InfoIcon({ description }: Props) {
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);

  const showTip = (
    e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
  ) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ x: r.left + r.width / 2, y: r.top });
  };

  return (
    <>
      <button
        type="button"
        className={styles.btn}
        aria-label={description}
        onMouseEnter={showTip}
        onFocus={showTip}
        onMouseLeave={() => setTip(null)}
        onBlur={() => setTip(null)}
      >
        <Information size={14} />
      </button>
      {tip && (
        <div role="tooltip" className={styles.tooltip} style={{ left: tip.x, top: tip.y - 8 }}>
          {description}
        </div>
      )}
    </>
  );
}
