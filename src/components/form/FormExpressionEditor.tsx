'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { EXPRESSION_FUNCTIONS } from '@/lib/blueprint/expressionFunctions';
import InfoIcon from './InfoIcon';
import styles from '@/styles/components/form/FormExpressionEditor.module.scss';

interface Props {
  id: string;
  label: string;
  value?: string;
  disabled?: boolean;
  placeholder?: string;
  fieldBindingKeys?: string[];
  description?: string;
  onChange?: (value: string) => void;
}

// =============================================================================
// Toolbar dropdown items (built at runtime so labels can be translated)
// =============================================================================
type OperatorItem = { label: string; insert: string };

function buildOperators(t: ReturnType<typeof useTranslations<'expressionEditor'>>): OperatorItem[] {
  return [
    { label: t('operators.and'), insert: ' AND ' },
    { label: t('operators.or'), insert: ' OR ' },
    { label: t('operators.not'), insert: 'NOT ' },
    { label: t('operators.eq'), insert: ' == ' },
    { label: t('operators.ne'), insert: ' != ' },
    { label: t('operators.gt'), insert: ' > ' },
    { label: t('operators.lt'), insert: ' < ' },
    { label: t('operators.gte'), insert: ' >= ' },
    { label: t('operators.lte'), insert: ' <= ' },
    { label: t('operators.add'), insert: ' + ' },
    { label: t('operators.sub'), insert: ' - ' },
    { label: t('operators.mul'), insert: ' * ' },
    { label: t('operators.div'), insert: ' / ' },
  ];
}

// Sub-component: toolbar dropdown
function ToolbarDropdown({
  label,
  items,
  emptyLabel,
  disabled,
  onSelect,
}: {
  label: string;
  items: { label: string; insert: string }[];
  emptyLabel: string;
  disabled?: boolean;
  onSelect: (insert: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className={styles.dropdown} ref={wrapRef}>
      <button
        type="button"
        className={styles.dropdownTrigger}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        {label} <span className={styles.caret}>▾</span>
      </button>
      {open && (
        <div className={styles.dropdownMenu}>
          {items.length === 0 ? (
            <span className={styles.dropdownEmpty}>{emptyLabel}</span>
          ) : (
            items.map((item) => (
              <button
                key={item.label}
                type="button"
                className={styles.dropdownItem}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(item.insert);
                  setOpen(false);
                }}
              >
                {item.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Tokenizer — pure, no external dependencies
// =============================================================================
const KNOWN_FUNCTIONS = new Set(EXPRESSION_FUNCTIONS.map((fn) => fn.name.toUpperCase()));

// AND / OR / IN are binary infix operators — same slot as <, >, ==, etc.
const INFIX_KEYWORD_OPS = new Set(['AND', 'OR', 'IN']);
// TRUE / FALSE / NULL are literal values — never field identifiers
const LITERAL_KEYWORDS = new Set(['TRUE', 'FALSE', 'NULL']);
// Structural / prefix keywords
const CLAUSE_KEYWORDS = new Set(['NOT', 'IF', 'THEN', 'ELSE']);

const RESERVED_WORDS = new Set([
  'RETURN',
  'VAR',
  'LET',
  'CONST',
  'FUNCTION',
  'CLASS',
  'IMPORT',
  'EXPORT',
  'NEW',
  'DELETE',
  'TYPEOF',
  'INSTANCEOF',
  'VOID',
  'YIELD',
  'AWAIT',
  'ASYNC',
  'SWITCH',
  'CASE',
  'BREAK',
  'CONTINUE',
  'FOR',
  'WHILE',
  'DO',
  'TRY',
  'CATCH',
  'FINALLY',
  'THROW',
  'WITH',
  'DEBUGGER',
  'THIS',
  'SUPER',
]);

type TokenKind =
  | 'string'
  | 'number'
  | 'operator'
  | 'open'
  | 'close'
  | 'comma'
  | 'keyword'
  | 'literal'
  | 'function'
  | 'operand'
  | 'invalid';

interface ExprToken {
  from: number;
  to: number;
  kind: TokenKind;
  text: string;
}

function tokenizeExpression(text: string): ExprToken[] {
  const tokens: ExprToken[] = [];
  let i = 0;
  while (i < text.length) {
    if (/\s/.test(text[i])) {
      i++;
      continue;
    }

    const q = text[i];
    if (q === "'" || q === '"') {
      const start = i++;
      while (i < text.length && text[i] !== q) i++;
      if (i < text.length) i++;
      tokens.push({ from: start, to: i, kind: 'string', text: text.slice(start, i) });
      continue;
    }

    const numM = text.slice(i).match(/^\d+(\.\d+)?/);
    if (numM) {
      tokens.push({ from: i, to: i + numM[0].length, kind: 'number', text: numM[0] });
      i += numM[0].length;
      continue;
    }

    const op2 = text.slice(i, i + 2);
    if (['==', '!=', '<=', '>='].includes(op2)) {
      tokens.push({ from: i, to: i + 2, kind: 'operator', text: op2 });
      i += 2;
      continue;
    }
    if ('<>+-*/%'.includes(text[i])) {
      tokens.push({ from: i, to: i + 1, kind: 'operator', text: text[i] });
      i++;
      continue;
    }

    if (text[i] === '(') { tokens.push({ from: i, to: i + 1, kind: 'open', text: '(' }); i++; continue; } // prettier-ignore
    if (text[i] === ')') { tokens.push({ from: i, to: i + 1, kind: 'close', text: ')' }); i++; continue; } // prettier-ignore
    if (text[i] === ',') { tokens.push({ from: i, to: i + 1, kind: 'comma', text: ',' }); i++; continue; } // prettier-ignore

    const idM = text.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (idM) {
      const word = idM[0];
      const upper = word.toUpperCase();
      const isFunc = text[i + word.length] === '(';
      let kind: TokenKind;
      if (isFunc) kind = 'function';
      else if (INFIX_KEYWORD_OPS.has(upper)) kind = 'operator';
      else if (LITERAL_KEYWORDS.has(upper)) kind = 'literal';
      else if (CLAUSE_KEYWORDS.has(upper)) kind = 'keyword';
      else kind = 'operand';
      tokens.push({ from: i, to: i + word.length, kind, text: word });
      i += word.length;
      continue;
    }

    tokens.push({ from: i, to: i + 1, kind: 'invalid', text: text[i] });
    i++;
  }
  return tokens;
}

// =============================================================================
// Linter — pure function
// =============================================================================
interface Diagnostic {
  from: number;
  to: number;
  message: string;
}

type TExpr = (key: string, params?: Record<string, string>) => string;

function lintExpression(text: string, knownKeys: string[], t: TExpr): Diagnostic[] {
  const tokens = tokenizeExpression(text);
  const diags: Diagnostic[] = [];
  let depth = 0;
  let lastOpenPos = 0;
  let prev: ExprToken | null = null;

  const isValueEnd = (k: TokenKind) =>
    k === 'operand' || k === 'string' || k === 'number' || k === 'close' || k === 'literal';
  const isValueStart = (k: TokenKind) =>
    k === 'operand' || k === 'string' || k === 'number' || k === 'function' || k === 'literal';

  for (const tok of tokens) {
    if (tok.kind === 'invalid')
      diags.push({
        from: tok.from,
        to: tok.to,
        message: t('lint.unexpectedChar', { text: tok.text }),
      });

    if (tok.kind === 'operand') {
      const upper = tok.text.toUpperCase();
      if (RESERVED_WORDS.has(upper))
        diags.push({
          from: tok.from,
          to: tok.to,
          message: t('lint.reservedWord', { text: tok.text }),
        });
      else if (!knownKeys.includes(tok.text))
        diags.push({
          from: tok.from,
          to: tok.to,
          message: t('lint.unknownIdentifier', { text: tok.text }),
        });
    }

    if (tok.kind === 'function' && !KNOWN_FUNCTIONS.has(tok.text.toUpperCase()))
      diags.push({
        from: tok.from,
        to: tok.to,
        message: t('lint.unknownFunction', { text: tok.text }),
      });

    if (tok.kind === 'open') {
      depth++;
      lastOpenPos = tok.from;
    }
    if (tok.kind === 'close') {
      depth--;
      if (depth < 0) {
        diags.push({ from: tok.from, to: tok.to, message: t('lint.unexpectedClose') });
        depth = 0;
      }
    }

    if (prev !== null && isValueEnd(prev.kind) && isValueStart(tok.kind))
      diags.push({
        from: tok.from,
        to: tok.to,
        message: t('lint.missingOperator', { text: tok.text }),
      });

    // IF / NOT directly after a value means two disconnected expressions
    if (
      prev !== null &&
      tok.kind === 'keyword' &&
      isValueEnd(prev.kind) &&
      (tok.text.toUpperCase() === 'IF' || tok.text.toUpperCase() === 'NOT')
    ) {
      diags.push({
        from: tok.from,
        to: tok.to,
        message: t('lint.unexpectedKeyword', { text: tok.text.toUpperCase() }),
      });
    }

    prev = tok;
  }

  if (depth > 0)
    diags.push({ from: lastOpenPos, to: lastOpenPos + 1, message: t('lint.unclosedParen') });

  return diags;
}

// =============================================================================
// Highlight renderer — coloured spans + wavy-underline squiggles
// =============================================================================
const TOKEN_CLASS: Partial<Record<TokenKind, string>> = {
  keyword: styles.tokKeyword,
  literal: styles.tokKeyword,
  function: styles.tokFunction,
  string: styles.tokString,
  number: styles.tokNumber,
  operator: styles.tokOperator,
  operand: styles.tokOperand,
  invalid: styles.tokInvalid,
};

function renderHighlight(value: string, diagnostics: Diagnostic[]): React.ReactNode {
  if (!value) return '\n';
  const tokens = tokenizeExpression(value);
  const errorMessages = new Map(diagnostics.map((d) => [d.from, d.message]));
  const result: React.ReactNode[] = [];
  let pos = 0;

  for (const tok of tokens) {
    if (tok.from > pos) result.push(value.slice(pos, tok.from));
    const errorMsg = errorMessages.get(tok.from);
    const cls = [TOKEN_CLASS[tok.kind], errorMsg ? styles.tokError : ''].filter(Boolean).join(' ');
    result.push(
      <span key={tok.from} className={cls || undefined} title={errorMsg}>
        {tok.text}
      </span>,
    );
    pos = tok.to;
  }

  if (pos < value.length) result.push(value.slice(pos));
  result.push('\n'); // keeps highlight div height equal to textarea on trailing newline
  return result;
}

// =============================================================================
// Autocomplete helpers
// =============================================================================
type AcOption = { label: string; insert: string; detail?: string };

function getWordAt(text: string, cursor: number): { word: string; start: number } {
  let start = cursor;
  while (start > 0 && /[A-Za-z0-9_]/.test(text[start - 1])) start--;
  return { word: text.slice(start, cursor), start };
}

function getAcOptions(word: string, fieldKeys: string[]): AcOption[] {
  const lower = word.toLowerCase();
  const fields = fieldKeys
    .filter((k) => k.toLowerCase().includes(lower))
    .map((k) => ({ label: k, insert: k }));
  const fns = EXPRESSION_FUNCTIONS.filter((fn) => fn.name.toLowerCase().startsWith(lower)).map(
    (fn) => ({ label: fn.name, insert: `${fn.name}(`, detail: fn.signature }),
  );
  return [...fields, ...fns].slice(0, 12);
}

// =============================================================================
// Component
// =============================================================================
export default function FormExpressionEditor({
  id,
  label,
  value = '',
  disabled = false,
  placeholder,
  fieldBindingKeys = [],
  description,
  onChange,
}: Props) {
  const t = useTranslations('expressionEditor');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const [showFooter, setShowFooter] = useState(false);
  const [acOptions, setAcOptions] = useState<AcOption[]>([]);
  const [acIndex, setAcIndex] = useState(0);
  const [acWordStart, setAcWordStart] = useState(0);
  const [tooltip, setTooltip] = useState<{ message: string; x: number; y: number } | null>(null);

  // Diagnostics derived inline — always fresh, no stale-state risk
  const diagnostics = lintExpression(value, fieldBindingKeys, t);

  const syncScroll = useCallback(() => {
    if (highlightRef.current && textareaRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  const closeAc = useCallback(() => setAcOptions([]), []);

  const applyAc = useCallback(
    (opt: AcOption) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const cursor = textarea.selectionStart ?? value.length;
      const newVal = value.slice(0, acWordStart) + opt.insert + value.slice(cursor);
      onChange?.(newVal);
      setAcOptions([]);
      setShowFooter(true);
      requestAnimationFrame(() => {
        const newPos = acWordStart + opt.insert.length;
        textarea.setSelectionRange(newPos, newPos);
        textarea.focus();
      });
    },
    [value, acWordStart, onChange],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newVal = e.target.value;
      setShowFooter(true);
      onChange?.(newVal);
      const cursor = e.target.selectionStart ?? newVal.length;
      const { word, start } = getWordAt(newVal, cursor);
      if (word.length > 0) {
        const opts = getAcOptions(word, fieldBindingKeys);
        setAcOptions(opts);
        setAcWordStart(start);
        setAcIndex(0);
      } else {
        setAcOptions([]);
      }
    },
    [onChange, fieldBindingKeys],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (acOptions.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setAcIndex((i) => Math.min(i + 1, acOptions.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setAcIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applyAc(acOptions[acIndex]);
      } else if (e.key === 'Escape') {
        closeAc();
      }
    },
    [acOptions, acIndex, applyAc, closeAc],
  );

  const handleInsert = useCallback(
    (text: string) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const { selectionStart, selectionEnd } = textarea;
      const newVal = value.slice(0, selectionStart) + text + value.slice(selectionEnd);
      onChange?.(newVal);
      setShowFooter(true);
      requestAnimationFrame(() => {
        const newPos = selectionStart + text.length;
        textarea.setSelectionRange(newPos, newPos);
        textarea.focus();
      });
    },
    [value, onChange],
  );

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLTextAreaElement>) => {
    const highlight = highlightRef.current;
    if (!highlight) return;
    // elementsFromPoint returns ALL elements at this point ordered top→bottom,
    // including those behind the textarea, so we can find highlight spans.
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const span = elements.find(
      (el) => el.tagName === 'SPAN' && highlight.contains(el) && (el as HTMLElement).title,
    ) as HTMLElement | undefined;
    setTooltip(span?.title ? { message: span.title, x: e.clientX, y: e.clientY } : null);
  }, []);

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  const handleValidate = useCallback(() => {
    setShowFooter(true);
    textareaRef.current?.focus();
  }, []);

  const isEmpty = value.trim().length === 0;
  const isValid = !isEmpty && diagnostics.length === 0;

  const operators = buildOperators(t);
  const fieldItems = fieldBindingKeys.map((k) => ({ label: k, insert: k }));
  const funcItems = EXPRESSION_FUNCTIONS.map((fn) => ({
    label: t('toolbar.functionLabel', { name: fn.name, signature: fn.signature }),
    insert: `${fn.name}(`,
  }));

  return (
    <div className={styles.wrap}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {description && <InfoIcon description={description} />}
      </label>

      <div className={`${styles.editorWrap}${disabled ? ` ${styles.editorDisabled}` : ''}`}>
        {/* Toolbar */}
        <div className={styles.toolbar}>
          <ToolbarDropdown
            label={t('toolbar.fields')}
            items={fieldItems}
            emptyLabel={t('toolbar.noItems')}
            disabled={disabled}
            onSelect={handleInsert}
          />
          <ToolbarDropdown
            label={t('toolbar.functions')}
            items={funcItems}
            emptyLabel={t('toolbar.noItems')}
            disabled={disabled}
            onSelect={handleInsert}
          />
          <ToolbarDropdown
            label={t('toolbar.operators')}
            items={operators}
            emptyLabel={t('toolbar.noItems')}
            disabled={disabled}
            onSelect={handleInsert}
          />
          <button
            type="button"
            className={styles.validateBtn}
            disabled={disabled || isEmpty}
            onClick={handleValidate}
          >
            {t('toolbar.validate')}
          </button>
        </div>

        {/* Editor: highlight layer + textarea stacked */}
        <div className={styles.editorArea}>
          {/* Syntax highlight + error squiggles rendered behind the textarea */}
          <div ref={highlightRef} className={styles.highlight} aria-hidden="true">
            {renderHighlight(value, diagnostics)}
          </div>

          {/* Transparent-text textarea — visible caret, invisible text (highlight layer shows through) */}
          <textarea
            ref={textareaRef}
            id={id}
            className={styles.textarea}
            value={value}
            disabled={disabled}
            placeholder={placeholder ?? t('placeholder')}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onScroll={syncScroll}
            onBlur={closeAc}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
          />

          {/* Error tooltip */}
          {tooltip && (
            <div
              className={styles.errorTooltip}
              style={{ position: 'fixed', left: tooltip.x + 12, top: tooltip.y - 8 }}
            >
              {tooltip.message}
            </div>
          )}

          {/* Autocomplete dropdown */}
          {acOptions.length > 0 && (
            <ul className={styles.acDropdown} role="listbox">
              {acOptions.map((opt, i) => (
                <li
                  key={opt.label}
                  role="option"
                  aria-selected={i === acIndex}
                  className={`${styles.acItem}${i === acIndex ? ` ${styles.acItemActive}` : ''}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyAc(opt);
                  }}
                >
                  <span>{opt.label}</span>
                  {opt.detail && <span className={styles.acDetail}>{opt.detail}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer — validation status */}
        {(showFooter || !isEmpty) && (
          <div className={`${styles.footer} ${isValid ? styles.footerValid : styles.footerError}`}>
            {isValid ? (
              <>
                <span className={styles.footerIcon}>✓</span> {t('footer.valid')}
              </>
            ) : isEmpty ? (
              <>
                <span className={styles.footerIcon}>✗</span> {t('footer.empty')}
              </>
            ) : (
              <ul className={styles.errorList}>
                {diagnostics.map((d) => (
                  <li key={`${d.from}:${d.message}`} className={styles.errorItem}>
                    <span className={styles.footerIcon}>✗</span>
                    <span>{d.message}</span>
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
