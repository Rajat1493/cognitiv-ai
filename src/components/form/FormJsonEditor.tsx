'use client';

import { useCallback, useRef, useState } from 'react';
import type React from 'react';
import { useTranslations } from 'next-intl';
import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormJsonEditor.module.scss';

// =============================================================================
// Props
// =============================================================================

interface Props {
  id: string;
  label: string;
  value?: string;
  disabled?: boolean;
  /** Optional JSON Schema object for structural validation (no external deps). */
  schema?: Record<string, unknown>;
  description?: string;
  onChange?: (value: string) => void;
}

// =============================================================================
// Tokenizer
// =============================================================================

type JsonTokenKind =
  | 'string_key'
  | 'string_value'
  | 'number'
  | 'boolean'
  | 'null'
  | 'brace_open'
  | 'brace_close'
  | 'bracket_open'
  | 'bracket_close'
  | 'colon'
  | 'comma'
  | 'invalid';

interface JsonToken {
  from: number;
  to: number;
  kind: JsonTokenKind;
  text: string;
}

function tokenizeJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let i = 0;

  while (i < text.length) {
    if (/\s/.test(text[i])) {
      i++;
      continue;
    }

    // String — look ahead to classify as key ("…": …) or value
    if (text[i] === '"') {
      const start = i++;
      while (i < text.length && text[i] !== '"') {
        if (text[i] === '\\') i++; // skip escaped char
        i++;
      }
      if (i < text.length) i++; // consume closing quote
      let j = i;
      while (j < text.length && /\s/.test(text[j])) j++;
      const kind: JsonTokenKind = text[j] === ':' ? 'string_key' : 'string_value';
      tokens.push({ from: start, to: i, kind, text: text.slice(start, i) });
      continue;
    }

    // Number (negative, float, exponent)
    const numMatch = text.slice(i).match(/^-?\d+(\.\d+)?([eE][+-]?\d+)?/);
    if (numMatch) {
      tokens.push({ from: i, to: i + numMatch[0].length, kind: 'number', text: numMatch[0] });
      i += numMatch[0].length;
      continue;
    }

    // Keywords: true · false · null
    const kwMatch = text.slice(i).match(/^(true|false|null)\b/);
    if (kwMatch) {
      const word = kwMatch[0];
      tokens.push({
        from: i,
        to: i + word.length,
        kind: word === 'null' ? 'null' : 'boolean',
        text: word,
      });
      i += word.length;
      continue;
    }

    // Structural characters
    const STRUCTURAL: Partial<Record<string, JsonTokenKind>> = {
      '{': 'brace_open',
      '}': 'brace_close',
      '[': 'bracket_open',
      ']': 'bracket_close',
      ':': 'colon',
      ',': 'comma',
    };
    const structKind = STRUCTURAL[text[i]];
    if (structKind) {
      tokens.push({ from: i, to: i + 1, kind: structKind, text: text[i] });
      i++;
      continue;
    }

    tokens.push({ from: i, to: i + 1, kind: 'invalid', text: text[i] });
    i++;
  }

  return tokens;
}

// =============================================================================
// Bracket matching
// =============================================================================

const BRACKET_OPEN_KINDS = new Set<JsonTokenKind>(['brace_open', 'bracket_open']);
const BRACKET_CLOSE_KINDS = new Set<JsonTokenKind>(['brace_close', 'bracket_close']);

function findMatchingBracket(tokens: JsonToken[], idx: number): number {
  const tok = tokens[idx];
  const isOpen = BRACKET_OPEN_KINDS.has(tok.kind);
  const pairKind: JsonTokenKind = isOpen
    ? tok.kind === 'brace_open'
      ? 'brace_close'
      : 'bracket_close'
    : tok.kind === 'brace_close'
      ? 'brace_open'
      : 'bracket_open';

  let depth = 0;
  const step = isOpen ? 1 : -1;
  const end = isOpen ? tokens.length : -1;

  for (let i = idx; i !== end; i += step) {
    if (tokens[i].kind === tok.kind) depth++;
    else if (tokens[i].kind === pairKind) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function getBracketTokenAtCursor(tokens: JsonToken[], cursor: number): number {
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (
      (BRACKET_OPEN_KINDS.has(tok.kind) || BRACKET_CLOSE_KINDS.has(tok.kind)) &&
      (cursor === tok.from || cursor === tok.to)
    ) {
      return i;
    }
  }
  return -1;
}

// =============================================================================
// Schema validation (lightweight — no external deps)
// =============================================================================

interface SchemaViolation {
  path: string;
  message: string;
}

type TJson = (key: string, params?: Record<string, string>) => string;

function getJsonType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function validateAgainstSchema(
  value: unknown,
  schema: Record<string, unknown>,
  t: TJson,
  path = '$',
): SchemaViolation[] {
  const errors: SchemaViolation[] = [];

  if (schema.type !== undefined) {
    const expected = schema.type as string | string[];
    const types = Array.isArray(expected) ? expected : [expected];
    const actual = getJsonType(value);
    if (!types.includes(actual)) {
      errors.push({
        path,
        message: t('schema.typeMismatch', { expected: types.join(' or '), actual }),
      });
      return errors;
    }
  }

  if (schema.enum !== undefined) {
    const allowed = schema.enum as unknown[];
    if (!allowed.some((v) => JSON.stringify(v) === JSON.stringify(value))) {
      errors.push({
        path,
        message: t('schema.enumViolation', {
          values: allowed.map((v) => JSON.stringify(v)).join(', '),
        }),
      });
    }
  }

  if (
    schema.properties !== undefined &&
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  ) {
    const obj = value as Record<string, unknown>;
    const props = schema.properties as Record<string, Record<string, unknown>>;

    if (Array.isArray(schema.required)) {
      for (const req of schema.required as string[]) {
        if (!(req in obj))
          errors.push({ path, message: t('schema.missingRequired', { name: req }) });
      }
    }

    for (const [key, propSchema] of Object.entries(props)) {
      if (key in obj) {
        errors.push(
          ...validateAgainstSchema(obj[key], propSchema, t, path === '$' ? key : `${path}.${key}`),
        );
      }
    }

    if (schema.additionalProperties === false) {
      for (const key of Object.keys(obj)) {
        if (!(key in props)) {
          errors.push({
            path: path === '$' ? key : `${path}.${key}`,
            message: t('schema.unexpectedProperty', { name: key }),
          });
        }
      }
    }
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < (schema.minimum as number))
      errors.push({ path, message: t('schema.minimum', { value: String(schema.minimum) }) });
    if (schema.maximum !== undefined && value > (schema.maximum as number))
      errors.push({ path, message: t('schema.maximum', { value: String(schema.maximum) }) });
  }

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < (schema.minLength as number))
      errors.push({ path, message: t('schema.minLength', { value: String(schema.minLength) }) });
    if (schema.maxLength !== undefined && value.length > (schema.maxLength as number))
      errors.push({ path, message: t('schema.maxLength', { value: String(schema.maxLength) }) });
    if (schema.pattern !== undefined) {
      try {
        if (!new RegExp(schema.pattern as string).test(value))
          errors.push({
            path,
            message: t('schema.pattern', { pattern: String(schema.pattern) }),
          });
      } catch {
        // Invalid regex in schema — skip silently
      }
    }
  }

  if (schema.items !== undefined && Array.isArray(value)) {
    const itemSchema = schema.items as Record<string, unknown>;
    value.forEach((item, idx) => {
      errors.push(...validateAgainstSchema(item, itemSchema, t, `${path}[${idx}]`));
    });
    if (schema.minItems !== undefined && value.length < (schema.minItems as number))
      errors.push({ path, message: t('schema.minItems', { count: String(schema.minItems) }) });
    if (schema.maxItems !== undefined && value.length > (schema.maxItems as number))
      errors.push({ path, message: t('schema.maxItems', { count: String(schema.maxItems) }) });
  }

  return errors;
}

// =============================================================================
// Highlight renderer
// =============================================================================

const TOKEN_CLASS: Record<JsonTokenKind, string> = {
  string_key: styles.tokKey,
  string_value: styles.tokString,
  number: styles.tokNumber,
  boolean: styles.tokBoolean,
  null: styles.tokNull,
  brace_open: styles.tokBrace,
  brace_close: styles.tokBrace,
  bracket_open: styles.tokBracket,
  bracket_close: styles.tokBracket,
  colon: styles.tokPunct,
  comma: styles.tokPunct,
  invalid: styles.tokInvalid,
};

function renderHighlight(
  text: string,
  tokens: JsonToken[],
  matchedIndices: ReadonlySet<number>,
): React.ReactNode {
  if (!text) return '\n';
  const nodes: React.ReactNode[] = [];
  let pos = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.from > pos) nodes.push(text.slice(pos, tok.from));
    const baseClass = TOKEN_CLASS[tok.kind];
    const cls = matchedIndices.has(i) ? `${baseClass} ${styles.tokMatch}` : baseClass;
    nodes.push(
      <span key={tok.from} className={cls}>
        {tok.text}
      </span>,
    );
    pos = tok.to;
  }

  if (pos < text.length) nodes.push(text.slice(pos));
  if (!text.endsWith('\n')) nodes.push('\n');
  return nodes;
}

// =============================================================================
// Component
// =============================================================================

export default function FormJsonEditor({
  id,
  label,
  value = '',
  disabled = false,
  schema,
  description,
  onChange,
}: Props) {
  const t = useTranslations('jsonEditor');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);

  const tokens = tokenizeJson(value);
  const isEmpty = !value.trim();

  // Parse + validate ─────────────────────────────────────────────────────────
  let parseError: string | null = null;
  let parsed: unknown;
  if (!isEmpty) {
    try {
      parsed = JSON.parse(value);
    } catch (err) {
      parseError = err instanceof Error ? err.message : t('parseError');
    }
  }

  const schemaErrors: SchemaViolation[] =
    parsed !== undefined && schema ? validateAgainstSchema(parsed, schema, t) : [];

  const isValid = isEmpty || (parseError === null && schemaErrors.length === 0);
  const allErrors: string[] = parseError
    ? [parseError]
    : schemaErrors.map((e) => t('footer.errorFormat', { path: e.path, message: e.message }));

  // Bracket matching ─────────────────────────────────────────────────────────
  const matchedIndices = new Set<number>();
  if (cursor !== null) {
    const tokenIdx = getBracketTokenAtCursor(tokens, cursor);
    if (tokenIdx !== -1) {
      const matchIdx = findMatchingBracket(tokens, tokenIdx);
      matchedIndices.add(tokenIdx);
      if (matchIdx !== -1) matchedIndices.add(matchIdx);
    }
  }

  // Callbacks ────────────────────────────────────────────────────────────────
  const syncScroll = useCallback(() => {
    if (highlightRef.current && textareaRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  const handleFormat = useCallback(() => {
    if (isEmpty) return;
    try {
      onChange?.(JSON.stringify(JSON.parse(value), null, 2));
    } catch {
      // Invalid JSON — footer already shows the error
    }
  }, [isEmpty, value, onChange]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange?.(e.target.value);
      setCursor(e.target.selectionStart ?? null);
    },
    [onChange],
  );

  const handleSelect = useCallback((e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    setCursor((e.target as HTMLTextAreaElement).selectionStart ?? null);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const { selectionStart: start, selectionEnd: end } = e.currentTarget;
        const newVal = `${value.slice(0, start)}  ${value.slice(end)}`;
        onChange?.(newVal);
        requestAnimationFrame(() => {
          textareaRef.current?.setSelectionRange(start + 2, start + 2);
        });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleFormat();
      }
    },
    [value, onChange, handleFormat],
  );

  return (
    <div className={styles.wrap}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {description && <InfoIcon description={description} />}
      </label>

      <div className={`${styles.editorWrap}${disabled ? ` ${styles.editorDisabled}` : ''}`}>
        {/* Toolbar */}
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.formatBtn}
            disabled={disabled || isEmpty || parseError !== null}
            onClick={handleFormat}
          >
            {t('toolbar.format')}
          </button>
        </div>

        {/* Editor: highlight layer + textarea */}
        <div className={styles.editorArea}>
          <div ref={highlightRef} className={styles.highlight} aria-hidden="true">
            {renderHighlight(value, tokens, matchedIndices)}
          </div>
          <textarea
            ref={textareaRef}
            id={id}
            className={styles.textarea}
            value={value}
            disabled={disabled}
            placeholder={t('placeholder')}
            onChange={handleChange}
            onSelect={handleSelect}
            onKeyDown={handleKeyDown}
            onScroll={syncScroll}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
          />
        </div>

        {/* Footer — validation status */}
        {!isEmpty && (
          <div className={`${styles.footer} ${isValid ? styles.footerValid : styles.footerError}`}>
            {isValid ? (
              <>
                <span className={styles.footerIcon}>✓</span> {t('footer.valid')}
              </>
            ) : (
              <ul className={styles.errorList}>
                {allErrors.map((msg) => (
                  <li key={msg} className={styles.errorItem}>
                    <span className={styles.footerIcon}>✗</span>
                    <span>{msg}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
