'use client';

import { useState, useEffect } from 'react';
import {
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
} from '@carbon/react';
import { DataBase, ArrowRight } from '@carbon/react/icons';
import { Loading } from '@carbon/react';
import type { EquipmentClassDefinition } from './equipmentClassesData';
import CustomPropertiesEditor, { type CustomPropertyRow } from './CustomPropertiesEditor';
import type { LifecycleClassTemplateResponse } from '@/types/lifecycle';
import { useLifecycleClassTemplate, createNewLifecycleClassTemplate } from '@/lib/equipment/lifecycle-api';
import EquipmentButton from './EquipmentButton';
import styles from './Equipmentmaster.module.scss';

interface EquipmentClassDetailProps {
  activeClass: EquipmentClassDefinition;
  onCustomPropertiesChange?: (properties: CustomPropertyRow[]) => void;
  onOpenLifecycleEditor?: (lifecycleData: LifecycleClassTemplateResponse | null) => void;
}

export default function EquipmentClassDetail({ activeClass, onCustomPropertiesChange, onOpenLifecycleEditor }: EquipmentClassDetailProps) {
  const [selectedTab, setSelectedTab] = useState(0);
  const [customProps, setCustomProps] = useState<CustomPropertyRow[]>(
    activeClass.customProperties?.map((p, i) => ({
      id: String(i),
      property_code: p.name.toLowerCase().replace(/\s+/g, '_'),
      display_name: p.name,
      description: p.description || null,
      data_type: p.dataType.toLowerCase(),
      category: 'General',
      is_required: false,
      operator_editable: false,
      domain_flags: { manufacturing: true, mes: false, les: false, lims: false, cmms: false },
      default_value: p.defaultValue || null,
      validation_rules: null,
      display_order: i,
      is_active: true,
      is_system_property: false,
      version: 1,
    })) ?? [],
  );

  // Only fetch lifecycle template when the Lifecycle tab is selected
  const { data: lifecycleData, isLoading: lifecycleLoading, mutate: mutateLifecycle } = useLifecycleClassTemplate(selectedTab === 2 ? activeClass.id : undefined);

  const [creatingTemplate, setCreatingTemplate] = useState(false);

  const handleSetupLifecycle = async () => {
    setCreatingTemplate(true);
    try {
      const newTemplate = await createNewLifecycleClassTemplate(activeClass.id);
      mutateLifecycle(newTemplate, false);
      onOpenLifecycleEditor?.(newTemplate);
    } catch {
      // If template already exists (409), refresh and open
      const refreshed = await mutateLifecycle();
      onOpenLifecycleEditor?.(refreshed ?? null);
    } finally {
      setCreatingTemplate(false);
    }
  };

  useEffect(() => {
    setSelectedTab(0);
    setCustomProps(activeClass.customProperties?.map((p, i) => ({
      id: String(i),
      property_code: p.name.toLowerCase().replace(/\s+/g, '_'),
      display_name: p.name,
      description: p.description || null,
      data_type: p.dataType.toLowerCase(),
      category: 'General',
      is_required: false,
      operator_editable: false,
      domain_flags: { manufacturing: true, mes: false, les: false, lims: false, cmms: false },
      default_value: p.defaultValue || null,
      validation_rules: null,
      display_order: i,
      is_active: true,
      is_system_property: false,
      version: 1,
    })) ?? []);
  }, [activeClass.classCode, activeClass.customProperties]);

  const critTagClass = activeClass.criticalityDefault === 'CRITICAL'
    ? styles.tagCritical
    : styles.tagNonCritical;

  const domainFlagsList: string[] = activeClass.domainFlagDefaults ?? [];

  return (
    <>
      <div className={styles.cardHeader}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
            <h2 className={styles.title}>{activeClass.name}</h2>
            <span className={`${styles.tag} ${activeClass.isActive ? styles.tagActive : styles.tagInactive}`}>
              {activeClass.isActive ? 'Active' : 'Inactive'}
            </span>
            {activeClass.isSystemClass && (
              <span className={`${styles.tag} ${styles.tagSystem}`}>
                System Class
              </span>
            )}
            {activeClass.isCatchAll && (
              <span className={`${styles.tag} ${styles.tagSystem}`}>
                Catch-all
              </span>
            )}
            <span className={`${styles.tag} ${critTagClass}`}>
              {activeClass.criticalityDefault}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', marginTop: 'var(--spacing-2)' }}>
            <span className={styles.versionText}>
              {activeClass.classCode}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.tabsWrapper}>
        <Tabs
          selectedIndex={selectedTab}
          onChange={({ selectedIndex }: { selectedIndex: number }) =>
            setSelectedTab(selectedIndex)
          }
        >
          <TabList aria-label="Class detail tabs">
            <Tab className={styles.tab}>Overview</Tab>
            <Tab className={styles.tab}>Custom Properties</Tab>
            <Tab className={styles.tab}>Lifecycle</Tab>
          </TabList>

          <TabPanels>
            {/* ── Overview ───────────────────────────────────────────── */}
            <TabPanel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)', paddingTop: 'var(--spacing-8)' }}>

                {/* Description */}
                {activeClass.description && (
                  <div className={styles.descriptionText}>
                    {activeClass.description}
                  </div>
                )}

                {/* Version */}
                <div className={styles.versionText}>
                  Version #{activeClass.version}
                </div>

                {/* Modified / Created info */}
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                  {activeClass.updatedAt && activeClass.updatedBy
                    ? `Modified by ${activeClass.updatedBy} on ${new Date(activeClass.updatedAt).toLocaleString()}`
                    : `Created by ${activeClass.createdBy} on ${new Date(activeClass.createdAt).toLocaleString()}`}
                </div>

                {/* GxP & Lifecycle info */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
                  {activeClass.gxpDefault && (
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                      <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>GxP Default:</span> {activeClass.gxpDefault}
                    </div>
                  )}
                  {activeClass.lifecycleTemplateStatus && (
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                      <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Lifecycle Template:</span> {activeClass.lifecycleTemplateStatus}
                    </div>
                  )}
                </div>

                {/* Interval cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-12)' }}>
                  {[
                    ...(activeClass.calibrationIntervalDaysDefault != null
                      ? [{ label: 'Cal. Interval (days)', value: activeClass.calibrationIntervalDaysDefault }]
                      : []),
                    ...(activeClass.pmIntervalDaysDefault != null
                      ? [{ label: 'PM Interval (days)', value: activeClass.pmIntervalDaysDefault }]
                      : []),
                    ...(activeClass.requalificationIntervalDaysDefault != null
                      ? [{ label: 'Requalif. Interval (days)', value: activeClass.requalificationIntervalDaysDefault }]
                      : []),
                  ].map(({ label, value }) => (
                    <div key={label} className={styles.intervalCard}>
                      <div className={styles.intervalLabel}>{label}</div>
                      <div className={styles.intervalValue}>{value ?? '—'}</div>
                    </div>
                  ))}
                </div>

                {/* Domain Flags */}
                {domainFlagsList.length > 0 && (
                  <div>
                    <div className={styles.sectionLabel}>Domain Flags</div>
                    <div style={{ display: 'flex', gap: 'var(--spacing-4)', flexWrap: 'wrap' }}>
                      {domainFlagsList.map((flag) => (
                        <span key={flag} className={`${styles.tag} ${styles.tagDomain}`}>
                          {flag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Instance Count */}
                <div>
                  <div className={styles.sectionLabel}>Instance Count</div>
                  <div className={styles.metricValue}>
                    {activeClass.instanceCount ?? 0}
                  </div>
                </div>
              </div>
            </TabPanel>

            {/* ── Custom Properties ──────────────────────────────────── */}
            <TabPanel>
              <div style={{ paddingTop: 'var(--spacing-8)' }}>
                <CustomPropertiesEditor
                  value={customProps}
                  onChange={(rows) => {
                    setCustomProps(rows);
                    onCustomPropertiesChange?.(rows);
                  }}
                />
              </div>
            </TabPanel>
            {/* ── Lifecycle ────────────────────────────────────────── */}
            <TabPanel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)', paddingTop: 'var(--spacing-8)' }}>
                {lifecycleLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 'var(--spacing-32) 0' }}>
                    <Loading description="Loading lifecycle template…" withOverlay={false} small />
                  </div>
                ) : (
                <div className={styles.intervalCard} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                    <DataBase size={20} style={{ color: 'var(--bhrigu-primary)' }} />
                    <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-brand-bold)' }}>
                      Lifecycle Template
                    </span>
                  </div>
                  {lifecycleData ? (
                    <>
                      {lifecycleData.version != null && (
                        <div style={{ display: 'flex', gap: 'var(--spacing-8)', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span className={`${styles.tag} ${styles.tagActive}`}>
                            v{lifecycleData.version}
                          </span>
                        </div>
                      )}
                      {lifecycleData.payload && (
                        <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                          {lifecycleData.payload.states?.length ?? 0} state{(lifecycleData.payload.states?.length ?? 0) !== 1 ? 's' : ''},&nbsp;
                          {lifecycleData.payload.transitions?.length ?? 0} transition{(lifecycleData.payload.transitions?.length ?? 0) !== 1 ? 's' : ''},&nbsp;
                          {lifecycleData.payload.properties?.length ?? 0} propert{(lifecycleData.payload.properties?.length ?? 0) !== 1 ? 'ies' : 'y'}
                        </div>
                      )}
                      {lifecycleData.publishedAt && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                          Published {new Date(lifecycleData.publishedAt).toLocaleString()}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                      No lifecycle template found for this class.
                    </div>
                  )}
                  <EquipmentButton
                    label={lifecycleData ? 'Edit Lifecycle' : (creatingTemplate ? 'Creating…' : 'Set Up Lifecycle')}
                    icon={ArrowRight}
                    onClick={() => {
                      if (lifecycleData) {
                        onOpenLifecycleEditor?.(lifecycleData);
                      } else {
                        handleSetupLifecycle();
                      }
                    }}
                    disabled={creatingTemplate}
                  />
                </div>
                )}
              </div>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </div>
    </>
  );
}
