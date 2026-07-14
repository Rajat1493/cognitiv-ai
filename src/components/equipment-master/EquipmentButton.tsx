'use client';

import { type ComponentType, type MouseEventHandler } from 'react';
import { Button } from '@carbon/react';

import styles from './EquipmentButton.module.scss';

interface EquipmentButtonProps {
  readonly label: string;
  readonly icon?: ComponentType<{ size?: number; className?: string }>;
  readonly onClick?: MouseEventHandler<HTMLButtonElement>;
  readonly disabled?: boolean;
}

export default function EquipmentButton({ label, icon: Icon, onClick, disabled }: EquipmentButtonProps) {
  return (
    <Button kind="tertiary" className={styles.button} onClick={onClick} disabled={disabled}>
      {label}
      {Icon && <Icon size={16} aria-hidden="true" />}
    </Button>
  );
}
