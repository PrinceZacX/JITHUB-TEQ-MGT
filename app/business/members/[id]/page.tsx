'use client';

import { useEffect, useState } from 'react';
import { Plus, X, AlertCircle, User, ShieldCheck } from 'lucide-react';
import {
  createBusinessInvitation,
  revokeBusinessInvitation,
  resendBusinessInvitation,
  listServiceDeskMembers,
} from '@/app/actions/service-desk';
import {
  listBusinesses,
  listBusinessMembers as listBizMembers,
  inviteMember,
  updateMembershipRole,
  suspendMembership,
  removeMembership,
} from '@/app/actions/finance';
import Link from 'next/link';

type InviteRole = 'owner' | 'administrator' | 'finance_manager' | 'accountant' | 'sales_officer' | 'cashier' | 'viewer';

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
  country: string;
  currency: string | null;
  status: string;
  createdAt: Date;
};

export default async function BusinessMembersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: businessId } = await params;
  const [business, setBusiness] = useState<Business | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [openInviteForm, setOpenInviteForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  type InviteForm = {
    email: string;
    role: InviteRole;
  };
  const [inviteForm, setInviteForm] = useState<InviteForm>({ email: '', role: 'viewer' });
  const [submitting, setSubmitting] = useState(false);

  // Keyboard navigation: Esc closes invite form and confirmation dialog
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (confirmRemove) {
          setConfirmRemove(null);
        } else if (openInviteForm) {
          setOpenInviteForm(false);
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openInviteForm, confirmRemove]);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const businesses = await listBusinesses();
      const biz = businesses.find((b) => b.id === businessId);
      if (biz) {
        setBusiness({
          id: biz.id,
          name: biz.name,
          legalName: biz.legalName || null,
          email: biz.email || null,
          phone: biz.phone || null,
          city: biz.city || null,
          country: biz.country,
          currency: biz.currency || null,
          status: biz.status,
          createdAt: biz.createdAt,
        });
      }
      const membersData = await listBizMembers({ businessId });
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
    } catch (err: any) {
      setError(err.message || 'Failed to load business members.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [businessId]);

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await inviteMember({ businessId, email: inviteForm.email, role: inviteForm.role });
      setOpenInviteForm(false);
      setInviteForm({ email: '', role: 'viewer' });
      setSuccess('Invitation sent successfully.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to send invitation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateRole(userId: string, newRole: string) {
    setError(null);
    try {
      await updateMembershipRole({ businessId, userId, role: newRole as InviteRole });
      setSuccess('Member role updated.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to update member role.');
    }
  }

  async function handleSuspend(userId: string) {
    setError(null);
    try {
      await suspendMembership({ businessId, userId });
      setSuccess('Member suspended.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to suspend member.');
    }
  }

  async function handleRemove(userId: string) {
    setConfirmRemove(userId);
  }

  async function handleConfirmRemove() {
    if (!confirmRemove) return;
    try {
      await removeMembership({ businessId, userId: confirmRemove });
      setSuccess('Member removed.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to remove member.');
    } finally {
      setConfirmRemove(null);
    }
  }

  const roleOptions: { value: InviteRole; label: string }[] = [
    { value: 'owner', label: 'Owner (full access)' },
    { value: 'administrator', label: 'Administrator' },
    { value: 'finance_manager', label: 'Finance Manager' },
    { value: 'accountant', label: 'Accountant' },
    { value: 'sales_officer', label: 'Sales Officer' },
    { value: 'cashier', label: 'Cashier' },
    { value: 'viewer', label: 'Viewer (read-only)' },
  ];

  const statusConfig: Record<string, { label: string; color: string; icon: string }> = {
    active: { label: 'Active', color: 'bg-green-100 text-green-700 border-green-200', icon: 'check' },
    suspended: { label: 'Suspended', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: 'pause' },
    removed: { label: 'Removed', color: 'bg-rose-100 text-rose-700 border-rose-200', icon: 'x' },
    pending: { label: 'Pending', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: 'clock' },
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <header className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-jt-border/50 bg-jt-surface/80 backdrop-blur-md shadow-sm">
          <div>
            <h1 className="text-lg font-semibold text-jt-text-strong tracking-tight">
              Business Members
            </h1>
          </div>
        </header>
        <section className="border border-jt-border rounded-[var(--jt-radius)] bg-jt-surface shadow-sm">
          <div className="p-8 flex items-center justify-center gap-3">
            <div className="h-5 w-24 rounded-full bg-jt-border/50 animate-pulse" />
            <div className="h-5 w-48 rounded-full bg-jt-border/50 animate-pulse" />
            <p className="text-sm text-jt-muted">Loading members…</p>
          </div>
        </section>
      </div>
    );
  }

  if (error && !business && !members.length) {
    return (
      <div className="space-y-6">
        <header className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-jt-border/50 bg-jt-surface/80 backdrop-blur-md shadow-sm">
          <div>
            <h1 className="text-lg font-semibold text-jt-text-strong tracking-tight">
              Business Members
            </h1>
          </div>
        </header>
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm" role="alert">
          <AlertCircle size={14} className="mr-2" />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar header — compact, Liquid Glass functional layer */}
      <header className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-jt-border/50 bg-jt-surface/80 backdrop-blur-md shadow-sm">
        <div>
          <h1 className="text-lg font-semibold text-jt-text-strong tracking-tight">
            Business Members
          </h1>
          <p className="text-sm text-jt-muted">
            Manage team access and permissions for {business?.name || 'this business'}
          </p>
        </div>
        <button
          onClick={() => setOpenInviteForm(true)}
          className="primary-button px-4 py-2.5 text-sm font-medium min-h-[28px] min-w-[28px]"
        >
          <Plus size={14} /> Invite Member
        </button>
      </header>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm" role="alert">
          <AlertCircle size={14} className="mr-2" />
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg border border-green-200 bg-green-50 text-green-700 text-sm">
          <ShieldCheck size={14} className="mr-2" />
          {success}
        </div>
      )}

      {business ? (
        <>
          <section className="border border-jt-border rounded-[var(--jt-radius)] bg-jt-surface shadow-sm">
            <div className="p-6 border-b border-jt-border/50">
              <h2 className="text-lg font-semibold text-jt-text">{business.name}</h2>
              <p className="text-sm text-jt-muted mt-1">
                {business.email || 'No email'} · {business.city || 'No city'}
                {business.country ? `, ${business.country}` : ''}
              </p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-jt-muted uppercase tracking-wider mb-3">
                    Business Details
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Legal Name</span>
                      <span className="text-jt-text">{business.legalName || '—'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Currency</span>
                      <span className="text-jt-text">{business.currency}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Phone</span>
                      <span className="text-jt-text">{business.phone || '—'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Address</span>
                      <span className="text-jt-text truncate max-w-[200px]">
                        {business.city || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Status</span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border min-h-[20px] min-w-[20px] ${
                          business.status === 'active'
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : 'bg-rose-100 text-rose-700 border-rose-200'
                        }`}
                        aria-label={`Business status: ${business.status}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
                        {business.status}
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-jt-muted uppercase tracking-wider mb-3">
                    Member Summary
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Total Members</span>
                      <span className="text-jt-text font-medium">{members.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Active</span>
                      <span className="text-jt-text font-medium text-green-600">
                        {members.filter((m) => m.status === 'active').length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-jt-muted">Suspended</span>
                      <span className="text-jt-text font-medium text-amber-600">
                        {members.filter((m) => m.status === 'suspended').length}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="border border-jt-border rounded-[var(--jt-radius)] bg-jt-surface shadow-sm">
            <div className="p-6 border-b border-jt-border/50">
              <h3 className="text-lg font-semibold text-jt-text">Team Members</h3>
            </div>
            <div className="p-6">
              {members.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <User size={36} className="text-jt-muted/50 mb-4" />
                  <p className="text-sm text-jt-muted mb-4">No team members yet.</p>
                  <button
                    className="primary-button"
                    onClick={() => setOpenInviteForm(true)}
                  >
                    <Plus size={14} /> Invite First Member
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-jt-border/50 bg-jt-surface/50 sticky top-0 z-10">
                        <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                          Member
                        </th>
                        <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-jt-border/50">
                      {members.map((member, i) => (
                        <tr
                          key={member.id}
                          className={`hover:bg-jt-surface/50 transition-colors group border-b border-jt-border/50 last:border-0 ${i % 2 === 1 ? 'bg-jt-surface/30' : ''}`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                                <span className="text-blue-600 font-medium text-xs">
                                  {member.userName?.charAt(0) || 'U'}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-jt-text truncate">
                                  {member.userName || 'Unknown User'}
                                </p>
                                <p className="text-xs text-jt-muted truncate">
                                  {member.userEmail || '—'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              aria-label={`Role for ${member.userName || 'member'}`}
                              className="border border-jt-border rounded-lg px-3 py-2.5 bg-jt-surface text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal transition-all min-h-[28px]"
                              value={member.role as InviteRole}
                              onChange={(e) =>
                                handleUpdateRole(member.userId ?? '', e.target.value as InviteRole)
                              }
                              disabled={member.role === 'owner'}
                            >
                              {roleOptions.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                            {member.role === 'owner' && (
                              <span className="ml-2 text-[10px] text-jt-muted">Owner</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border min-h-[20px] min-w-[20px] ${
                                statusConfig[member.status]?.color || statusConfig.pending.color
                              }`}
                              aria-label={`Status: ${statusConfig[member.status]?.label || member.status}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full bg-current opacity-60`} />
                              {statusConfig[member.status]?.label || member.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex items-center gap-1">
                              {member.role !== 'owner' && member.status === 'active' && (
                                <button
                                  onClick={() => handleSuspend(member.userId ?? '')}
                                  className="row-action text-amber-600 hover:bg-amber-50 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
                                  aria-label="Suspend member"
                                  title="Suspend member"
                                >
                                  Suspend
                                </button>
                              )}
                              {member.role !== 'owner' && (
                                <button
                                  onClick={() => handleRemove(member.userId ?? '')}
                                  className="row-action text-rose-600 hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                                  aria-label="Remove member"
                                  title="Remove member"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      ) : null}

      {openInviteForm && (
        <section
          className="border border-jt-border rounded-[var(--jt-radius)] bg-jt-surface shadow-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-dialog-title"
        >
          <div className="p-6 border-b border-jt-border/50">
            <h3 id="invite-dialog-title" className="text-lg font-semibold text-jt-text">
              Invite New Member
            </h3>
          </div>
          <div className="p-6">
            <form onSubmit={handleInviteSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="invite-email"
                    className="block text-xs font-semibold text-jt-muted uppercase tracking-wider mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    className="w-full border border-jt-border rounded-lg px-3 py-2.5 bg-jt-surface text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    placeholder="name@business.com"
                  />
                </div>
                <div>
                  <label
                    htmlFor="invite-role"
                    className="block text-xs font-semibold text-jt-muted uppercase tracking-wider mb-1.5"
                  >
                    Role
                  </label>
                  <select
                    id="invite-role"
                    className="w-full border border-jt-border rounded-lg px-3 py-2.5 bg-jt-surface text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal"
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as InviteRole })}
                  >
                    {roleOptions.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-4">
                <p className="text-xs text-jt-muted mb-2">Role descriptions:</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                  {roleOptions.map((r) => (
                    <div key={r.value} className="flex items-start gap-2 p-2 rounded-lg border border-jt-border/50 bg-jt-surface/50">
                      <span className="text-[10px] font-semibold text-jt-muted">{r.value}</span>
                      <span className="text-[10px] text-jt-muted">{r.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  className="button-secondary flex-1 px-4 py-2.5 text-sm font-medium min-h-[28px]"
                  onClick={() => setOpenInviteForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button flex-1 px-4 py-2.5 text-sm font-medium min-h-[28px]" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Confirmation dialog for member removal */}
      {confirmRemove && (
        <section
          className="border border-jt-border rounded-[var(--jt-radius)] bg-jt-surface shadow-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-remove-title"
        >
          <div className="p-6 border-b border-jt-border/50">
            <h3 id="confirm-remove-title" className="text-lg font-semibold text-jt-text-strong">
              Remove Member
            </h3>
          </div>
          <div className="p-6">
            <p className="text-sm text-jt-text">
              Are you sure you want to remove this member? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setConfirmRemove(null)}
                className="px-4 py-2.5 text-sm font-medium text-jt-muted hover:bg-jt-surface/50 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRemove}
                disabled={submitting}
                className="px-4 py-2.5 text-sm font-medium text-white bg-jt-teal hover:bg-jt-teal-dark rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {submitting ? 'Processing…' : 'Remove Member'}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
