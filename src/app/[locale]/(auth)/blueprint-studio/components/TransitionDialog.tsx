'use client';

import { Button, InlineNotification, Modal, ModalFooter } from '@carbon/react';
import { useTranslations } from 'next-intl';
import styles from './TransitionDialog.module.scss';
import { ArrowRight, Close, ErrorOutline, Locked, Webhook } from '@carbon/react/icons';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import CancelForm from './CancelForm';
import { JSX, useCallback, useEffect, useRef, useState } from 'react';
import ElectronicSignature, {
  ElectronicSignatureHandle,
  ElectronicSignatureRole,
  ElectronicSignatureType,
} from './ElectronicSignature';
import { transitionBlueprint, TransitionBlueprintRequest } from '@/lib/api/blueprint';
import { shallowEqual } from 'react-redux';
import { updateBlueprintStatus } from '@/lib/store/slices/blueprintStudioSlice';
import { getEffectiveDate } from '@/lib/util/date';
import { BlueprintStatus } from '@/types/blueprint';
import { useAuth } from '@/lib/auth';
import SubmitToReviewForm from './SubmitToReviewForm';

type FormData = {
  comments?: string;
  reviewerIds?: string[];
  approverIds?: string[];
  reason?: string;
};

const targetIconMap: Record<BlueprintStatus, JSX.Element | undefined> = {
  [BlueprintStatus.Canceled]: <ErrorOutline size={16} />,
  [BlueprintStatus.Draft]: undefined,
  [BlueprintStatus.InGovernance]: undefined,
  [BlueprintStatus.Approved]: undefined,
  [BlueprintStatus.Effective]: undefined,
  [BlueprintStatus.Retired]: undefined,
  [BlueprintStatus.PendingReview]: <Locked size={16} />,
  [BlueprintStatus.PendingApproval]: undefined,
};

export default function TransitionDialog({
  target,
  onClose,
}: {
  target: BlueprintStatus;
  onClose: () => void;
}) {
  const t = useTranslations('blueprintStudio');
  const i18nPrefix = `transitionTo.${target}`;
  const [formData, setFormData] = useState<FormData>({});
  const [isFormDataValid, setIsFormDataValid] = useState(false);
  const [submitError, setSubmitError] = useState<boolean>(false);
  const [electronicSignature, setElectronicSignature] = useState<ElectronicSignatureType | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const sigRef = useRef<ElectronicSignatureHandle>(null);
  const modalTopRef = useRef<HTMLSpanElement>(null);
  const dispatch = useAppDispatch();
  const blueprint = useAppSelector(
    (state) => ({
      id: state.blueprintStudio.blueprintId,
      // TODO: Use real friendly ID once we have it available in the API
      friendlyId: 'STL-FRM-89723',
      version: state.blueprintStudio.version,
      name: state.blueprintStudio.blueprintName,
      // TODO: Use real domain once more are added an domain is available in the API
      domain: 'FORMS',
      status: state.blueprintStudio.status,
    }),
    shallowEqual,
  );
  const { user } = useAuth();

  const handleFormDataChange = useCallback((values: FormData, isValid: boolean) => {
    setFormData((prev) => ({ ...prev, ...values }));
    setIsFormDataValid(isValid);
  }, []);

  const handleElectronicSignatureChange = (signature: ElectronicSignatureType) => {
    setElectronicSignature(signature);
    if (isSubmitting && !signature.verified) {
      setIsSubmitting(false);
    }
  };

  const handleConfirm = () => {
    setSubmitError(false);
    setIsSubmitting(true);
    if (!electronicSignature?.verified && electronicSignature?.type === 'credentials') {
      sigRef.current?.verify();
    }
  };

  const handleSubmit = useCallback(() => {
    if (
      !(
        blueprint.id &&
        blueprint.version &&
        isFormDataValid &&
        electronicSignature?.verified &&
        blueprint.status &&
        user?.id
      )
    ) {
      setIsSubmitting(false);
      setSubmitError(true);
      return;
    }

    const data: TransitionBlueprintRequest = {
      fromState: blueprint.status,
      toState: target,
      effectiveDate: getEffectiveDate(),
      // TODO: Adjust below once we have real user context implemented on the BACKEND.
      userId: '11000000-0000-0000-0000-000000000002',
      callerRole: 'AUTHOR',
    };

    if (target === BlueprintStatus.Canceled) {
      data.reason = formData.comments;
    }

    if (target === BlueprintStatus.PendingReview) {
      data.reason = formData.reason;
      data.reviewerIds = formData.reviewerIds;
      data.approverIds = formData.approverIds;
    }

    transitionBlueprint(blueprint.id, data)
      .then((response) => {
        if (response.status === target) {
          onClose();
          dispatch(
            updateBlueprintStatus({
              targetStatus: target,
              lastModifiedAt: new Date().toISOString(),
            }),
          );
        } else {
          setSubmitError(true);
          setIsSubmitting(false);
        }
      })
      .catch(() => {
        setSubmitError(true);
        setIsSubmitting(false);
      });
  }, [
    blueprint.id,
    blueprint.version,
    isFormDataValid,
    electronicSignature,
    formData.comments,
    target,
    onClose,
    dispatch,
    blueprint.status,
    user?.id,
    formData.reason,
    formData.reviewerIds,
    formData.approverIds,
  ]);

  useEffect(() => {
    if (isSubmitting && electronicSignature?.verified && isFormDataValid) {
      handleSubmit();
    }
  }, [isSubmitting, electronicSignature, isFormDataValid, handleSubmit]);

  useEffect(() => {
    if (submitError && modalTopRef.current) {
      modalTopRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [submitError]);

  const isValid = isFormDataValid && electronicSignature?.valid;

  return (
    <Modal
      open
      className={styles.modal}
      modalLabel={t(`${i18nPrefix}.modalLabel`)}
      modalHeading={t(`${i18nPrefix}.modalHeading`)}
      closeButtonLabel={t('transitionTo.closeLabel')}
      passiveModal
      onRequestClose={onClose}
    >
      {submitError && (
        <>
          <span ref={modalTopRef} />
          <InlineNotification
            hideCloseButton
            kind="error"
            lowContrast
            role="alert"
            subtitle={t(`${i18nPrefix}.submitError`)}
            className={styles.submitError}
          />
        </>
      )}
      <div className={styles.transitionDetails}>
        <div className={styles.blueprintNameContainer}>
          <Webhook size={24} className={styles.webhookIcon} />
          <div>
            <p className={styles.blueprintName}>{blueprint.name}</p>
            <p className={styles.blueprintDescription}>{t(`domains.${blueprint.domain}`)}</p>
          </div>
        </div>
        <div className={styles.metaContainer}>
          <div>
            <p>
              <span className={styles.metaIdLabel}>{t('transitionTo.bluePrintId')}</span>{' '}
              <span className={styles.metaIdValue}>{blueprint.friendlyId}</span>
            </p>
            <div className={styles.metaTransitionContainer}>
              <div className={styles.meta}>v{blueprint.version}</div>
              <div className={styles.meta}>{t('nodeTypeBlueprint')}</div>
              <div className={styles.meta}>{t(`statuses.${blueprint.status}`)}</div>
              <ArrowRight size={24} />
              <div className={`${styles.meta} ${styles.targetState} ${styles[target]}`}>
                {t(`statuses.${target}`)} {targetIconMap[target]}
              </div>
            </div>
          </div>
          <div className={styles.verticalDivider} />
          {/* TODO: Replace with real workflow ID and status once we have the workflow integration in place */}
          <div>
            <p>
              <span className={styles.metaIdLabel}>{t('transitionTo.workflowId')}</span>{' '}
              <span className={styles.metaIdValue}>WF-2024-00089</span>
            </p>
          </div>
        </div>
      </div>

      {target === BlueprintStatus.Canceled && <CancelForm onChange={handleFormDataChange} />}

      {target === BlueprintStatus.PendingReview && (
        <SubmitToReviewForm onChange={handleFormDataChange} />
      )}

      <ElectronicSignature
        ref={sigRef}
        role={ElectronicSignatureRole.Author}
        onChange={handleElectronicSignatureChange}
      />

      <ModalFooter>
        <Button renderIcon={Close} className={styles.secondaryBtn} onClick={onClose}>
          {t(`${i18nPrefix}.secondaryButtonText`)}
        </Button>
        <Button
          renderIcon={ArrowRight}
          className={styles.primaryBtn}
          data-modal-primary-focus
          disabled={isSubmitting || !isValid}
          onClick={handleConfirm}
        >
          {t(`${i18nPrefix}.primaryButtonText`)}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
