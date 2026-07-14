import React, { ReactNode, useState, useRef, useEffect } from 'react';
import { OverflowMenuVertical } from '@carbon/react/icons';
import styles from './EquipmentAccordion.module.scss';

interface EquipmentAccordionProps {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  depth?: number;
  defaultExpanded?: boolean;
  active?: boolean;
  trailingAction?: ReactNode;
  onClick?: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDisable?: () => void;
  onVersionHistory?: () => void;
  isActive?: boolean;
}

const EquipmentAccordion: React.FC<EquipmentAccordionProps> = ({
  title,
  subtitle,
  children,
  depth = 0,
  defaultExpanded = false,
  active = false,
  trailingAction,
  onClick,
  onEdit,
  onDuplicate,
  onDisable,
  onVersionHistory,
  isActive = true,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const hasChildren = React.Children.count(children) > 0;

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  const handleToggle = () => {
    if (hasChildren) {
      setExpanded((prev) => !prev);
    }
    onClick?.();
  };

  return (
    <div
      className={styles.wrapper}
      style={{ ['--depth' as string]: depth } as React.CSSProperties}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={`${styles.item} ${active ? styles.active : ''}`}
        onClick={handleToggle}
        role="button"
        tabIndex={0}
      >
        <div className={styles.left}>
          <span
            className={`${styles.chevron} ${
              expanded ? styles.chevronOpen : ''
            } ${!hasChildren ? styles.chevronPlaceholder : ''}`}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path
                d="M3 2L7 5L3 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>

          <div className={styles.content}>
            <div className={styles.title}>{title}</div>
            {/* {subtitle && <div className={styles.subtitle}>{subtitle}</div>} */}
          </div>
        </div>

        {trailingAction && <div className={styles.trailing}>{trailingAction}</div>}
        {(onEdit || onDuplicate || onDisable || onVersionHistory) && (
          <div
            ref={menuRef}
            className={styles.menuWrapper}
            style={{ visibility: hovered || active || menuOpen ? 'visible' : 'hidden' }}
          >
            <button
              type="button"
              className={styles.menuTrigger}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              aria-label="Actions"
              aria-expanded={menuOpen}
            >
              <OverflowMenuVertical size={16} />
            </button>
            {menuOpen && (
              <div className={styles.menuDropdown}>
                {onEdit && (
                  <button
                    type="button"
                    className={styles.menuItem}
                    onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onEdit(); }}
                  >
                    Edit class
                  </button>
                )}
                {onDuplicate && (
                  <button
                    type="button"
                    className={styles.menuItem}
                    onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDuplicate(); }}
                  >
                    Duplicate class
                  </button>
                )}
                {onVersionHistory && (
                  <button
                    type="button"
                    className={styles.menuItem}
                    onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onVersionHistory(); }}
                  >
                    Version history
                  </button>
                )}
                {onDisable && (
                  <button
                    type="button"
                    className={`${styles.menuItem} ${styles.menuItemDivider}`}
                    onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDisable(); }}
                  >
                    {isActive ? 'Deactivate class' : 'Activate class'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {hasChildren && expanded && (
        <div className={styles.children}>
          <div className={styles.childrenInner}>{children}</div>
        </div>
      )}
    </div>
  );
};

export default EquipmentAccordion;