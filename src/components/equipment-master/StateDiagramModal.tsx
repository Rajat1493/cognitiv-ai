'use client';

import { Modal } from '@carbon/react';
import type { LifecycleTemplatePayload, ValidationWarning } from '@/types/lifecycle';
import styles from './LifecycleEditor.module.scss';

interface StateDiagramModalProps {
  payload: LifecycleTemplatePayload;
  warnings: ValidationWarning[];
  onClose: () => void;
}

/**
 * Placeholder for Story #1E — full dagre-based SVG diagram will be
 * implemented once the dagre dependency is installed.
 */
export default function StateDiagramModal({ payload, warnings, onClose }: StateDiagramModalProps) {
  const orphanWarnings = warnings.filter((w) => w.type === 'orphan_state');
  const deadEndWarnings = warnings.filter((w) => w.type === 'dead_end_state');

  return (
    <Modal
      open
      modalHeading="State Diagram"
      passiveModal
      onRequestClose={onClose}
      size="lg"
    >
      <div style={{ padding: 'var(--spacing-16)', minHeight: 320 }}>
        {payload.states.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyStateText}>Add states and transitions to see a diagram.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
              States: {payload.states.map((s) => s.display_name).join(', ')}
            </p>
            {payload.transitions.length > 0 && (
              <ul style={{ fontSize: '0.8125rem', color: 'var(--color-text-primary)', paddingLeft: 'var(--spacing-16)', listStyle: 'disc' }}>
                {payload.transitions.map((t) => (
                  <li key={t.name}>
                    [{t.from_states.join(', ') || '?'}] &mdash;{t.name}&rarr; {t.to_state || '?'}
                    {t.expiry?.enabled && (
                      <span style={{ color: 'var(--bhrigu-warning-icon)', marginLeft: 'var(--spacing-4)' }}>
                        (expires to {t.expiry.expires_to || '?'})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {orphanWarnings.length > 0 && (
              <p style={{ fontSize: '0.75rem', color: 'var(--bhrigu-warning-icon)' }}>
                Orphan states: {orphanWarnings.map((w) => w.target_id).join(', ')}
              </p>
            )}
            {deadEndWarnings.length > 0 && (
              <p style={{ fontSize: '0.75rem', color: 'var(--bhrigu-warning-icon)' }}>
                Dead-end states: {deadEndWarnings.map((w) => w.target_id).join(', ')}
              </p>
            )}
            <p className={styles.helpText}>
              Full interactive diagram with dagre layout coming in Story #1E.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
