'use client';

import * as React from 'react';
import Icon from './Icon';
import './SidePanel.scss';

export default function SidePanel({
  open,
  onClose,
  title,
  subtitle,
  width = 720,
  children,
  footer,
  chips,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  width?: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
  chips?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <>
      <div className="bo-panel-scrim" onClick={onClose} />
      <div
        className="bo-panel"
        style={{ width }}
        role="dialog"
        aria-modal="true"
      >
        <header className="bo-panel__header">
          <div className="bo-panel__title-row">
            <div className="bo-panel__titles">
              <h2 className="bo-panel__title">{title}</h2>
              {chips}
            </div>
            <button onClick={onClose} aria-label="Close" className="bo-panel__close">
              <Icon name="x" size={18} />
            </button>
          </div>
          {subtitle && <p className="bo-panel__subtitle">{subtitle}</p>}
        </header>

        <div className="bo-panel__body">{children}</div>

        {footer && <footer className="bo-panel__footer">{footer}</footer>}
      </div>
    </>
  );
}
