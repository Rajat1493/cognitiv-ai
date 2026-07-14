'use client';

import * as React from 'react';
import Button from './Button';

export default function Modal({
  open,
  onClose,
  onSubmit,
  title,
  subtitle,
  primaryLabel,
  secondaryLabel = 'Cancel',
  disabled,
  danger,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  primaryLabel: React.ReactNode;
  secondaryLabel?: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
  children?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div className="bo-modal" onClick={(e) => e.stopPropagation()}>
        <div className="bo-modal__header">
          <h3 className={`bo-modal__title${danger ? ' bo-modal__title--danger' : ''}`}>
            {title}
          </h3>
          {subtitle && <div className="bo-modal__sub">{subtitle}</div>}
        </div>
        {children && <div className="bo-modal__body">{children}</div>}
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose}>
            {secondaryLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onSubmit}
            disabled={disabled}
          >
            {primaryLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
