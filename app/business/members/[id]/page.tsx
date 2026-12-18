'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { Plus, ShieldCheck, UserCheck, UserX, Users, X } from 'lucide-react';
import {
  getShellContext,
  inviteMember,
  listBusinesses,
  listBusinessMembers as listBizMembers,
  removeMembership,
  suspendMembership,
  updateMembershipRole,
} from '@/app/actions/finance';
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

type Member = {
  id: string;
  userId: string | null;
  role: string;
  status: string;
  deletedAt: Date | null;
  userName: string | null;
  userEmail: string | null;
};

type Business = {
  id: string;
  name: string;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  currency: string | null;
  status: string;
};

const ROLE_OPTIONS: { value: InviteRole; label: string }[] = [
  { value: 'owner', label: 'Owner (Full Access)' },
  { value: 'administrator', label: 'Administrator' },
  { value: 'finance_manager', label: 'Finance Manager' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'sales_officer', label: 'Sales Officer' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'viewer', label: 'Viewer (Read-Only)' },
];

export default function BusinessMembersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: businessId } = use(params);
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState<{ email: string; role: InviteRole }>({
    email: '',
    role: 'viewer',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmAction, setConfirmAction] = useState<{
    type: 'suspend' | 'remove';
    member: Member;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, bizList, membersData] = await Promise.all([
        getShellContext(),
        listBusinesses(),
        listBizMembers({ businessId }),
      ]);
      setShell(ctx);
      const biz = bizList.find((b) => b.id === businessId);
      if (biz) {
        setBusiness({
          id: biz.id,
          name: biz.name,
          legalName: biz.legalName || null,
          email: biz.email || null,
          phone: biz.phone || null,
          city: biz.city || null,
          country: biz.country || null,
          currency: biz.currency || null,
          status: biz.status,
        });
      }
      setMembers(
        membersData.map((m) => ({
          id: m.id,
          userId: m.userId,
          role: m.role,
          status: m.status,
          deletedAt: m.deletedAt,
          userName: m.userName || null,
          userEmail: m.userEmail || null,
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load business members.');
    } finally {
      setLoading(false);
    }
  }, [businessId]);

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
    setFormError('');
    setSubmitting(true);
    try {
      await inviteMember({ businessId, email: inviteForm.email, role: inviteForm.role });
      setInviteOpen(false);
      setInviteForm({ email: '', role: 'viewer' });
      setToast(`Invitation sent to ${inviteForm.email}.`);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to send invitation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateRole(userId: string, newRole: InviteRole) {
    setError(null);
    try {
      await updateMembershipRole({ businessId, userId, role: newRole });
      setToast('Member role updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update member role.');
    }
  }

  async function handleConfirmMemberAction() {
    if (!confirmAction || !confirmAction.member.userId) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === 'suspend') {
        await suspendMembership({ businessId, userId: confirmAction.member.userId });
        setToast(`Suspended ${confirmAction.member.userName || confirmAction.member.userEmail}.`);
      } else {
        await removeMembership({ businessId, userId: confirmAction.member.userId });
        setToast(`Removed ${confirmAction.member.userName || confirmAction.member.userEmail}.`);
      }
      setConfirmAction(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update member status.');
    } finally {
      setConfirmBusy(false);
    }
  }

  const activeCount = members.filter((m) => m.status === 'active').length;
  const suspendedCount = members.filter((m) => m.status === 'suspended').length;

  const columns: DataColumn<Member>[] = [
    {
      id: 'member',
      header: 'Team Member',
      sortable: true,
      sortValue: (m) => m.userName || m.userEmail || '',
      csvValue: (m) => `${m.userName || 'Pending'} (${m.userEmail || ''})`,
      cell: (m) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
            {(m.userName || m.userEmail || 'U').charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="truncate font-medium text-foreground">
              {m.userName || 'Invited User'}
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              {m.userEmail || '—'}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Assigned Role',
      sortable: true,
      sortValue: (m) => m.role,
      csvValue: (m) => m.role,
      cell: (m) => (
        <select
          aria-label={`Role for ${m.userName || 'member'}`}
          className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground disabled:opacity-60"
          value={m.role as InviteRole}
          onChange={(e) => handleUpdateRole(m.userId ?? '', e.target.value as InviteRole)}
          disabled={m.role === 'owner' || !m.userId}
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (m) => m.status,
      csvValue: (m) => m.status,
      cell: (m) => <StatusBadge status={m.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (m) => (
        <div className="flex items-center justify-end gap-1.5">
          {m.role !== 'owner' && m.userId ? (
            <>
              {m.status === 'active' && (
                <button
                  type="button"
                  className="row-action"
                  onClick={() => setConfirmAction({ type: 'suspend', member: m })}
                >
                  Suspend
                </button>
              )}
              <button
                type="button"
                className="row-action danger"
                onClick={() => setConfirmAction({ type: 'remove', member: m })}
              >
                Remove
              </button>
            </>
          ) : (
            <span className="text-[11px] text-muted-foreground">Protected</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="Users"
      breadcrumbs={[{ label: 'Administration' }, { label: 'Team & Permissions' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Access Governance"
        title={business ? `${business.name} — Team & Permissions` : 'Team & Permissions'}
        description="Manage organisation members, role-based access permissions, and pending workspace invitations."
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
            Invite Member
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
          label="Total Members"
          value={members.length}
          note={business ? `${business.currency || 'UGX'} · ${business.country || ''}` : 'Workspace access'}
          icon={<Users className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Active Members"
          value={activeCount}
          note="Currently authorized"
          icon={<UserCheck className="h-4 w-4" />}
          tone="success"
        />
        <MetricCard
          label="Suspended"
          value={suspendedCount}
          note="Access paused"
          icon={<UserX className="h-4 w-4" />}
          tone={suspendedCount > 0 ? 'warning' : 'neutral'}
        />
      </div>

      {business && (
        <div className="mb-6 grid gap-3 rounded-[var(--jt-radius)] border border-border bg-card p-4 text-xs sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-muted-foreground">Entity Name</div>
            <div className="mt-0.5 font-semibold text-foreground">{business.name}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Legal Name</div>
            <div className="mt-0.5 font-medium text-foreground">{business.legalName || '—'}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Location & Currency</div>
            <div className="mt-0.5 font-medium text-foreground">
              {[business.city, business.country].filter(Boolean).join(', ') || '—'} ·{' '}
              {business.currency || 'UGX'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Workspace Status</div>
            <div className="mt-0.5">
              <StatusBadge status={business.status} />
            </div>
          </div>
        </div>
      )}

      <DataTable
        data={members}
        columns={columns}
        rowKey={(m) => m.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search members by name, email, or role..."
        searchPredicate={(m, q) =>
          [m.userName, m.userEmail, m.role, m.status]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        exportFilename="business-members"
        emptyTitle="No team members found"
        emptyDescription="Invite accountants, finance managers, sales officers, or viewers to collaborate."
        emptyAction={
          <button type="button" className="primary-button" onClick={() => setInviteOpen(true)}>
            <Plus className="h-4 w-4" />
            Invite First Member
          </button>
        }
      />

      {inviteOpen && (
        <div className="modal-backdrop" onClick={() => !submitting && setInviteOpen(false)}>
          <div
            className="modal-card max-w-lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--jt-teal)]" />
                <h2 id="invite-dialog-title" className="text-base font-semibold text-foreground">
                  Invite Team Member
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
              <FormSection title="Invitation Details">
                <div>
                  <label htmlFor="invite-email" className="mb-1 block text-xs font-medium text-foreground">
                    Work Email Address *
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    placeholder="colleague@company.com"
                    className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="invite-role" className="mb-1 block text-xs font-medium text-foreground">
                    RBAC Role *
                  </label>
                  <select
                    id="invite-role"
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
        open={Boolean(confirmAction)}
        title={confirmAction?.type === 'suspend' ? 'Suspend Member' : 'Remove Member'}
        description={
          confirmAction?.type === 'suspend'
            ? `Suspend ${confirmAction.member.userName || confirmAction.member.userEmail}? They will lose workspace access immediately.`
            : `Permanently remove ${confirmAction?.member.userName || confirmAction?.member.userEmail} from ${business?.name || 'this organisation'}? This action cannot be undone.`
        }
        confirmLabel={confirmAction?.type === 'suspend' ? 'Suspend Access' : 'Remove Member'}
        destructive
        busy={confirmBusy}
        onConfirm={handleConfirmMemberAction}
        onClose={() => setConfirmAction(null)}
      />
    </StandaloneShell>
  );
}
