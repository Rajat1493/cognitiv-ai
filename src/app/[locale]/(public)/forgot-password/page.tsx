'use client';

import { useState } from 'react';
import LoginLayout from '@/components/login/LoginLayout';
import Toast, { type ToastType } from '@/components/login/Toast';
import ForgotPasswordForm from './ForgotPasswordForm';

interface ToastState {
  type: ToastType;
  title: string;
  message: string;
}

export default function ForgotPasswordPage() {
  const [toast, setToast] = useState<ToastState | null>(null);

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
      <ForgotPasswordForm onToast={setToast} />
    </LoginLayout>
  );
}
