'use client';

import * as React from 'react';
import Button from './Button';
import Icon from './Icon';

export default function OptimisticLockBanner({
  message,
  onReload,
  onDismiss,
  resourceLabel = 'record',
}: {
  message?: string;
  onReload: () => void;
  onDismiss?: () => void;
  resourceLabel?: string;
}) {
  return (
    <div className="bo-alert bo-alert--error" style={{ alignItems: 'center' }}>
      <Icon name="warning" size={18} />
      <div style={{ flex: 1 }}>
        <div className="bo-alert__title">Conflicting update</div>
        <div>
          {message ??
            `This ${resourceLabel} was changed by another user (or ERP sync) since you opened this form. Your changes were not saved. Reload to see the current state and re-apply your changes.`}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button variant="primary" size="sm" onClick={onReload} iconLeft={<Icon name="refresh" size={12} />}>
          Reload
        </Button>
        {onDismiss && (
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            Dismiss
          </Button>
        )}
      </div>
    </div>
  );
}
