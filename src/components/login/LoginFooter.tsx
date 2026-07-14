import BrandLogo from '@/components/layout/BrandLogo';
import styles from './LoginLayout.module.scss';

export default function LoginFooter() {
  return (
    <div className={styles.footer}>
      <div className={styles.footerBrand}>
        <BrandLogo />
      </div>
      <div className={styles.footerText}>
        <p>CFR 21 Part 11 Compliant &bull; SOC 2 Type II Certified</p>
        <p>&copy; 2026 BhriguOne. All rights reserved.</p>
      </div>
    </div>
  );
}
