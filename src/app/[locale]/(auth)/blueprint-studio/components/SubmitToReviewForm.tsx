'use client';

import { useTranslations } from 'next-intl';
import styles from './SubmitToReviewForm.module.scss';
import { useAppSelector } from '@/lib/store/hooks';
import { Checkmark, Edit, Filter, UserAvatar } from '@carbon/react/icons';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
  InlineLoading,
  InlineNotification,
  Search,
  SelectableTag,
  Tag,
  TextArea,
} from '@carbon/react';
import { getReviewersAndApprovers, User } from '@/lib/api/users';

interface Workflow {
  id: number;
  reviewers: number;
  approvers: number;
}

const WORKFLOWS: Workflow[] = [
  { id: 1, reviewers: 1, approvers: 0 },
  { id: 2, reviewers: 1, approvers: 1 },
  { id: 3, reviewers: 2, approvers: 1 },
];

interface SubmitToReviewFormProps {
  onChange: (
    data: { reason?: string; reviewerIds: string[]; approverIds?: string[] },
    isValid: boolean,
  ) => void;
}

const FILTERS = ['All', 'Reviewer', 'Approver'] as const;
type FilterType = (typeof FILTERS)[number];

export default function SubmitToReviewForm({ onChange }: SubmitToReviewFormProps) {
  const t = useTranslations('blueprintStudio');
  // TODO: Replace with real default workflow from redux state once we have real data and API available
  const defaultWorkflow = WORKFLOWS[1];
  const [selectedWorkflow, setSelectedWorkflow] = useState(defaultWorkflow);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>(FILTERS[0]);
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [reviewerIds, setReviewerIds] = useState<string[]>([]);
  const [approverIds, setApproverIds] = useState<string[]>([]);
  const [reason, setReason] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const blueprintId = useAppSelector((state) => state.blueprintStudio.blueprintId);

  useEffect(() => {
    if (!blueprintId) {
      setFetchError(true);
      setIsLoading(false);
      return;
    }

    getReviewersAndApprovers({ blueprintId })
      .then((res) => {
        setUsers(res.users);
      })
      .catch(() => {
        setFetchError(true);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [blueprintId]);

  useEffect(() => {
    const data: { reason?: string; reviewerIds: string[]; approverIds?: string[] } = {
      reviewerIds,
    };
    let isValid = reviewerIds.length === selectedWorkflow.reviewers;
    if (selectedWorkflow.approvers > 0) {
      data.approverIds = approverIds;
      isValid = isValid && approverIds.length === selectedWorkflow.approvers;
    }
    if (selectedWorkflow.id !== defaultWorkflow.id) {
      data.reason = reason || '';
      isValid = isValid && !!reason && reason.trim().length >= 20;
    }
    onChange(data, isValid);
  }, [
    reviewerIds,
    approverIds,
    reason,
    selectedWorkflow.id,
    defaultWorkflow.id,
    onChange,
    selectedWorkflow.approvers,
    selectedWorkflow.reviewers,
  ]);

  const toggleUser = (id: string, ids: string[], max: number) => {
    if (max === 0) return ids;

    if (ids.includes(id)) {
      return ids.filter((userId) => userId !== id);
    }

    if (ids.length === max) {
      return [...ids.slice(1), id];
    }

    return [...ids, id];
  };

  const handleUserClick = (user: User) => {
    if (user.role === 'Reviewer') {
      setReviewerIds((prev) => toggleUser(user.id, prev, selectedWorkflow.reviewers));
    } else if (user.role === 'Approver') {
      setApproverIds((prev) => toggleUser(user.id, prev, selectedWorkflow.approvers));
    }
  };

  const handleWorkflowChange = (workflow: Workflow) => {
    setSelectedWorkflow(workflow);
    if (workflow.reviewers < reviewerIds.length) {
      setReviewerIds((prev) => prev.slice(0, workflow.reviewers));
    }
    if (workflow.approvers < approverIds.length) {
      setApproverIds((prev) => prev.slice(0, workflow.approvers));
    }
    if (workflow.approvers === 0 && selectedFilter === 'Approver') {
      setSelectedFilter('All');
    }
  };

  const onlyReviewers = selectedWorkflow.approvers === 0;

  const filteredUsers = users.filter((user) => {
    const matchesFilter = selectedFilter === 'All' ? true : user.role === selectedFilter;
    const matchesSearch =
      searchTerm.length < 2 ? true : user.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesWorkflow = onlyReviewers ? user.role === 'Reviewer' : true;
    return matchesFilter && matchesSearch && matchesWorkflow;
  });

  return (
    <div className={styles.submitToReviewForm}>
      <div>
        <p className={styles.workflowType}>{t('submitFormReviewForm.workflowType')}</p>
        <p className={styles.blueprintDefault}>
          {t('submitFormReviewForm.blueprintDefault')}:{' '}
          {t(`submitFormReviewForm.signatures.${defaultWorkflow.id}`)}
        </p>
      </div>
      <div className={styles.workflowSelectors}>
        {WORKFLOWS.map((workflow) => (
          <button
            type="button"
            key={workflow.id}
            className={`${styles.workflowSelector} ${workflow.id === selectedWorkflow.id ? styles.selected : ''}`}
            onClick={() => handleWorkflowChange(workflow)}
          >
            <div className={styles.workflowIcons}>
              {Array.from({ length: workflow.id }).map((_, i) => (
                <Edit
                  className={styles.workflowIcon}
                  key={`edit-icon-${workflow.id}-icon-${i + 1}`}
                  size={24}
                />
              ))}
            </div>
            <p className={styles.workflowTitle}>
              {t(`submitFormReviewForm.workflows.${workflow.id}`)}
            </p>
            <p className={styles.workflowSignatures}>
              {t(`submitFormReviewForm.signatures.${workflow.id}`)}
            </p>
          </button>
        ))}
      </div>
      {selectedWorkflow.id !== defaultWorkflow.id && (
        <TextArea
          id="workflow-change-reason"
          className={styles.reasonTextArea}
          labelText={t('submitFormReviewForm.reasonInput.label')}
          placeholder={t('submitFormReviewForm.reasonInput.placeholder')}
          value={reason || ''}
          onChange={(e) => {
            setReason(e.target.value);
          }}
          onBlur={(e) => setReason(e.target.value)}
          invalid={reason !== null && reason.trim().length < 20}
          invalidText={t('submitFormReviewForm.reasonInput.validation')}
        />
      )}
      <div className={styles.filters}>
        <div className={styles.filterIcon}>
          <Filter size={16} fill="white" />
        </div>
        <p className={styles.filtersLabel}>{t('submitFormReviewForm.filters')}</p>
        {FILTERS.map((filter) => {
          const selected = selectedFilter === filter;
          return (
            <SelectableTag
              key={filter}
              className={`${styles.filterTag} ${selected ? styles.selectedFilterTag : ''}`}
              size="md"
              text={t(`submitFormReviewForm.filterTags.${filter}`)}
              type={selected ? 'high-contrast' : 'outline'}
              onClick={() => setSelectedFilter(filter)}
              disabled={fetchError || isLoading || (filter === 'Approver' && onlyReviewers)}
            />
          );
        })}
        <Search
          className={styles.searchInput}
          closeButtonLabelText={t('submitFormReviewForm.search.clear')}
          labelText={t('submitFormReviewForm.search.label')}
          placeholder={t('submitFormReviewForm.search.placeholder')}
          size="md"
          type="search"
          disabled={fetchError || isLoading}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <div className={styles.userList}>
        {isLoading && (
          <InlineLoading
            description={t('submitFormReviewForm.loadingUsers')}
            iconDescription={t('submitFormReviewForm.loadingUsers')}
            className={styles.userLoader}
          />
        )}
        {fetchError && (
          <InlineNotification
            hideCloseButton
            kind="error"
            lowContrast
            role="alert"
            subtitle={t('submitFormReviewForm.fetchError')}
          />
        )}
        {filteredUsers.length === 0 && !isLoading && !fetchError && (
          <div className={styles.userContainer}>
            <p className={styles.noResults}>{t('submitFormReviewForm.noResults')}</p>
          </div>
        )}
        {filteredUsers.map((user) => {
          const isSelected = reviewerIds.includes(user.id) || approverIds.includes(user.id);
          return (
            <button
              type="button"
              className={`${styles.userContainer} ${isSelected ? styles.selected : ''}`}
              key={user.id}
              onClick={() => handleUserClick(user)}
            >
              <span className={styles.userAvatar}>
                {user.avatarUrl ? (
                  <Image
                    src={user.avatarUrl}
                    alt={user.name}
                    width={36}
                    height={36}
                    className={styles.userAvatar}
                  />
                ) : (
                  <UserAvatar size={36} />
                )}
              </span>
              <div className={styles.userInfo}>
                <p className={styles.userName}>{user.name}</p>
                <p className={styles.userJob}>{user.jobTitle}</p>
              </div>
              <Tag className={`${styles.userRole} ${styles[user.role]}`} size="sm">
                {t(`submitFormReviewForm.roles.${user.role}`)}
              </Tag>
              {isSelected && <Checkmark size={24} fill="#42BE65" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
