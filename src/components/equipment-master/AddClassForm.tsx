'use client';

import React, { useState } from 'react';
import EquipmentButton from './EquipmentButton';
import { FormInput, FormTextarea, FormSelect, FormCheckbox } from './FormFields';
import styles from './AddClassForm.module.scss';
import { type EquipmentClassDefinition, type CreateEquipmentClassRequest } from './equipmentClassesData';
import { checkEquipmentClassExists } from '@/lib/equipment/api';


interface AddClassFormProps {
  onClose: () => void;
  onSubmit: (newClass: CreateEquipmentClassRequest) => void;
  initialData?: EquipmentClassDefinition;
}



const DOMAIN_FLAGS = ['MES', 'CMMS', 'GMP', 'LES', 'LIMS'] as const;

const AddClassForm = ({ onClose, onSubmit, initialData }: AddClassFormProps) => {
  const isEdit = !!initialData;
  const isDefault = initialData?.classCode === 'default';


  const [name, setName] = useState(initialData?.name ?? '');
  const [classCode, setClassCode] = useState(initialData?.classCode ?? '');
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [calIntervalDays, setCalIntervalDays] = useState(initialData?.calibrationIntervalDaysDefault != null ? String(initialData.calibrationIntervalDaysDefault) : '');
  const [pmIntervalDaysDefault, setPmIntervalDaysDefault] = useState(initialData?.pmIntervalDaysDefault != null ? String(initialData.pmIntervalDaysDefault) : '');
  const [requalificationIntervalDaysDefault, setRequalificationIntervalDaysDefault] = useState(initialData?.requalificationIntervalDaysDefault != null ? String(initialData.requalificationIntervalDaysDefault) : '');
  const [criticalityClass, setCriticalityClass] = useState<'CRITICAL' | 'NON_CRITICAL'>((initialData?.criticalityDefault as 'CRITICAL' | 'NON_CRITICAL') ?? 'NON_CRITICAL');
  const [gxpDefault, setGxpDefault] = useState<string>(initialData?.gxpDefault ?? 'NON_GMP');
  const [domainFlags, setDomainFlags] = useState<Set<string>>(() => {
    if (initialData?.domainFlagDefaults) {
      return new Set(initialData.domainFlagDefaults);
    }
    return new Set();
  });

  const [classCodeError, setClassCodeError] = useState('');
  const [nameError, setNameError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleNameBlur = async () => {
    if (isEdit || !name.trim()) return;
    try {
      const { nameExists } = await checkEquipmentClassExists({ name: name.trim(), classCode: classCode.trim() || '_' });
      if (nameExists) setNameError('Name already exists');
    } catch { /* allow proceeding */ }
  };

  const handleClassCodeBlur = async () => {
    if (isEdit || !classCode.trim()) return;
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(classCode.trim())) {
      setClassCodeError('Class code must start with a letter and contain only letters, digits, or underscores');
      return;
    }
    try {
      const { classCodeExists } = await checkEquipmentClassExists({ name: name.trim() || '_', classCode: classCode.trim() });
      if (classCodeExists) setClassCodeError('Class code already exists');
    } catch { /* allow proceeding */ }
  };

  const handleCreate = async () => {
    setClassCodeError('');
    setNameError('');

    if (!name.trim()) {
      setNameError('Name is required');
      return;
    }
    if (!classCode.trim()) {
      setClassCodeError('Class code is required');
      return;
    }
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(classCode.trim())) {
      setClassCodeError('Class code must start with a letter and contain only letters, digits, or underscores');
      return;
    }

    if (!isEdit) {
      setSubmitting(true);
      try {
        const result = await checkEquipmentClassExists({
          name: name.trim(),
          classCode: classCode.trim(),
        });
        if (result.classCodeExists) {
          setClassCodeError('Class code already exists');
          setSubmitting(false);
          return;
        }
        if (result.nameExists) {
          setNameError('Name already exists');
          setSubmitting(false);
          return;
        }
      } catch {
        // If check fails, allow proceeding
      }
      setSubmitting(false);
    }

    const resolvedCode = (classCode.trim() || name.trim().toLowerCase().replace(/\s+/g, '_')) || `class_${Date.now()}`;
    const newClass: CreateEquipmentClassRequest = {
      name: name.trim() || 'Unnamed Class',
      description: description.trim(),
      classCode: resolvedCode,
      domainFlagDefaults: Array.from(domainFlags),
      calibrationIntervalDaysDefault: parseInt(calIntervalDays, 10) || null,
      pmIntervalDaysDefault: parseInt(pmIntervalDaysDefault, 10) || null,
      requalificationIntervalDaysDefault: parseInt(requalificationIntervalDaysDefault, 10) || null,
      criticalityDefault: criticalityClass,
      gxpDefault: gxpDefault,
      customProperties: null,
    };
    onSubmit(newClass);
    onClose();
  };

  return (
<div className={styles.wrapper}>
      {/* CONTENT */}
      <div className={styles.content}>
            <FormInput
              id="class-name"
              label="Name"
              required
              placeholder="Enter class name"
              value={name}
              onChange={(v) => { setName(v); setNameError(''); }}
              onBlur={handleNameBlur}
              disabled={isDefault}
              error={nameError}
            />

            <FormInput
              id="class-code"
              label="Class Code"
              required
              placeholder="Enter class code"
              value={classCode}
              onChange={(v) => { setClassCode(v); setClassCodeError(''); }}
              onBlur={handleClassCodeBlur}
              disabled={isEdit || isDefault}
              error={classCodeError}
            />

            <FormTextarea
              label="Description"
              placeholder="Enter description"
              value={description}
              onChange={(v) => setDescription(v)}
            />

            <FormSelect
              id="criticality-class"
              label="Criticality Class"
              value={criticalityClass}
              onChange={(v) => setCriticalityClass(v as 'CRITICAL' | 'NON_CRITICAL')}
              options={[
                { value: 'CRITICAL', label: 'Critical' },
                { value: 'NON_CRITICAL', label: 'Non Critical' },
              ]}
            />

            <FormSelect
              id="gxp-default"
              label="GxP Default"
              value={gxpDefault}
              onChange={(v) => setGxpDefault(v)}
              options={[
                { value: 'GMP', label: 'GMP' },
                { value: 'NON_GMP', label: 'Non GMP' },
              ]}
            />

            <FormInput id="calibration-interval" label="Calibration Interval (days)" value={calIntervalDays} onChange={(v) => { if (/^\d*$/.test(v)) setCalIntervalDays(v); }} />

            <FormInput id="pm-interval-days" label="PM Interval (days)" value={pmIntervalDaysDefault} onChange={(v) => { if (/^\d*$/.test(v)) setPmIntervalDaysDefault(v); }} />

            <FormInput id="requalif-interval-days" label="Requalification Interval (days)" value={requalificationIntervalDaysDefault} onChange={(v) => { if (/^\d*$/.test(v)) setRequalificationIntervalDaysDefault(v); }} />

            <p className={styles.helper}>
              Select which domain flags apply to this equipment class.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
              {DOMAIN_FLAGS.map((flag) => (
                <FormCheckbox
                  key={flag}
                  id={`domain-flag-${flag}`}
                  label={flag}
                  checked={domainFlags.has(flag)}
                  onChange={(checked) => {
                    setDomainFlags((prev) => {
                      const next = new Set(prev);
                      if (checked) next.add(flag);
                      else next.delete(flag);
                      return next;
                    });
                  }}
                />
              ))}
            </div>
      </div>

      {/* FOOTER */}
      <div className={styles.footer}>
        <div className={styles.footerGroup}>
          <EquipmentButton label="Cancel" onClick={onClose} />
        </div>

        <div className={styles.footerGroup}>
          <EquipmentButton
            label={submitting ? 'Submitting...' : isEdit ? 'Save Changes' : 'Create Class'}
            onClick={handleCreate}
            disabled={!name.trim() || !classCode.trim() || submitting}
          />
        </div>
      </div>
      </div>
  );
};

export default AddClassForm;