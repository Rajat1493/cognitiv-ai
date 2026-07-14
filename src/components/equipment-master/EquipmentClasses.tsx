'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ArrowLeft, SidePanelClose, SidePanelOpen } from '@carbon/react/icons';
import { SkeletonText, Modal } from '@carbon/react';
import { FormInput } from './FormFields';
import EquipmentClassToolbar from './EquipmentClassToolbar';
import EquipmentAccordion from './EquipmentAccordion';
import EquipmentClassDetail from './EquipmentClassDetail';
import styles from './Equipmentmaster.module.scss';
import EquipmentButton from './EquipmentButton';
import EquipmentPanel from './EquipmentPanel';
import AddClassForm from './AddClassForm';
import type { EquipmentClassDefinition, CreateEquipmentClassRequest } from './equipmentClassesData';
import { useEquipmentClasses, createEquipmentClass, updateEquipmentClass, checkEquipmentClassExists } from '@/lib/equipment/api';
import type { EquipmentClassSortBy, SortDirection, ActiveStatus, TemplateStatus } from '@/types/equipment';
import EquipmentToast, { type ToastMessage } from './EquipmentToast';
import VersionHistoryPage from './lifecycle-editor/version-history';
import { listEquipmentVersions, getEquipmentVersion } from './lifecycle-editor/version-history/api/equipmentVersionsApi';
import EquipmentVersionDetailPane from './lifecycle-editor/version-history/components/EquipmentVersionDetailPane';
import type { LifecycleClassTemplateResponse } from '@/types/lifecycle';
import LifecycleTemplateEditor from './lifecycle-editor/LifecycleTemplateEditor';


export interface classNode {
  id: string;
  title: string;
  subtitle?: string;
  active?: boolean;
  children?: classNode[];
}

export default function EquipmentClasses() {
  const [activeId, setActiveId] = useState<string>('');
  const [addClassOpen, setAddClassOpen] = useState(false);
  const [editClass, setEditClass] = useState<EquipmentClassDefinition | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<EquipmentClassDefinition | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [duplicateSource, setDuplicateSource] = useState<EquipmentClassDefinition | null>(null);
  const [dupName, setDupName] = useState('');
  const [dupCode, setDupCode] = useState('');
  const [dupNameError, setDupNameError] = useState('');
  const [dupCodeError, setDupCodeError] = useState('');
  const [dupSubmitting, setDupSubmitting] = useState(false);
  const [lifecycleClassId, setLifecycleClassId] = useState<string | null>(null);
  const [lifecycleTemplateData, setLifecycleTemplateData] = useState<LifecycleClassTemplateResponse | null>(null);
  const [versionHistoryClass, setVersionHistoryClass] = useState<EquipmentClassDefinition | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [classesPanelCollapsed, setClassesPanelCollapsed] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ActiveStatus>('active');
  const [selectedDomainFlags, setSelectedDomainFlags] = useState<string[]>([]);
  const [templateStatusFilter, setTemplateStatusFilter] = useState<TemplateStatus | undefined>(undefined);
  const [sortBy, setSortBy] = useState<EquipmentClassSortBy>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [searchInput]);

  const { data: classesData, isLoading, mutate } = useEquipmentClasses({
    search: debouncedSearch || undefined,
    sortBy,
    sortDirection,
    status: activeFilter,
    domainFlags: selectedDomainFlags.length > 0 ? selectedDomainFlags : undefined,
    templateStatus: templateStatusFilter,
  });
  const classes = classesData?.content ?? [];

  const activeClass: EquipmentClassDefinition | undefined = classes.find(
    (cls) => cls.classCode === (activeId || classes[0]?.classCode),
  );

  useEffect(() => {
    if (!activeId && classes.length > 0) {
      setActiveId(classes[0].classCode);
    }
  }, [activeId, classes]);

  const handleOpenDuplicate = (cls: EquipmentClassDefinition) => {
    setDuplicateSource(cls);
    setDupName(`${cls.name} (Copy)`);
    setDupCode('');
    setDupNameError('');
    setDupCodeError('');
  };

  const handleConfirmDuplicate = async () => {
    if (!duplicateSource || !dupName.trim() || !dupCode.trim()) return;
    setDupNameError('');
    setDupCodeError('');
    setDupSubmitting(true);
    try {
      const { nameExists, classCodeExists } = await checkEquipmentClassExists({
        name: dupName.trim(),
        classCode: dupCode.trim(),
      });
      if (nameExists || classCodeExists) {
        if (nameExists) setDupNameError('A class with this name already exists.');
        if (classCodeExists) setDupCodeError('A class with this code already exists.');
        setDupSubmitting(false);
        return;
      }
      const duplicated: CreateEquipmentClassRequest = {
        name: dupName.trim(),
        description: duplicateSource.description,
        classCode: dupCode.trim(),
        domainFlagDefaults: duplicateSource.domainFlagDefaults ?? [],
        calibrationIntervalDaysDefault: duplicateSource.calibrationIntervalDaysDefault,
        pmIntervalDaysDefault: duplicateSource.pmIntervalDaysDefault,
        requalificationIntervalDaysDefault: duplicateSource.requalificationIntervalDaysDefault,
        criticalityDefault: duplicateSource.criticalityDefault,
        gxpDefault: duplicateSource.gxpDefault,
        customProperties: duplicateSource.customProperties,
      };
      await createEquipmentClass(duplicated);
      mutate();
      setActiveId(duplicated.classCode);
      setDuplicateSource(null);
    } catch {
      setToasts((prev) => [...prev, { id: Date.now().toString(), kind: 'error', title: 'Unable to duplicate class', subtitle: 'Something went wrong while duplicating the class.' }]);
    } finally {
      setDupSubmitting(false);
    }
  };

  const handleUpdateClass = (updated: CreateEquipmentClassRequest) => {
    const target = classes.find((c) => c.classCode === updated.classCode);
    if (!target) return;
    const { description, ...rest } = updated;
    const payload = target.isSystemClass ? rest : updated;
    updateEquipmentClass(target.id, payload)
      .then(() => mutate())
      .catch(() => {
        setToasts((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            kind: 'error',
            title: 'Unable to update equipment class',
            subtitle: 'Something went wrong while updating the class.',
          },
        ]);
      });
    // Optimistic update
    mutate(
      {
        ...classesData!,
        content: classes.map((c) =>
          c.classCode === updated.classCode
            ? {
                ...c,
                name: updated.name,
                description: updated.description,
                calibrationIntervalDaysDefault: updated.calibrationIntervalDaysDefault,
                pmIntervalDaysDefault: updated.pmIntervalDaysDefault,
                requalificationIntervalDaysDefault: updated.requalificationIntervalDaysDefault,
                criticalityDefault: updated.criticalityDefault,
                gxpDefault: updated.gxpDefault,
              }
            : c,
        ),
      },
      false,
    );
    setActiveId(updated.classCode);
  };

  const handleAddClass = (newClass: CreateEquipmentClassRequest) => {
    createEquipmentClass(newClass)
      .then(() => mutate())
      .catch(() => {
        setToasts((prev) => [...prev, { id: Date.now().toString(), kind: 'error', title: 'Unable to add equipment class', subtitle: 'Something went wrong while creating the class.' }]);
      });
    setActiveId(newClass.classCode);
  };

  const handleBack = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('allclasses');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const lifecycleClass = lifecycleClassId
    ? classes.find((c) => c.id === lifecycleClassId)
    : undefined;

  // ── Full-page lifecycle editor takeover ──────────────────────────────
  if (lifecycleClassId && lifecycleClass) {
    return (
      <LifecycleTemplateEditor
        templateId={lifecycleClass.id}
        equipmentClass={lifecycleClass.name}
        lifecycleTemplateData={lifecycleTemplateData}
        onClose={() => { setLifecycleClassId(null); setLifecycleTemplateData(null); }}
      />
    );
  }

  // ── Full-page version history takeover ──────────────────────────────
  if (versionHistoryClass) {
    return (
      <VersionHistoryPage
        templateId={versionHistoryClass.id}
        equipmentClassName={versionHistoryClass.name}
        breadcrumbs={['Equipment Classes', versionHistoryClass.name, 'Version History']}
        listVersionsFn={listEquipmentVersions}
        getVersionFn={getEquipmentVersion}
        hideCompare
        hideRestore
        showFilters
        hideLookupBar
        renderDetailPane={(props) => <EquipmentVersionDetailPane {...props} />}
        onClose={() => setVersionHistoryClass(null)}
      />
    );
  }

  return (
    <>
    <EquipmentToast toasts={toasts} onClose={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
    <section className={styles.card} style={{marginBottom: 'var(--spacing-16)',display:'flex', justifyContent:'space-between',flexDirection:'row', alignItems:'center'}}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to Equipment Master"
            style={{
              all: 'unset',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              color: 'var(--color-text-primary)',
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <div className={styles.title}>Equipment Classes</div>
        </div>
        <EquipmentButton label="Add Class" onClick={() => setAddClassOpen(true)} />
    </section>
    <EquipmentPanel open={addClassOpen} title="Add New Class" onClose={() => setAddClassOpen(false)}>
      <AddClassForm onClose={() => setAddClassOpen(false)} onSubmit={handleAddClass} />
    </EquipmentPanel>
    <EquipmentPanel open={!!editClass} title="Edit Class" onClose={() => setEditClass(null)}>
      {editClass && (
        <AddClassForm
          onClose={() => setEditClass(null)}
          onSubmit={handleUpdateClass}
          initialData={editClass}
        />
      )}
    </EquipmentPanel>
    <EquipmentPanel
      open={!!duplicateSource}
      title="Duplicate Class"
      onClose={() => setDuplicateSource(null)}
      footer={
        <>
          <EquipmentButton label="Cancel" onClick={() => setDuplicateSource(null)} />
          <EquipmentButton
            label={dupSubmitting ? 'Duplicating...' : 'Duplicate'}
            onClick={handleConfirmDuplicate}
            disabled={!dupName.trim() || !dupCode.trim() || dupSubmitting}
          />
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
        <FormInput
          id="dup-name"
          label="Name"
          required
          placeholder="Enter name"
          value={dupName}
          onChange={(v) => { setDupName(v); setDupNameError(''); }}
          error={dupNameError}
        />
        <FormInput
          id="dup-code"
          label="Class Code"
          required
          placeholder="Enter class code"
          value={dupCode}
          onChange={(v) => { setDupCode(v); setDupCodeError(''); }}
          error={dupCodeError}
        />
      </div>
    </EquipmentPanel>
    <Modal
      open={!!deactivateTarget}
      modalHeading={`Deactivate "${deactivateTarget?.name ?? ''}"?`}
      danger
      size="sm"
      onRequestClose={() => setDeactivateTarget(null)}
      passiveModal
      className={styles.deactivateModal}
    >
      <div style={{ padding: '0 0 var(--spacing-16)' }}>
        <p style={{ fontSize: '0.875rem', lineHeight: '1.6', color: 'var(--color-text-primary)' }}>
          Deactivating this class prevents new equipment instances from being created.
          It does <strong>not</strong> affect existing instances — they continue to operate normally.
        </p>
        <p style={{ fontSize: '0.8125rem', lineHeight: '1.6', color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-12)' }}>
          To completely retire a class, archive its lifecycle template (if applicable) and individually
          take its instances out of service.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-8)', paddingTop: 'var(--spacing-16)' }}>
          <EquipmentButton label="Cancel" onClick={() => setDeactivateTarget(null)} />
          <EquipmentButton
            label="Deactivate"
            onClick={() => {
              if (deactivateTarget) {
                updateEquipmentClass(deactivateTarget.id, { isActive: false })
                  .then(() => mutate())
                  .catch(() => {
                    setToasts((prev) => [
                      ...prev,
                      {
                        id: Date.now().toString(),
                        kind: 'error',
                        title: 'Unable to deactivate class',
                        subtitle: 'Something went wrong while deactivating the class.',
                      },
                    ]);
                  });
                // Optimistic update
                const toggled = classes.map((c) =>
                  c.classCode === deactivateTarget.classCode ? { ...c, isActive: false } : c
                );
                mutate({ ...classesData!, content: toggled }, false);
              }
              setDeactivateTarget(null);
            }}
          />
        </div>
      </div>
    </Modal>
    <EquipmentClassToolbar
      search={searchInput}
      onSearchChange={setSearchInput}
      activeFilter={activeFilter}
      onActiveFilterChange={setActiveFilter}
      selectedDomainFlags={selectedDomainFlags}
      onDomainFlagsChange={setSelectedDomainFlags}
      templateStatusFilter={templateStatusFilter}
      onTemplateStatusChange={setTemplateStatusFilter}
      sortBy={sortBy}
      sortDirection={sortDirection}
      onSortChange={(field, dir) => {
        setSortBy(field);
        setSortDirection(dir);
      }}
    />
    <div style={{ display: 'flex', gap: 'var(--spacing-16)', alignItems: 'stretch' }}>
      {isLoading ? (
        <section className={styles.card} style={{ flex: 1, minWidth: 0, padding: 'var(--spacing-24)' }}>
          <div style={{ marginBottom: 'var(--spacing-16)' }}>
            <SkeletonText heading width="30%" />
          </div>
          <SkeletonText paragraph lineCount={5} width="100%" />
        </section>
      ) : classes.length === 0 ? (
        <section className={styles.card} style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--spacing-12)', padding: '64px var(--spacing-16)', color: 'var(--color-text-secondary)' }}>
            <span style={{ fontSize: '0.875rem' }}>No classes found</span>
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                style={{
                  all: 'unset',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--bhrigu-primary, #008aad)',
                }}
              >
                Clear search
              </button>
            )}
          </div>
        </section>
      ) : (
      <>
      {classesPanelCollapsed ? (
        <div className={styles.collapsedPanel}>
          <button
            type="button"
            className={styles.collapsedExpandBtn}
            onClick={() => setClassesPanelCollapsed(false)}
            aria-label="Expand All Classes panel"
          >
            <SidePanelOpen size={16} />
          </button>
          <div className={styles.collapsedDivider} />
          <div className={styles.collapsedTextWrap}>
            <span className={styles.collapsedLabel}>All Classes</span>
          </div>
        </div>
      ) : (
        <section className={styles.card} style={{ flex: '0 0 35%', minWidth: 0 }}>
          <div className={styles.cardHeader}>
            <h2 className={styles.title}>All classes ({classes.length})</h2>
            <button
              type="button"
              className={styles.collapseBtn}
              onClick={() => setClassesPanelCollapsed(true)}
              aria-label="Collapse All Classes panel"
            >
              <SidePanelClose size={16} />
            </button>
          </div>
          <div style={{width:'100%', maxHeight: '45vh', overflowY: 'auto'}}>
            {classes.map((cls) => (
              <EquipmentAccordion
                key={cls.classCode}
                title={cls.name}
                subtitle={cls.criticalityDefault}
                active={activeId === cls.classCode}
                onClick={() => setActiveId(cls.classCode)}
                onEdit={() => setEditClass(cls)}
                onDuplicate={() => handleOpenDuplicate(cls)}
                onVersionHistory={() => setVersionHistoryClass(cls)}
                isActive={cls.isActive}
                onDisable={cls.classCode === 'default' ? undefined : () => {
                  if (cls.isActive) {
                    setDeactivateTarget(cls);
                  } else {
                    updateEquipmentClass(cls.id, { isActive: true })
                      .then(() => mutate())
                      .catch(() => {
                        setToasts((prev) => [
                          ...prev,
                          {
                            id: Date.now().toString(),
                            kind: 'error',
                            title: 'Unable to activate class',
                            subtitle: 'Something went wrong while activating the class.',
                          },
                        ]);
                      });
                    const toggled = classes.map((c) =>
                      c.classCode === cls.classCode ? { ...c, isActive: true } : c
                    );
                    mutate({ ...classesData!, content: toggled }, false);
                  }
                }}
              />
            ))}
          </div>
        </section>
      )}

      <section className={styles.card} style={{ flex: 1, minWidth: 0 }}>
        {activeClass ? (
          <EquipmentClassDetail
            activeClass={activeClass}
            onOpenLifecycleEditor={(data) => { setLifecycleClassId(activeClass.id); setLifecycleTemplateData(data ?? null); }}
          />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '200px', color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
            Select an equipment class to view details
          </div>
        )}
      </section>
      </>
      )}
    </div>
    </>
  );
}

