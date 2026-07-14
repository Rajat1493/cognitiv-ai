import AuthGuard from '@/components/auth/AuthGuard';
import LayoutShell from '@/components/layout/LayoutShell';

import { env } from '@/lib/env';

const environment = env.NEXT_PUBLIC_ENVIRONMENT;
const version = env.NEXT_PUBLIC_PLATFORM_VERSION;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <LayoutShell environment={environment} version={version}>
        {children}
      </LayoutShell>
    </AuthGuard>
  );
}
