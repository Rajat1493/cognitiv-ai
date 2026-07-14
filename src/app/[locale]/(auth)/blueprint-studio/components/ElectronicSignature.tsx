'use client';

import { InlineNotification, PasswordInput, TextInput } from '@carbon/react';
import styles from './ElectronicSignature.module.scss';
import { useTranslations } from 'next-intl';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { validatePasswordElectronicSignature } from '@/lib/api/electronicSignature';

export enum ElectronicSignatureRole {
  Author = 'author',
}

export type ElectronicSignatureType = {
  type: 'credentials';
  valid: boolean;
  verified: boolean;
};

export interface ElectronicSignatureHandle {
  verify: () => void;
}

interface ElectronicSignatureProps {
  role: ElectronicSignatureRole;
  onChange: (signature: ElectronicSignatureType) => void;
}

const ElectronicSignature = forwardRef<ElectronicSignatureHandle, ElectronicSignatureProps>(
  function ElectronicSignature({ role, onChange }, ref) {
    const t = useTranslations('blueprintStudio');

    const [credentials, setCredentials] = useState({
      username: { value: null as string | null, touched: false, valid: false },
      password: { value: null as string | null, touched: false, valid: false },
    });
    const [verificationFailed, setVerificationFailed] = useState(false);
    const [signature, setSignature] = useState<ElectronicSignatureType>({
      type: 'credentials',
      valid: false,
      verified: false,
    });
    const mountedRef = useRef(false);

    useEffect(() => {
      mountedRef.current = true;

      return () => {
        mountedRef.current = false;
      };
    }, []);

    const handleCredentialsChange = (field: 'username' | 'password', value: string) => {
      if (signature?.type !== 'credentials') return;

      const newCredentials = {
        ...credentials,
        [field]: { value, touched: true, valid: value.length > 0 },
      };
      const newSignature = {
        ...signature,
        valid: newCredentials.username.valid && newCredentials.password.valid,
        verified: false,
      };

      setCredentials(newCredentials);
      setSignature(newSignature);

      onChange(newSignature);
    };

    useImperativeHandle(
      ref,
      () => ({
        verify() {
          setVerificationFailed(false);
          if (signature?.type !== 'credentials') return;

          if (credentials.username.value === null || credentials.password.value === null) {
            const newSignature = { ...signature, valid: false, verified: false };
            setVerificationFailed(true);
            onChange(newSignature);
            return;
          }
          validatePasswordElectronicSignature({
            username: credentials.username.value,
            password: credentials.password.value,
          })
            .then((response) => {
              if (!mountedRef.current) return;

              const newSignature = { ...signature, verified: response.success };
              setSignature(newSignature);
              onChange(newSignature);
              setVerificationFailed(!response.success);
            })
            .catch(() => {
              if (!mountedRef.current) return;
              const newSignature = { ...signature, verified: false };
              setSignature(newSignature);
              onChange(newSignature);
              setVerificationFailed(true);
            });
        },
      }),
      [credentials, signature, onChange],
    );

    return (
      <div className={styles.electronicSignatureWrapper}>
        <p className={styles.electronicSignatureTitle}>
          {t('electronicSignature.title')} ({t(`electronicSignature.roles.${role}`)})
        </p>
        {verificationFailed && (
          <InlineNotification
            hideCloseButton
            kind="error"
            lowContrast
            role="alert"
            subtitle={t('electronicSignature.verificationFailed')}
          />
        )}
        {signature?.type === 'credentials' && (
          <>
            <TextInput
              id="username"
              className={styles.electronicSignatureInput}
              labelText={t('electronicSignature.usernameLabel')}
              placeholder={t('electronicSignature.usernamePlaceholder')}
              value={credentials.username.value || ''}
              onChange={(e) => handleCredentialsChange('username', e.target.value)}
              onBlur={(e) => handleCredentialsChange('username', e.target.value)}
              invalid={!credentials.username.valid && credentials.username.touched}
              invalidText={t('electronicSignature.usernameError')}
            />
            <div className={styles.electronicSignatureInput}>
              <PasswordInput
                id="password"
                labelText={t('electronicSignature.passwordLabel')}
                placeholder={t('electronicSignature.passwordPlaceholder')}
                showPasswordLabel={t('electronicSignature.showPasswordLabel')}
                hidePasswordLabel={t('electronicSignature.hidePasswordLabel')}
                value={credentials.password.value || ''}
                onChange={(e) => handleCredentialsChange('password', e.target.value)}
                onBlur={(e) => handleCredentialsChange('password', e.target.value)}
                invalid={!credentials.password.valid && credentials.password.touched}
                invalidText={t('electronicSignature.passwordError')}
              />
            </div>
          </>
        )}
      </div>
    );
  },
);

export default ElectronicSignature;
