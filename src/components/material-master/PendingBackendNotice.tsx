import * as React from 'react';
import Icon from './Icon';

export default function PendingBackendNotice({
  endpoints,
  rationale,
}: {
  endpoints: string[];
  rationale?: React.ReactNode;
}) {
  return (
    <div className="bo-alert bo-alert--warning" style={{ alignItems: 'flex-start' }}>
      <Icon name="warning" size={18} />
      <div>
        <div className="bo-alert__title">Awaiting backend support</div>
        <div style={{ marginBottom: 8 }}>
          {rationale ??
            'This admin surface is scaffolded per the spec but cannot persist changes until the underlying API is implemented.'}
        </div>
        <div style={{ marginTop: 6 }}>
          <strong>Required endpoints:</strong>
          <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
            {endpoints.map((e) => (
              <li key={e} className="bo-mono" style={{ fontSize: 12, lineHeight: 1.7 }}>
                {e}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
