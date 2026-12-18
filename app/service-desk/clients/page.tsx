'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mail, Plus, RefreshCw, ShieldCheck, UserCheck, Users, X } from 'lucide-react';
import { getShellContext } from '@/app/actions/finance';
import {
  createBusinessInvitation,
  listBusinessInvitations,
  listServiceDeskMembers,
  resendBusinessInvitation,
  revokeBusinessInvitation,
} from '@/app/actions/service-desk';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { ConfirmDialog } from '@/components/erp/ConfirmDialog';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type InviteRole =
  | 'owner'
  | 'administrator'
  | 'finance_manager'
  | 'accountant'
  | 'sales_officer'
  | 'cashier'
  | 'viewer';

const ROLE_OPTIONS: Array<{ value: InviteRole; label: string }> = [
  { value: 'viewer', label: 'Viewer (Read-Only Portal)' },
  { value: 'cashier', label: 'Cashier (Payments)' },
  { value: 'sales_officer', label: 'Sales Officer' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'finance_manager', label: 'Finance Manager' },
  { value: 'administrator', label: 'Administrator' },
  { value: 'owner', label: 'Owner (Full Access)' },
];

export default function ServiceDeskClientsPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState<{
    email: string;
    role: InviteRole;
    expiresInDays: number;
  }>({ email: '', role: 'viewer', expiresInDays: 7 });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [revokeTarget, setRevokeTarget] = useState<any | null>(null);
  const [revoking, setRevoking] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, clientsData, invitesData] = await Promise.all([
        getShellContext(),
        listServiceDeskMembers(),
        listBusinessInvitations(),
      ]);
      setShell(ctx);
      setClients(clientsData.filter((c) => c.status === 'active'));
      setInvitations(invitesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portal clients.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      await createBusinessInvitation(inviteForm);
      setInviteOpen(false);
      setInviteForm({ email: '', role: 'viewer', expiresInDays: 7 });
      setToast(`Invitation sent to ${inviteForm.email}.`);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to send invitation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend(invitationId: string, email: string) {
    try {
      await resendBusinessInvitation(invitationId);
      setToast(`Resent invitation to ${email}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend invitation.');
    }
  }

  async function handleConfirmRevoke() {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await revokeBusinessInvitation(revokeTarget.id);
      setToast(`Revoked invitation for ${revokeTarget.email}.`);
      setRevokeTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke invitation.');
    } finally {
      setRevoking(false);
    }
  }

  const clientColumns: DataColumn<any>[] = [
    {
      id: 'name',
      header: 'Member',
      sortable: true,
      sortValue: (c) => c.userName || c.userEmail || '',
      csvValue: (c) => `${c.userName || ''} (${c.userEmail || ''})`,
      cell: (c) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
            {(c.userName || c.userEmail || 'U').charAt(0).toUpperCase()}
          </span>
          <div>
            <div className="font-medium text-foreground">{c.userName || 'Portal User'}</div>
            <div className="text-[11px] text-muted-foreground">{c.userEmail || '—'}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      sortable: true,
      sortValue: (c) => c.role,
      csvValue: (c) => c.role,
      cell: (c) => (
        <span className="text-xs font-medium capitalize text-foreground">
          {String(c.role).replaceAll('_', ' ')}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (c) => c.status,
      csvValue: (c) => c.status,
      cell: (c) => <StatusBadge status={c.status} />,
    },
  ];

  const inviteColumns: DataColumn<any>[] = [
    {
      id: 'email',
      header: 'Invited Email',
      sortable: true,
      sortValue: (i) => i.email,
      csvValue: (i) => i.email,
      cell: (i) => <span className="font-medium text-foreground">{i.email}</span>,
    },
    {
      id: 'role',
      header: 'Role',
      sortable: true,
      sortValue: (i) => i.role,
      csvValue: (i) => i.role,
      cell: (i) => (
        <span className="text-xs capitalize text-muted-foreground">
          {String(i.role).replaceAll('_', ' ')}
        </span>
      ),
    },
    {
      id: 'expiresAt',
      header: 'Expires',
      sortable: true,
      sortValue: (i) => String(i.expiresAt),
      csvValue: (i) => new Date(i.expiresAt).toISOString().slice(0, 10),
      cell: (i) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {new Date(i.expiresAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (i) => i.status,
      csvValue: (i) => i.status,
      cell: (i) => <StatusBadge status={i.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (i) => (
        <div className="flex items-center justify-end gap-1.5">
          {i.status === 'pending' ? (
            <>
              <button
                type="button"
                className="row-action inline-flex items-center gap-1"
                onClick={() => handleResend(i.id, i.email)}
              >
                <RefreshCw className="h-3 w-3" />
                Resend
              </button>
              <button
                type="button"
                className="row-action danger"
                onClick={() => setRevokeTarget(i)}
              >
                Revoke
              </button>
            </>
          ) : (
            <span className="text-[11px] text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
  ];

  const pendingCount = invitations.filter((i) => i.status === 'pending').length;

  return (
    <StandaloneShell
      context={shell}
      activeKey="service-desk-clients"
      breadcrumbs={[{ label: 'Service Desk', href: '/service-desk' }, { label: 'Portal Clients' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Portal Access"
        title="Portal Clients & Invitations"
        description="Provision external client access and track workspace invitations."
        actions={
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setFormError('');
              setInviteOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Invite Client
          </button>
        }
      />

      {toast && (
        <div className="toast-message mb-4 flex items-center justify-between gap-2" role="status">
          <span>{toast}</span>
          <button type="button" className="text-xs underline" onClick={() => setToast('')}>
            Dismiss
          </button>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Active Members"
          value={clients.length}
          note="Provisioned workspace users"
          icon={<UserCheck className="h-4 w-4" />}
          tone="success"
        />
        <MetricCard
          label="Pending Invitations"
          value={pendingCount}
          note="Awaiting acceptance"
          icon={<Mail className="h-4 w-4" />}
          tone={pendingCount > 0 ? 'warning' : 'neutral'}
        />
        <MetricCard
          label="Total Invitations"
          value={invitations.length}
          note="Historical invite ledger"
          icon={<Users className="h-4 w-4" />}
          tone="primary"
        />
      </div>

      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-base font-semibold text-foreground">Active Members & Clients</h2>
          <DataTable
            data={clients}
            columns={clientColumns}
            rowKey={(c) => c.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search active members..."
            exportFilename="service-desk-clients"
            emptyTitle="No active client members"
            emptyDescription="Send an invitation to grant portal access to a client contact."
          />
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-foreground">Client Invitations</h2>
          <DataTable
            data={invitations}
            columns={inviteColumns}
            rowKey={(i) => i.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search invitations by email or status..."
            exportFilename="service-desk-invitations"
            emptyTitle="No invitations sent"
            emptyDescription="Invite clients or team members to collaborate on support tickets."
            emptyAction={
              <button type="button" className="primary-button" onClick={() => setInviteOpen(true)}>
                <Plus className="h-4 w-4" />
                Send First Invitation
              </button>
            }
          />
        </section>
      </div>

      {inviteOpen && (
        <div className="modal-backdrop" onClick={() => !submitting && setInviteOpen(false)}>
          <div
            className="modal-card max-w-lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-invite-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--jt-teal)]" />
                <h2 id="sd-invite-title" className="text-base font-semibold text-foreground">
                  Invite Portal Client
                </h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setInviteOpen(false)}
                disabled={submitting}
                aria-label="Close invite modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-3 py-2 text-xs text-[var(--jt-danger-fg)]">
                {formError}
              </div>
            )}

            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <FormSection title="Invitation Settings">
                <div>
                  <label htmlFor="sd-inv-email" className="mb-1 block text-xs font-medium text-foreground">
                    Email Address *
                  </label>
                  <input
                    id="sd-inv-email"
                    type="email"
                    required
                    placeholder="client@organisation.com"
                    className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sd-inv-role" className="mb-1 block text-xs font-medium text-foreground">
                      Assigned Role
                    </label>
                    <select
                      id="sd-inv-role"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={inviteForm.role}
                      onChange={(e) =>
                        setInviteForm({ ...inviteForm, role: e.target.value as InviteRole })
                      }
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sd-inv-exp" className="mb-1 block text-xs font-medium text-foreground">
                      Expires In (Days)
                    </label>
                    <input
                      id="sd-inv-exp"
                      type="number"
                      min={1}
                      max={30}
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground tabular-nums"
                      value={inviteForm.expiresInDays}
                      onChange={(e) =>
                        setInviteForm({
                          ...inviteForm,
                          expiresInDays: parseInt(e.target.value, 10) || 7,
                        })
                      }
                    />
                  </div>
                </div>
              </FormSection>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setInviteOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke Client Invitation"
        description={`Revoke the pending invitation for ${revokeTarget?.email}? The invite link will no longer work.`}
        confirmLabel="Revoke Invitation"
        destructive
        busy={revoking}
        onConfirm={handleConfirmRevoke}
        onClose={() => setRevokeTarget(null)}
      />
    </StandaloneShell>
  );
}
