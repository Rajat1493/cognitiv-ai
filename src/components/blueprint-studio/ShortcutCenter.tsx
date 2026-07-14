'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Add, ChevronDown, ChevronUp } from '@carbon/react/icons';

import styles from '@/styles/components/blueprint-studio/ShortcutCenter.module.scss';

const SHORTCUTS: Array<{
  kbd: string;
  labelKey: 'shortcutSave' | 'shortcutCopy' | 'shortcutPaste' | 'shortcutFind';
}> = [
  { kbd: 'CMD + S', labelKey: 'shortcutSave' },
  { kbd: 'CMD + C', labelKey: 'shortcutCopy' },
  { kbd: 'CMD + V', labelKey: 'shortcutPaste' },
  { kbd: 'CMD + F', labelKey: 'shortcutFind' },
];

export default function ShortcutCenter() {
  const t = useTranslations('blueprintStudio');
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.wrapper}>
      {isOpen && (
        <div className={styles.panel}>
          {SHORTCUTS.map(({ kbd, labelKey }, index) => (
            <div key={kbd} className={`${styles.row}${index === 0 ? ` ${styles.rowFirst}` : ''}`}>
              {index > 0 && <div className={styles.divider} />}
              <span className={styles.kbd}>{kbd}</span>
              <span className={styles.rowLabel}>{t(labelKey)}</span>
            </div>
          ))}
          <div className={styles.addBtn}>
            <span>{t('shortcutAddShortcut')}</span>
            <Add size={16} />
          </div>
        </div>
      )}

      <div
        className={styles.chip}
        role="button"
        aria-expanded={isOpen}
        tabIndex={0}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
      >
        <span className={styles.chipLabel}>{t('shortcutCentre')}</span>
        {isOpen ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
      </div>
    </div>
  );
}
