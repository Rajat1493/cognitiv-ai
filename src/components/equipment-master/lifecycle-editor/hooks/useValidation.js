// =============================================================================
// useValidation — pure client-side warnings derived from the draft payload.
// Implements every check listed in Story #1B AC5. Server (Story #1A AC4) is
// the publish-time authority; this is advisory.
//
// Returns { warnings: Warning[], errorCount, warningCount }
// Warning shape: { id, severity: 'error'|'warning'|'info', message, panel, target }
//   - panel:  'states' | 'properties' | 'transitions' | 'template'
//   - target: stable id for deep-linking (state_code, property_code, transition.name…)
// "errors" are things that will block publish on the server.
// "warnings" are advisory but still shown in the banner.
// "info" notes (e.g. is_required without default_value) are surfaced separately.
// =============================================================================
import { useMemo } from 'react';

const CODE_REGEX = /^[a-z][a-z0-9_]*$/;

function pushDup(map, key, payload) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(payload);
}

export function validatePayload(payload) {
  const warnings = [];
  const states       = payload?.states       || [];
  const properties   = payload?.properties   || [];
  const transitions  = payload?.transitions  || [];

  const stateCodeSet    = new Set(states.map((s) => s.state_code));
  const propertyMap     = new Map(properties.map((p) => [p.property_code, p]));

  // ---- Codes well-formed -----------------------------------------------------
  states.forEach((s, i) => {
    if (!s.state_code) {
      warnings.push({ id: `state-empty-${i}`, severity: 'error', message: 'State #' + (i + 1) + ' has no state_code.', panel: 'states', target: i });
    } else if (!CODE_REGEX.test(s.state_code)) {
      warnings.push({ id: `state-code-${s.state_code}`, severity: 'error', message: `State code "${s.state_code}" must match a–z, 0–9, underscore, starting with a letter.`, panel: 'states', target: s.state_code });
    }
  });
  properties.forEach((p, i) => {
    if (!p.property_code) {
      warnings.push({ id: `prop-empty-${i}`, severity: 'error', message: 'Property #' + (i + 1) + ' has no property_code.', panel: 'properties', target: i });
    } else if (!CODE_REGEX.test(p.property_code)) {
      warnings.push({ id: `prop-code-${p.property_code}`, severity: 'error', message: `Property code "${p.property_code}" must match a–z, 0–9, underscore, starting with a letter.`, panel: 'properties', target: p.property_code });
    }
  });
  transitions.forEach((t, i) => {
    if (!t.name) {
      warnings.push({ id: `trans-empty-${i}`, severity: 'error', message: 'Transition #' + (i + 1) + ' has no name.', panel: 'transitions', target: i });
    } else if (!CODE_REGEX.test(t.name)) {
      warnings.push({ id: `trans-code-${t.name}`, severity: 'error', message: `Transition name "${t.name}" must match a–z, 0–9, underscore, starting with a letter.`, panel: 'transitions', target: t.name });
    }
  });

  // ---- Duplicates -----------------------------------------------------------
  const stateDupes      = new Map();
  const propDupes       = new Map();
  const transDupes      = new Map();
  states.forEach((s, i)      => { if (s.state_code)    pushDup(stateDupes, s.state_code, i); });
  properties.forEach((p, i)  => { if (p.property_code) pushDup(propDupes,  p.property_code, i); });
  transitions.forEach((t, i) => { if (t.name)          pushDup(transDupes, t.name, i); });
  for (const [k, idxs] of stateDupes)     if (idxs.length > 1) warnings.push({ id: `state-dup-${k}`, severity: 'error', message: `Duplicate state code "${k}".`, panel: 'states', target: k });
  for (const [k, idxs] of propDupes)      if (idxs.length > 1) warnings.push({ id: `prop-dup-${k}`,  severity: 'error', message: `Duplicate property code "${k}".`, panel: 'properties', target: k });
  for (const [k, idxs] of transDupes)     if (idxs.length > 1) warnings.push({ id: `trans-dup-${k}`, severity: 'error', message: `Duplicate transition name "${k}".`, panel: 'transitions', target: k });

  // ---- Initial state cardinality -------------------------------------------
  const initialStates = states.filter((s) => s.is_initial);
  if (initialStates.length === 0 && states.length > 0) {
    warnings.push({ id: 'no-initial-state', severity: 'error', message: 'No state is marked as initial. New equipment instances will have no starting state.', panel: 'states', target: null });
  } else if (initialStates.length > 1) {
    warnings.push({ id: 'multi-initial-state', severity: 'error', message: `Exactly one state may be initial; ${initialStates.length} are marked.`, panel: 'states', target: null });
  }

  // ---- Orphan state references in transitions -------------------------------
  const referencedStates = new Set();
  const enteredStates    = new Set();          // appears as to_state or expires_to
  const exitedStates     = new Set();          // appears as a from_state
  transitions.forEach((t) => {
    (t.from_states || []).forEach((sc) => {
      referencedStates.add(sc);
      exitedStates.add(sc);
      if (sc && !stateCodeSet.has(sc))
        warnings.push({ id: `trans-${t.name}-from-${sc}`, severity: 'error', message: `Transition "${t.name}" references unknown state "${sc}" in from_states.`, panel: 'transitions', target: t.name });
    });
    if (t.to_state) {
      referencedStates.add(t.to_state);
      enteredStates.add(t.to_state);
      if (!stateCodeSet.has(t.to_state))
        warnings.push({ id: `trans-${t.name}-to-${t.to_state}`, severity: 'error', message: `Transition "${t.name}" references unknown state "${t.to_state}" as to_state.`, panel: 'transitions', target: t.name });
    } else if (t.name) {
      warnings.push({ id: `trans-${t.name}-noto`, severity: 'error', message: `Transition "${t.name}" has no to_state.`, panel: 'transitions', target: t.name });
    }
    if ((t.from_states || []).length === 0 && t.name) {
      warnings.push({ id: `trans-${t.name}-nofrom`, severity: 'error', message: `Transition "${t.name}" has no from_states.`, panel: 'transitions', target: t.name });
    }
    if (t.to_state && (t.from_states || []).includes(t.to_state)) {
      warnings.push({ id: `trans-${t.name}-selfloop`, severity: 'warning', message: `Transition "${t.name}" lists "${t.to_state}" as both a from-state and the to-state (no-op).`, panel: 'transitions', target: t.name });
    }
    if (t.expiry?.enabled) {
      if (t.expiry.expires_to) {
        referencedStates.add(t.expiry.expires_to);
        enteredStates.add(t.expiry.expires_to);
        if (!stateCodeSet.has(t.expiry.expires_to))
          warnings.push({ id: `trans-${t.name}-exp-to-${t.expiry.expires_to}`, severity: 'error', message: `Transition "${t.name}" expiry references unknown state "${t.expiry.expires_to}".`, panel: 'transitions', target: t.name });
      } else {
        warnings.push({ id: `trans-${t.name}-exp-no-to`, severity: 'error', message: `Transition "${t.name}" has expiry enabled but no expires_to state.`, panel: 'transitions', target: t.name });
      }
      if (t.expiry.duration_source === 'fixed') {
        if (!t.expiry.duration_value || t.expiry.duration_value < 1)
          warnings.push({ id: `trans-${t.name}-exp-dur`, severity: 'error', message: `Transition "${t.name}" fixed expiry needs a positive duration value.`, panel: 'transitions', target: t.name });
      } else if (t.expiry.duration_source === 'from_property') {
        const pc = t.expiry.property_code;
        if (!pc) {
          warnings.push({ id: `trans-${t.name}-exp-noprop`, severity: 'error', message: `Transition "${t.name}" expiry needs a property to source duration from.`, panel: 'transitions', target: t.name });
        } else if (!propertyMap.has(pc)) {
          warnings.push({ id: `trans-${t.name}-exp-prop-${pc}`, severity: 'error', message: `Transition "${t.name}" expiry references unknown property "${pc}".`, panel: 'transitions', target: t.name });
        } else if (propertyMap.get(pc).data_type !== 'duration') {
          warnings.push({ id: `trans-${t.name}-exp-prop-type-${pc}`, severity: 'error', message: `Transition "${t.name}" expiry property "${pc}" must have data_type "duration" (currently "${propertyMap.get(pc).data_type}").`, panel: 'transitions', target: t.name });
        }
      }
    }
  });

  // ---- Orphan / dead-end states ---------------------------------------------
  states.forEach((s) => {
    if (!s.state_code) return;
    if (!referencedStates.has(s.state_code) && transitions.length > 0) {
      warnings.push({ id: `state-orphan-${s.state_code}`, severity: 'warning', message: `State "${s.display_name || s.state_code}" is not referenced by any transition.`, panel: 'states', target: s.state_code });
    } else if (enteredStates.has(s.state_code) && !exitedStates.has(s.state_code)) {
      warnings.push({ id: `state-deadend-${s.state_code}`, severity: 'warning', message: `State "${s.display_name || s.state_code}" can be entered but never exited (dead-end).`, panel: 'states', target: s.state_code });
    }
  });

  // ---- Property defaults satisfy data type / validation rules ---------------
  properties.forEach((p) => {
    const dv = p.default_value;
    if (dv === null || dv === undefined || dv === '') return;
    const failure = checkValueAgainstProperty(dv, p);
    if (failure)
      warnings.push({ id: `prop-default-${p.property_code}`, severity: 'error', message: `Property "${p.display_name || p.property_code}" default_value: ${failure}`, panel: 'properties', target: p.property_code });
    // Validation rule compatibility
    const ruleFailure = checkValidationRulesAgainstType(p);
    if (ruleFailure)
      warnings.push({ id: `prop-rules-${p.property_code}`, severity: 'error', message: `Property "${p.display_name || p.property_code}" validation rules: ${ruleFailure}`, panel: 'properties', target: p.property_code });
    // Required-without-default is informational
    if (p.is_required && (p.default_value === null || p.default_value === undefined || p.default_value === '')) {
      warnings.push({ id: `prop-reqnodef-${p.property_code}`, severity: 'info', message: `Property "${p.display_name || p.property_code}" is required but has no default value. Instances will require explicit entry.`, panel: 'properties', target: p.property_code });
    }
  });

  return warnings;
}

function checkValueAgainstProperty(value, p) {
  switch (p.data_type) {
    case 'string': {
      if (typeof value !== 'string') return 'expected a string.';
      const r = p.validation_rules || {};
      if (r.min_length != null && value.length < r.min_length) return `min length is ${r.min_length}.`;
      if (r.max_length != null && value.length > r.max_length) return `max length is ${r.max_length}.`;
      if (r.regex) { try { if (!new RegExp(r.regex).test(value)) return `does not match regex /${r.regex}/.`; } catch { return `regex /${r.regex}/ is invalid.`; } }
      return null;
    }
    case 'integer': {
      if (typeof value !== 'number' || !Number.isInteger(value)) return 'expected an integer.';
      const r = p.validation_rules || {};
      if (r.min != null && value < r.min) return `must be ≥ ${r.min}.`;
      if (r.max != null && value > r.max) return `must be ≤ ${r.max}.`;
      return null;
    }
    case 'decimal': {
      if (typeof value !== 'number') return 'expected a number.';
      const r = p.validation_rules || {};
      if (r.min != null && value < r.min) return `must be ≥ ${r.min}.`;
      if (r.max != null && value > r.max) return `must be ≤ ${r.max}.`;
      return null;
    }
    case 'boolean':
      return typeof value === 'boolean' ? null : 'expected true or false.';
    case 'duration': {
      if (typeof value !== 'number' || value < 0) return 'expected a duration in minutes (≥ 0).';
      const r = p.validation_rules || {};
      if (r.min_minutes != null && value < r.min_minutes) return `must be ≥ ${r.min_minutes} minutes.`;
      if (r.max_minutes != null && value > r.max_minutes) return `must be ≤ ${r.max_minutes} minutes.`;
      return null;
    }
    case 'date':
    case 'datetime':
      return typeof value === 'string' && value.length > 0 ? null : 'expected a date string.';
    case 'enum_single': {
      const allowed = p.validation_rules?.allowed_values || [];
      if (!allowed.includes(value)) return `must be one of: ${allowed.join(', ') || '(none defined)'}.`;
      return null;
    }
    default:
      return null;
  }
}

function checkValidationRulesAgainstType(p) {
  const r = p.validation_rules;
  if (!r) return null;
  const keys = Object.keys(r).filter((k) => r[k] !== null && r[k] !== undefined);
  const allowed = {
    string:      ['regex', 'min_length', 'max_length'],
    integer:     ['min', 'max'],
    decimal:     ['min', 'max', 'precision', 'scale'],
    boolean:     [],
    duration:    ['min_minutes', 'max_minutes'],
    date:        ['min', 'max'],
    datetime:    ['min', 'max'],
    enum_single: ['allowed_values'],
  };
  const ok = allowed[p.data_type] || [];
  const bad = keys.filter((k) => !ok.includes(k));
  if (bad.length) return `${bad.join(', ')} not allowed for type "${p.data_type}".`;
  if (p.data_type === 'enum_single' && (!r.allowed_values || r.allowed_values.length === 0))
    return 'enum properties need at least one allowed value.';
  return null;
}

export function useValidation(payload) {
  return useMemo(() => {
    const warnings = validatePayload(payload);
    return {
      warnings,
      errorCount:   warnings.filter((w) => w.severity === 'error').length,
      warningCount: warnings.filter((w) => w.severity === 'warning').length,
      infoCount:    warnings.filter((w) => w.severity === 'info').length,
    };
  }, [payload]);
}
