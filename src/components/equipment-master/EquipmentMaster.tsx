'use client';

import { useState } from 'react';
import { Search } from '@carbon/react';
import { useTranslations } from 'next-intl';

import { useAuth } from '@/lib/auth';

export default function EquipmentMaster() {
  const t = useTranslations('equipmentMaster');

  const { currentTenant } = useAuth();
  const tenantId = currentTenant?.id ?? '';

  const [nameFilter, setNameFilter] = useState('');

  return (
    <div>
      {/* Filter bar */}
      <div
        style={{
          display: 'flex',
          gap: 'var(--spacing-16)',
          marginBottom: 'var(--spacing-16)',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
        }}
      >
        <div style={{ maxWidth: '40%', flex: 1 }}>
          <Search
            size="lg"
            placeholder={t('filterNamePlaceholder')}
            labelText={t('filterName')}
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
          />
        </div>
      </div>

      {/* Default equipment content */}
      <div />
    </div>
  );
}
