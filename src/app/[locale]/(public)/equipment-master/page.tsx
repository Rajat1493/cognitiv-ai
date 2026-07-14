'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import EquipmentMaster from '@/components/equipment-master/EquipmentMaster';
import EquipmentClasses from '@/components/equipment-master/EquipmentClasses';
import EquipmentButton from '@/components/equipment-master/EquipmentButton';

export default function EquipmentMasterPage() {
  const t = useTranslations('equipmentMaster');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const allClasses = searchParams.get('allclasses') === 'true';

  const handleAllClasses = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (allClasses) {
      params.delete('allclasses');
    } else {
      params.set('allclasses', 'true');
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
      <div style={{ padding: 'var(--spacing-16)' }}>
        {/* Title row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--spacing-16)',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--font-family-primary)',
              fontSize: 'var(--font-size-h1)',
              fontWeight: 'var(--font-weight-bold)',
              color: 'var(--color-text-primary)',
              margin: 0,
            }}
          >
            {t('title')}
          </h1>
          {!allClasses && (
            <EquipmentButton
              label={t('allClasses')}
              onClick={handleAllClasses}
            />
          )}
        </div>

        {allClasses ? <EquipmentClasses /> : <EquipmentMaster />}
      </div>
  );
}
