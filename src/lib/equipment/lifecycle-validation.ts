import type {
  LifecycleTemplatePayload,
  ValidationWarning,
} from '@/types/lifecycle';

const CODE_RE = /^[a-z][a-z0-9_]*$/;

/**
 * Compute live validation warnings for a lifecycle template payload.
 * These are advisory (client-side only) — the server is the authority at publish.
 */
export function validatePayload(payload: LifecycleTemplatePayload): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  const { states, properties, transitions } = payload;

  const stateCodes = new Set(states.map((s) => s.state_code));
  const propertyCodes = new Set(properties.map((p) => p.property_code));

  // ── Code format checks ──────────────────────────────────────────────────
  for (const s of states) {
    if (!CODE_RE.test(s.state_code)) {
      warnings.push({
        type: 'invalid_code_format',
        message: `State code "${s.state_code}" must be lowercase letters, digits, and underscores, starting with a letter.`,
        panel: 'states',
        target_id: s.state_code,
      });
    }
  }
  for (const p of properties) {
    if (!CODE_RE.test(p.property_code)) {
      warnings.push({
        type: 'invalid_code_format',
        message: `Property code "${p.property_code}" must be lowercase letters, digits, and underscores, starting with a letter.`,
        panel: 'properties',
        target_id: p.property_code,
      });
    }
  }
  for (const t of transitions) {
    if (!CODE_RE.test(t.name)) {
      warnings.push({
        type: 'invalid_code_format',
        message: `Transition name "${t.name}" must be lowercase letters, digits, and underscores, starting with a letter.`,
        panel: 'transitions',
        target_id: t.name,
      });
    }
  }

  // ── Duplicate checks ────────────────────────────────────────────────────
  const seenStates = new Set<string>();
  for (const s of states) {
    if (seenStates.has(s.state_code)) {
      warnings.push({
        type: 'duplicate_code',
        message: `Duplicate state code "${s.state_code}".`,
        panel: 'states',
        target_id: s.state_code,
      });
    }
    seenStates.add(s.state_code);
  }

  const seenProps = new Set<string>();
  for (const p of properties) {
    if (seenProps.has(p.property_code)) {
      warnings.push({
        type: 'duplicate_code',
        message: `Duplicate property code "${p.property_code}".`,
        panel: 'properties',
        target_id: p.property_code,
      });
    }
    seenProps.add(p.property_code);
  }

  const seenTransitions = new Set<string>();
  for (const t of transitions) {
    if (seenTransitions.has(t.name)) {
      warnings.push({
        type: 'duplicate_code',
        message: `Duplicate transition name "${t.name}".`,
        panel: 'transitions',
        target_id: t.name,
      });
    }
    seenTransitions.add(t.name);
  }

  // ── Initial state checks ────────────────────────────────────────────────
  const initials = states.filter((s) => s.is_initial);
  if (initials.length === 0) {
    warnings.push({
      type: 'missing_initial_state',
      message: 'No state is marked as initial. New equipment instances will not have a starting state.',
      panel: 'states',
    });
  }
  if (initials.length > 1) {
    warnings.push({
      type: 'multiple_initial_states',
      message: `Multiple states marked as initial: ${initials.map((s) => s.state_code).join(', ')}. Only one is allowed.`,
      panel: 'states',
    });
  }

  // ── Orphan & dead-end state checks ──────────────────────────────────────
  const referencedStates = new Set<string>();
  const fromStates = new Set<string>();
  const toStates = new Set<string>();

  for (const t of transitions) {
    for (const f of t.from_states) {
      referencedStates.add(f);
      fromStates.add(f);
    }
    referencedStates.add(t.to_state);
    toStates.add(t.to_state);
    if (t.expiry?.enabled && t.expiry.expires_to) {
      referencedStates.add(t.expiry.expires_to);
      toStates.add(t.expiry.expires_to);
    }
  }

  for (const s of states) {
    if (transitions.length > 0 && !referencedStates.has(s.state_code)) {
      warnings.push({
        type: 'orphan_state',
        message: `State "${s.display_name}" (${s.state_code}) is not referenced by any transition.`,
        panel: 'states',
        target_id: s.state_code,
      });
    }
    if (toStates.has(s.state_code) && !fromStates.has(s.state_code)) {
      const isExpiryTarget = transitions.some(
        (t) => t.expiry?.enabled && t.expiry.expires_to === s.state_code,
      );
      if (!isExpiryTarget || !fromStates.has(s.state_code)) {
        warnings.push({
          type: 'dead_end_state',
          message: `State "${s.display_name}" (${s.state_code}) can be entered but has no exit transitions.`,
          panel: 'states',
          target_id: s.state_code,
        });
      }
    }
  }

  // ── Transition reference checks ─────────────────────────────────────────
  for (const t of transitions) {
    for (const f of t.from_states) {
      if (!stateCodes.has(f)) {
        warnings.push({
          type: 'missing_state_ref',
          message: `Transition "${t.name}" references non-existent from-state "${f}".`,
          panel: 'transitions',
          target_id: t.name,
        });
      }
    }
    if (t.to_state && !stateCodes.has(t.to_state)) {
      warnings.push({
        type: 'missing_state_ref',
        message: `Transition "${t.name}" references non-existent to-state "${t.to_state}".`,
        panel: 'transitions',
        target_id: t.name,
      });
    }
    if (t.to_state && t.from_states.includes(t.to_state)) {
      warnings.push({
        type: 'self_loop_transition',
        message: `Transition "${t.name}" has to_state "${t.to_state}" in its from_states (self-loop).`,
        panel: 'transitions',
        target_id: t.name,
      });
    }
    if (t.expiry?.enabled) {
      if (t.expiry.expires_to && !stateCodes.has(t.expiry.expires_to)) {
        warnings.push({
          type: 'missing_state_ref',
          message: `Transition "${t.name}" expiry references non-existent state "${t.expiry.expires_to}".`,
          panel: 'transitions',
          target_id: t.name,
        });
      }
      if (t.expiry.duration_source === 'from_property' && t.expiry.property_code) {
        if (!propertyCodes.has(t.expiry.property_code)) {
          warnings.push({
            type: 'missing_property_ref',
            message: `Transition "${t.name}" expiry references non-existent property "${t.expiry.property_code}".`,
            panel: 'transitions',
            target_id: t.name,
          });
        } else {
          const prop = properties.find((p) => p.property_code === t.expiry!.property_code);
          if (prop && prop.data_type !== 'duration') {
            warnings.push({
              type: 'wrong_property_type',
              message: `Transition "${t.name}" expiry references property "${t.expiry.property_code}" which is "${prop.data_type}", not "duration".`,
              panel: 'transitions',
              target_id: t.name,
            });
          }
        }
      }
    }
  }

  // ── Property checks ─────────────────────────────────────────────────────
  for (const p of properties) {
    if (p.is_required && (p.default_value === null || p.default_value === undefined || p.default_value === '')) {
      warnings.push({
        type: 'required_no_default',
        message: `Property "${p.display_name}" is required but has no default value. Instances will require explicit entry.`,
        panel: 'properties',
        target_id: p.property_code,
      });
    }
  }

  return warnings;
}
