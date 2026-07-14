'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import LoginLayout from '@/components/login/LoginLayout';
import Toast, { type ToastType } from '@/components/login/Toast';
import LoginForm from './LoginForm';

interface ToastState {
  type: ToastType;
  title: string;
  message: string;
}

export default function LoginPage() {
  const t = useTranslations('login');
  const searchParams = useSearchParams();
  const [toast, setToast] = useState<ToastState | null>(null);

  // Show session timeout toast when redirected with ?reason=session_expired
  useEffect(() => {
    if (searchParams.get('reason') === 'session_expired') {
      setToast({
        type: 'warning',
        title: t('errors.sessionTimeoutTitle'),
        message: t('errors.sessionTimeoutMessage'),
      });
    }
  }, [searchParams, t]);

  return (
    <LoginLayout
      toast={
        toast && (
          <Toast
            type={toast.type}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        )
      }
    >
      <LoginForm />
    </LoginLayout>
  );
}
