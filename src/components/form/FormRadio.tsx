'use client';

import { RadioButtonGroup, RadioButton } from '@carbon/react';
import type { SelectOption } from '@/types/blueprint/propertyPanel';
import styles from '@/styles/components/form/FormRadio.module.scss';

type Props = {
  id: string;
  labelText: React.ReactNode;
  options: SelectOption[];
  defaultSelected?: string;
  valueSelected?: string;
  onChange?: (
    value: string | number | undefined,
    name: string,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => void;
  disabled?: boolean;
};

export default function FormRadio({
  id,
  labelText,
  options,
  defaultSelected,
  valueSelected,
  onChange,
  disabled,
}: Props) {
  return (
    <div className={styles.wrap}>
      <span className={styles.legend}>{labelText}</span>
      <RadioButtonGroup
        name={id}
        defaultSelected={defaultSelected}
        valueSelected={valueSelected}
        {...(onChange && { onChange })}
        disabled={disabled}
      >
        {options.map((o) => (
          <RadioButton key={o.value} labelText={o.label} value={o.value} />
        ))}
      </RadioButtonGroup>
    </div>
  );
}
