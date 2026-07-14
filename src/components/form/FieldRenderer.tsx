'use client';

import type React from 'react';
import type { FullPanelField } from '@/types/blueprint/propertyPanel';
import styles from '@/styles/components/form/FieldRenderer.module.scss';
import InfoIcon from './InfoIcon';
import FormTextInput from './FormTextInput';
import FormRichText from './FormRichText';
import FormReadonlyBadge from './FormReadonlyBadge';
import FormDatePicker from './FormDatePicker';
import FormSelect, { SelectItem } from './FormSelect';
import FormToggleRow from './FormToggleRow';
import FormTagInput from './FormTagInput';
import FormIconPicker from './FormIconPicker';
import FormColorPicker from './FormColorPicker';
import FormMultiSelect from './FormMultiSelect';
import FormExpressionEditor from './FormExpressionEditor';
import FormJsonEditor from './FormJsonEditor';

function LabelWithInfo({ label, description }: { label: string; description?: string }) {
  if (!description) return <>{label}</>;
  return (
    <>
      {label}
      <InfoIcon description={description} />
    </>
  );
}

function Field({ children }: { children: React.ReactNode }) {
  return <div className={styles.fieldWrap}>{children}</div>;
}

export default function FieldRenderer({
  field,
  onChange,
  fieldBindingKeys,
}: {
  field: FullPanelField;
  onChange?: (value: unknown) => void;
  fieldBindingKeys?: string[];
}) {
  const disabled = field.readOnly;
  const currentValue = field.value ?? field.defaultValue;
  const desc = field.description || undefined;
  const common = { id: field.id, label: field.label, disabled };

  switch (field.type) {
    case 'text_input':
      return (
        <Field>
          <FormTextInput
            id={field.id}
            disabled={disabled}
            labelText={<LabelWithInfo label={field.label} description={desc} />}
            value={String(currentValue ?? '')}
            onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          />
        </Field>
      );
    case 'rich_text':
      return (
        <Field>
          <FormRichText
            id={field.id}
            disabled={disabled}
            labelText={field.label}
            description={desc}
            value={String(currentValue ?? '')}
            onChange={onChange}
          />
        </Field>
      );
    case 'readonly_badge':
      return (
        <FormReadonlyBadge {...common} description={desc} value={String(currentValue ?? '')} />
      );
    case 'date_picker':
      return (
        <FormDatePicker
          {...common}
          label={field.label}
          description={desc}
          value={String(currentValue ?? '')}
          onChange={onChange}
        />
      );
    case 'dropdown':
      return (
        <Field>
          <FormSelect
            id={field.id}
            disabled={disabled}
            labelText={<LabelWithInfo label={field.label} description={desc} />}
            value={String(currentValue ?? '')}
            onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          >
            {(field.options ?? []).map((o) => (
              <SelectItem key={o.value} value={o.value} text={o.label} />
            ))}
          </FormSelect>
        </Field>
      );
    case 'toggle':
      return (
        <Field>
          <FormToggleRow
            id={field.id}
            disabled={disabled}
            label={field.label}
            description={desc}
            toggled={Boolean(currentValue)}
            onToggle={onChange ? (checked) => onChange(checked) : undefined}
          />
        </Field>
      );
    case 'tag_input':
      return (
        <FormTagInput
          {...common}
          label={field.label}
          description={desc}
          value={Array.isArray(currentValue) ? (currentValue as string[]) : []}
          onChange={onChange}
        />
      );
    case 'icon_picker':
      return (
        <FormIconPicker
          {...common}
          description={desc}
          value={String(currentValue ?? '')}
          onChange={onChange}
        />
      );
    case 'color_picker':
      return (
        <FormColorPicker
          {...common}
          description={desc}
          value={String(currentValue ?? '')}
          onChange={onChange}
        />
      );
    case 'multi_select':
      return (
        <Field>
          <FormMultiSelect
            {...common}
            label={<LabelWithInfo label={field.label} description={desc} />}
            value={Array.isArray(currentValue) ? (currentValue as string[]) : []}
            options={field.options}
            onChange={onChange}
          />
        </Field>
      );
    case 'expression_editor':
      return (
        <Field>
          <FormExpressionEditor
            id={field.id}
            label={field.label}
            disabled={disabled}
            description={desc}
            value={String(currentValue ?? '')}
            fieldBindingKeys={fieldBindingKeys}
            onChange={onChange}
          />
        </Field>
      );
    case 'json_editor':
      return (
        <Field>
          <FormJsonEditor
            id={field.id}
            label={field.label}
            disabled={disabled}
            description={desc}
            value={String(currentValue ?? '')}
            onChange={onChange}
          />
        </Field>
      );
    default:
      return null;
  }
}
