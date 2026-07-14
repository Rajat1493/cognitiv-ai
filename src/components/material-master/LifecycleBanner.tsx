'use client';

import * as React from 'react';
import Icon from './Icon';
import './LifecycleBanner.scss';

export function EffectiveBanner({
  versionNumber,
  onCreateNewVersion,
  disabled,
}: {
  versionNumber: string;
  onCreateNewVersion?: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="bo-lifecycle-banner bo-lifecycle-banner--effective">
      <Icon name="check" size={16} />
      <div className="bo-lifecycle-banner__body">
        <strong>{versionNumber} is Effective.</strong> Properties are immutable.
        {onCreateNewVersion && (
          <>
            {' '}To make changes,{' '}
            <button
              type="button"
              className="bo-lifecycle-banner__link"
              onClick={onCreateNewVersion}
              disabled={disabled}
            >
              create a new version
            </button>
            .
          </>
        )}
      </div>
    </div>
  );
}

export function DraftBanner({
  versionNumber,
  lastEditedAt,
  lastEditedBy,
  onEdit,
  onCancel,
  erpRollCount,
}: {
  versionNumber: string;
  lastEditedAt?: string;
  lastEditedBy?: string;
  onEdit?: () => void;
  onCancel?: () => void;
  erpRollCount?: number;
}) {
  return (
    <div className="bo-lifecycle-banner bo-lifecycle-banner--draft">
      <Icon name="edit" size={16} />
      <div className="bo-lifecycle-banner__body">
        <strong>{versionNumber} is in Draft.</strong>{' '}
        {erpRollCount && erpRollCount > 0 ? (
          <>ERP has updated this Draft {erpRollCount} time{erpRollCount === 1 ? '' : 's'} since it was created.</>
        ) : lastEditedAt ? (
          <>
            Last edited {new Date(lastEditedAt).toLocaleString('en-GB')}
            {lastEditedBy ? ` by ${lastEditedBy}` : ''}.
          </>
        ) : (
          <>Ready for promotion.</>
        )}
      </div>
      <div className="bo-lifecycle-banner__actions">
        {onEdit && (
          <button type="button" className="bo-lifecycle-banner__link" onClick={onEdit}>
            Edit Draft
          </button>
        )}
        {onCancel && (
          <button
            type="button"
            className="bo-lifecycle-banner__link is-danger"
            onClick={onCancel}
          >
            Cancel Draft
          </button>
        )}
      </div>
    </div>
  );
}

export function ReadOnlyBanner({
  state,
  message,
}: {
  state: string;
  message: React.ReactNode;
}) {
  return (
    <div className="bo-lifecycle-banner bo-lifecycle-banner--readonly">
      <Icon name="lock" size={16} />
      <div className="bo-lifecycle-banner__body">
        <strong>{state}.</strong> {message}
      </div>
    </div>
  );
}
