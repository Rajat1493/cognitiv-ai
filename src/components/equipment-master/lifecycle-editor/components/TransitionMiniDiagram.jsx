// =============================================================================
// TransitionMiniDiagram — small inline SVG: from-chips → name → to-chip
// (Story #1B AC4 mini-diagram on each card.)
// =============================================================================
import React from 'react';

export default function TransitionMiniDiagram({ fromStates, toState, statesByCode, expiry }) {
  const froms = (fromStates || []).slice(0, 4);
  const overflow = Math.max(0, (fromStates || []).length - froms.length);

  const labelFor = (code) => statesByCode?.[code]?.display_name || code || '?';

  return (
    <div style={mdStyles.wrap}>
      <div style={mdStyles.col}>
        {froms.length === 0 && <span style={mdStyles.placeholder}>(no from-states)</span>}
        {froms.map((c) => (
          <span key={c} style={{ ...mdStyles.chip, ...(statesByCode?.[c] ? null : mdStyles.broken) }}>
            {labelFor(c)}
          </span>
        ))}
        {overflow > 0 && <span style={mdStyles.overflow}>+{overflow}</span>}
      </div>
      <svg width="42" height="20" viewBox="0 0 42 20" style={{ flexShrink: 0 }} aria-hidden>
        <line x1="2" y1="10" x2="34" y2="10" stroke="#008aad" strokeWidth="1.5" />
        <polygon points="34,4 40,10 34,16" fill="#008aad" />
      </svg>
      <span style={{ ...mdStyles.chip, ...mdStyles.toChip, ...(toState && statesByCode?.[toState] ? null : mdStyles.broken) }}>
        {toState ? labelFor(toState) : '(no to-state)'}
      </span>
      {expiry?.enabled && (
        <span style={mdStyles.expiryBadge} title="This transition has an expiry">⏱</span>
      )}
    </div>
  );
}

const mdStyles = {
  wrap: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 },
  col:  { display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  chip: {
    display: 'inline-flex', alignItems: 'center',
    fontSize: 11, fontWeight: 600,
    padding: '3px 9px', borderRadius: 1000,
    background: 'var(--lf-info-bg, #d4f1f8)',
    color: 'var(--lf-primary-dark, #034666)',
    whiteSpace: 'nowrap',
  },
  toChip: {
    background: 'var(--lf-primary, #008aad)',
    color: '#fff',
  },
  broken: {
    background: 'var(--lf-error-bg, #ffcaca)',
    color: 'var(--lf-error, #d64545)',
    textDecoration: 'line-through',
  },
  placeholder: { fontSize: 11, fontStyle: 'italic', color: 'var(--lf-text-subtle, #9e9e9e)' },
  overflow: { fontSize: 11, color: 'var(--lf-text-muted, #6f6f6f)' },
  expiryBadge: { fontSize: 14, color: 'var(--lf-warn, #b57a00)', marginLeft: 4 },
};
