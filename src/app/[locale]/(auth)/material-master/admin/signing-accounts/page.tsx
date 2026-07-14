'use client';

import * as React from 'react';
import useSWR from 'swr';
import HeaderCard from '@/components/material-master/HeaderCard';
import StatusPill from '@/components/material-master/StatusPill';
import { Input } from '@/components/material-master/Input';
import Button from '@/components/material-master/Button';
import Icon from '@/components/material-master/Icon';
import {
  listSigningAccounts,
  createSigningAccount,
  deactivateSigningAccount,
  deleteSigningAccount,
} from '@/lib/api/material-ontology';
import { DEFAULT_TENANT_ID } from '@/lib/api/material-client';
import type { SigningAccountResponse } from '@/lib/types/ontology';

export default function SigningAccountsPage() {
  const tenantId = DEFAULT_TENANT_ID;

  const { data: accounts = [], isLoading, error, mutate } = useSWR<SigningAccountResponse[]>(
    ['signing-accounts', tenantId],
    () => listSigningAccounts({ tenantId }),
  );

  const [createOpen, setCreateOpen] = React.useState(false);
  const [deactivating, setDeactivating] = React.useState<SigningAccountResponse | null>(null);
  const [savedToast, setSavedToast] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  function toast(msg: string, ms = 4000) {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), ms);
  }

  async function handleCreate(accountName: string, purpose: string, description: string) {
    setActionError(null);
    try {
      await createSigningAccount({ tenantId, accountName, purpose, description: description || undefined });
      await mutate();
      setCreateOpen(false);
      toast(`Signing account "${accountName}" created.`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to create signing account.');
    }
  }

  async function handleDeactivate(account: SigningAccountResponse, reason: string) {
    setActionError(null);
    try {
      await deactivateSigningAccount(account.id, { reason });
      await mutate();
      setDeactivating(null);
      toast(`"${account.accountName}" deactivated.`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to deactivate.');
    }
  }

  async function handleDelete(account: SigningAccountResponse) {
    if (!confirm(`Hard-delete "${account.accountName}"? This cannot be undone and will fail if any lifecycle config references it.`)) return;
    setActionError(null);
    try {
      await deleteSigningAccount(account.id);
      await mutate();
      toast(`"${account.accountName}" deleted.`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(msg ?? 'Failed to delete. The account may be referenced by a lifecycle config.');
    }
  }

  return (
    <>
      <h1 className="bo-page-title" style={{ marginTop: 0 }}>
        Signing accounts
      </h1>
      <HeaderCard
        crumbs={[{ label: 'Admin' }, { label: 'Signing accounts' }]}
        actions={
          <Button
            variant="tertiary"
            size="md"
            iconLeft={<Icon name="plus" size={14} />}
            onClick={() => setCreateOpen(true)}
          >
            New signing account
          </Button>
        }
      />

      {savedToast && (
        <div className="bo-alert bo-alert--info" style={{ marginBottom: 12 }}>
          <Icon name="check" size={14} />
          <div>{savedToast}</div>
        </div>
      )}

      {actionError && (
        <div className="bo-alert bo-alert--error" style={{ marginBottom: 12 }}>
          <Icon name="warning" size={14} />
          <div>{actionError}</div>
        </div>
      )}

      <div className="bo-card">
        {isLoading ? (
          <div className="bo-empty" style={{ padding: '32px 16px' }}>Loading…</div>
        ) : error ? (
          <div className="bo-alert bo-alert--error">
            <Icon name="warning" size={16} />
            <div>
              <div className="bo-alert__title">Failed to load signing accounts</div>
              <div>{(error as Error)?.message ?? 'Unknown error'}</div>
            </div>
          </div>
        ) : (
          <table className="bo-diff-table">
            <thead>
              <tr>
                <th>Account name</th>
                <th>Purpose</th>
                <th>Description</th>
                <th>Status</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {accounts.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="bo-empty" style={{ padding: '32px 16px' }}>
                      <div className="bo-empty__title">No signing accounts</div>
                      <div className="bo-empty__desc">
                        Create one to enable e-signature on lifecycle transitions.
                      </div>
                    </div>
                  </td>
                </tr>
              )}
              {accounts.map((row) => (
                <tr key={row.id}>
                  <td className="bo-mono">{row.accountName}</td>
                  <td>
                    <StatusPill kind="info" showIcon={false}>{row.purpose}</StatusPill>
                  </td>
                  <td>{row.description ?? <span className="bo-meta">—</span>}</td>
                  <td>
                    <StatusPill kind={row.isActive ? 'effective' : 'neutral'} showIcon={false}>
                      {row.isActive ? 'Active' : 'Inactive'}
                    </StatusPill>
                  </td>
                  <td>{new Date(row.createdAt).toLocaleDateString('en-GB')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {row.isActive && (
                        <button
                          type="button"
                          className="bo-btn bo-btn--ghost bo-btn--sm"
                          onClick={() => setDeactivating(row)}
                        >
                          Deactivate
                        </button>
                      )}
                      <button
                        type="button"
                        className="bo-btn bo-btn--ghost bo-btn--sm bo-btn--danger"
                        onClick={() => handleDelete(row)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {createOpen && (
        <CreateSigningAccountDialog
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreate}
        />
      )}

      {deactivating && (
        <DeactivateDialog
          account={deactivating}
          onClose={() => setDeactivating(null)}
          onConfirm={handleDeactivate}
        />
      )}
    </>
  );
}

function CreateSigningAccountDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, purpose: string, description: string) => void;
}) {
  const [accountName, setAccountName] = React.useState('');
  const [purpose, setPurpose] = React.useState('');
  const [description, setDescription] = React.useState('');

  const canCreate = accountName.trim().length > 0 && purpose.trim().length > 0;

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div className="bo-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="bo-modal__header">
          <h3 className="bo-modal__title">New signing account</h3>
        </div>
        <div className="bo-modal__body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input
              label="Account name"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="e.g. ERP Auto-Advance Signer"
            />
            <Input
              label="Purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. ERP_AUTO_ADVANCE"
              hint="Machine-readable purpose identifier."
            />
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
            />
          </div>
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!canCreate}
            onClick={() => onCreate(accountName.trim(), purpose.trim(), description)}
          >
            Create
          </Button>
        </div>
      </div>
    </div>
  );
}

function DeactivateDialog({
  account,
  onClose,
  onConfirm,
}: {
  account: SigningAccountResponse;
  onClose: () => void;
  onConfirm: (account: SigningAccountResponse, reason: string) => void;
}) {
  const [reason, setReason] = React.useState('');
  const canConfirm = reason.trim().length >= 20;

  return (
    <div className="bo-modal-scrim" onClick={onClose}>
      <div className="bo-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="bo-modal__header">
          <h3 className="bo-modal__title">Deactivate signing account</h3>
          <div className="bo-modal__sub bo-mono">{account.accountName}</div>
        </div>
        <div className="bo-modal__body">
          <div className="bo-alert bo-alert--warning" style={{ marginBottom: 14 }}>
            <Icon name="warning" size={14} />
            <div>
              Deactivating this account will hard-fail any lifecycle transition that depends on it
              until a replacement is configured.
            </div>
          </div>
          <Input
            label="Reason (≥20 chars)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Decommissioned as part of signing service migration."
            error={reason.length > 0 && !canConfirm ? 'At least 20 characters required.' : undefined}
          />
        </div>
        <div className="bo-modal__footer">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            disabled={!canConfirm}
            onClick={() => onConfirm(account, reason.trim())}
          >
            Deactivate
          </Button>
        </div>
      </div>
    </div>
  );
}
