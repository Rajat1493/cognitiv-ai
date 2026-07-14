import LoginBackground from './LoginBackground';
import LoginFooter from './LoginFooter';
import styles from './LoginLayout.module.scss';

interface LoginLayoutProps {
  children: React.ReactNode;
  toast?: React.ReactNode;
}

/**
 * Split-screen login layout matching Figma node 85:10462.
 * Left panel: form card on white background, overlapping the right panel.
 * Right panel: decorative Bhrigu background.
 */
export default function LoginLayout({ children, toast }: LoginLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.formPanel}>
        {toast && <div className={styles.toastArea}>{toast}</div>}
        <div className={styles.formCard}>
          <div className={styles.companyLogo}>[ Company Logo ]</div>
          <div className={styles.formContent}>{children}</div>
          <LoginFooter />
        </div>
      </div>
      <LoginBackground />
    </div>
  );
}
