import type { Role } from '@/lib/auth/types';
import type { ComponentType } from 'react';

export interface NavItem {
  id: string;
  /** i18n key for the label (resolved via useTranslations('nav')) */
  labelKey: string;
  /** Carbon icon component */
  icon: ComponentType<{ size?: number }>;
  /** Route path (without locale prefix) */
  href: string;
  /** If set, only users with at least one of these roles see this item */
  roles?: Role[];
  /** Sub-items (rendered as collapsible group in expanded sidebar) */
  children?: NavItem[];
}
