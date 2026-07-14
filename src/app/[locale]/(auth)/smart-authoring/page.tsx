import { getTranslations } from 'next-intl/server';

import ScanExtractPanel from '@/components/smart-authoring/ScanExtractPanel';
import FileListPanel from '@/components/smart-authoring/FileListPanel';
import LaunchBlueprintButton from '@/components/smart-authoring/LaunchBlueprintButton';
import SmartAuthoringNotifications from '@/components/smart-authoring/SmartAuthoringNotifications';
import styles from './page.module.scss';

export default async function SmartAuthoringPage() {
  const t = await getTranslations('smartAuthoring');

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.pageHeader}>
        <span className={styles.pageTitle}>{t('title')}</span>
        <LaunchBlueprintButton label={t('launchBlueprintStudio')} />
      </div>
      <div className={styles.page}>
        <div className={styles.panelColumn}>
          <SmartAuthoringNotifications />
          <ScanExtractPanel />
        </div>
        <div className={styles.panelColumn}>
          <FileListPanel />
        </div>
      </div>
    </div>
  );
}
