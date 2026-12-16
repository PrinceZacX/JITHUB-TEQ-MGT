'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  MessageSquare,
  Plus,
  Send,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { getShellContext } from '@/app/actions/finance';
import {
  addServiceTicketComment,
  assignServiceTicket,
  closeServiceTicket,
  listCustomers,
  listServiceDeskMembers,
  listServiceTickets,
  resolveServiceTicket,
} from '@/app/actions/service-desk';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { ConfirmDialog } from '@/components/erp/ConfirmDialog';

type TicketRow = {
  id: string;
  customerId: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigneeUserId: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

export default function ServiceDeskTicketsPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [members, setMembers] = useState<Array<{ userId: string | null; userName: string | null; role: string; status: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  const [openTicket, setOpenTicket] = useState<any | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentInternal, setCommentInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const [confirmAction, setConfirmAction] = useState<{
    ticketId: string;
    action: 'resolve' | 'close';
  } | null>(null);

  const openTicketDetails = useCallback(async (ticketId: string) => {
    try {
      const response = await fetch(`/api/service-desk/tickets/${ticketId}`);
      if (!response.ok) throw new Error('Unable to load ticket thread.');
      const data = await response.json();
      setOpenTicket(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load ticket details.');
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, ticketsData, membersData, customersData] = await Promise.all([
        getShellContext(),
        listServiceTickets({ limit: 150 }),
        listServiceDeskMembers(),
        listCustomers().catch(() => []),
      ]);
      setShell(ctx);
      setTickets(ticketsData as TicketRow[]);
      setMembers(membersData.filter((m) => m.status === 'active'));
      setCustomers(customersData as Array<{ id: string; name: string }>);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load service tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get('status');
    const ticketParam = params.get('ticket');
    if (statusParam) setStatusFilter(statusParam);
    if (ticketParam) openTicketDetails(ticketParam);
  }, [openTicketDetails]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const memberMap = useMemo(
    () => new Map(members.filter((m) => m.userId).map((m) => [m.userId!, m.userName || 'Staff'])),
    [members],
  );

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all' && t.assigneeUserId !== assigneeFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, priorityFilter, assigneeFilter]);

  async function handleConfirmTicketAction() {
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      if (confirmAction.action === 'resolve') {
        await resolveServiceTicket(confirmAction.ticketId);
        setToast('Ticket marked as resolved.');
      } else {
        await closeServiceTicket(confirmAction.ticketId);
        setToast('Ticket closed.');
      }
      setConfirmAction(null);
      if (openTicket?.ticket?.id === confirmAction.ticketId) {
        setOpenTicket(null);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssign(ticketId: string, assigneeUserId: string) {
    if (!assigneeUserId) return;
    setSubmitting(true);
    try {
      await assignServiceTicket(ticketId, assigneeUserId);
      setToast('Ticket assigned.');
      await loadData();
      if (openTicket?.ticket?.id === ticketId) {
        await openTicketDetails(ticketId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddComment(ticketId: string) {
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      await addServiceTicketComment({
        ticketId,
        body: commentText,
        isInternal: commentInternal,
      });
      setCommentText('');
      setCommentInternal(false);
      await openTicketDetails(ticketId);
      setToast(commentInternal ? 'Internal note added.' : 'Reply posted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add comment.');
    } finally {
      setSubmitting(false);
    }
  }

  const openCount = tickets.filter((t) => t.status === 'open').length;
  const activeCount = tickets.filter((t) => ['open', 'in_progress', 'on_hold'].includes(t.status)).length;
  const resolvedCount = tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length;

  const columns: DataColumn<TicketRow>[] = [
    {
      id: 'title',
      header: 'Ticket',
      sortable: true,
      sortValue: (t) => t.title,
      csvValue: (t) => t.title,
      cell: (t) => (
        <button
          type="button"
          onClick={() => openTicketDetails(t.id)}
          className="text-left font-medium text-foreground hover:text-[var(--jt-teal-dark)] hover:underline dark:hover:text-[var(--jt-teal)]"
        >
          {t.title}
        </button>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      sortable: true,
      sortValue: (t) => customerMap.get(t.customerId) ?? t.customerId,
      csvValue: (t) => customerMap.get(t.customerId) ?? t.customerId,
      cell: (t) => (
        <span className="text-xs text-foreground">
          {customerMap.get(t.customerId) ?? `${t.customerId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'priority',
      header: 'Priority',
      sortable: true,
      sortValue: (t) => t.priority,
      csvValue: (t) => t.priority,
      cell: (t) => {
        const tone =
          t.priority === 'critical' || t.priority === 'urgent'
            ? 'danger'
            : t.priority === 'high'
              ? 'warning'
              : t.priority === 'normal'
                ? 'info'
                : 'neutral';
        return <StatusBadge status={t.priority} tone={tone} />;
      },
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (t) => t.status,
      csvValue: (t) => t.status,
      cell: (t) => <StatusBadge status={t.status} />,
    },
    {
      id: 'assignee',
      header: 'Assignee',
      sortable: true,
      sortValue: (t) => (t.assigneeUserId ? memberMap.get(t.assigneeUserId) ?? '' : ''),
      csvValue: (t) => (t.assigneeUserId ? memberMap.get(t.assigneeUserId) ?? t.assigneeUserId : 'Unassigned'),
      cell: (t) => (
        <span className="text-xs text-muted-foreground">
          {t.assigneeUserId ? memberMap.get(t.assigneeUserId) ?? 'Staff' : 'Unassigned'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      sortable: true,
      sortValue: (t) => String(t.createdAt),
      csvValue: (t) => new Date(t.createdAt).toISOString().slice(0, 10),
      cell: (t) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {new Date(t.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (t) => (
        <div className="flex items-center justify-end gap-1.5">
          <button type="button" className="row-action" onClick={() => openTicketDetails(t.id)}>
            Inspect
          </button>
          {t.status !== 'resolved' && t.status !== 'closed' && (
            <button
              type="button"
              className="row-action"
              onClick={() => setConfirmAction({ ticketId: t.id, action: 'resolve' })}
            >
              Resolve
            </button>
          )}
          {t.status !== 'closed' && (
            <button
              type="button"
              className="row-action danger"
              onClick={() => setConfirmAction({ ticketId: t.id, action: 'close' })}
            >
              Close
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="service-desk-tickets"
      breadcrumbs={[{ label: 'Service Desk', href: '/service-desk' }, { label: 'Tickets Queue' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Support Operations"
        title="Service Tickets Queue"
        description="Triage customer support cases, assign owners, track SLA commitments, and resolve incidents."
        actions={
          <Link href="/service-desk/tickets/new" className="primary-button">
            <Plus className="h-4 w-4" />
            New Ticket
          </Link>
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
          label="Open Queue"
          value={openCount}
          note="New & awaiting action"
          icon={<Ticket className="h-4 w-4" />}
          tone="teal"
        />
        <MetricCard
          label="Active Cases"
          value={activeCount}
          note="Open, in-progress & on hold"
          icon={<Clock className="h-4 w-4" />}
          tone="warning"
        />
        <MetricCard
          label="Resolved & Closed"
          value={resolvedCount}
          note="Completed support requests"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
        />
      </div>

      <DataTable
        data={filteredTickets}
        columns={columns}
        rowKey={(t) => t.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search tickets by subject or customer..."
        searchPredicate={(t, q) =>
          [t.title, customerMap.get(t.customerId), t.status, t.priority]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        filters={[
          {
            id: 'status',
            label: 'Filter by status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All statuses', value: 'all' },
              { label: 'Open', value: 'open' },
              { label: 'In Progress', value: 'in_progress' },
              { label: 'On Hold', value: 'on_hold' },
              { label: 'Resolved', value: 'resolved' },
              { label: 'Closed', value: 'closed' },
              { label: 'Cancelled', value: 'cancelled' },
            ],
          },
          {
            id: 'priority',
            label: 'Filter by priority',
            value: priorityFilter,
            onChange: setPriorityFilter,
            options: [
              { label: 'All priorities', value: 'all' },
              { label: 'Low', value: 'low' },
              { label: 'Normal', value: 'normal' },
              { label: 'High', value: 'high' },
              { label: 'Critical', value: 'critical' },
              { label: 'Urgent', value: 'urgent' },
            ],
          },
          {
            id: 'assignee',
            label: 'Filter by assignee',
            value: assigneeFilter,
            onChange: setAssigneeFilter,
            options: [
              { label: 'All assignees', value: 'all' },
              ...members
                .filter((m) => m.userId)
                .map((m) => ({ label: `${m.userName || 'Staff'} (${m.role})`, value: m.userId! })),
            ],
          },
        ]}
        exportFilename="service-desk-tickets"
        emptyTitle="No service tickets match"
        emptyDescription="Adjust queue filters or log a new customer support ticket."
        emptyAction={
          <Link href="/service-desk/tickets/new" className="primary-button">
            <Plus className="h-4 w-4" />
            Create Ticket
          </Link>
        }
      />

      {openTicket && (
        <div className="modal-backdrop" onClick={() => !submitting && setOpenTicket(null)}>
          <div
            className="modal-card max-w-3xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticket-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={openTicket.ticket?.status || 'open'} />
                  <StatusBadge status={openTicket.ticket?.priority || 'normal'} />
                </div>
                <h2 id="ticket-detail-title" className="mt-1.5 text-lg font-semibold text-foreground">
                  {openTicket.ticket?.title || 'Ticket Details'}
                </h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setOpenTicket(null)}
                aria-label="Close ticket details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-5 grid gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-muted-foreground">Customer</div>
                <div className="mt-0.5 font-medium text-foreground">
                  {customerMap.get(openTicket.ticket?.customerId) ??
                    openTicket.ticket?.customerId}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">Assignee</div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  <select
                    aria-label="Assign ticket"
                    className="h-7 rounded border border-border bg-card px-2 text-xs text-foreground"
                    value={openTicket.ticket?.assigneeUserId || ''}
                    onChange={(e) =>
                      openTicket.ticket && handleAssign(openTicket.ticket.id, e.target.value)
                    }
                    disabled={submitting}
                  >
                    <option value="">Unassigned</option>
                    {members
                      .filter((m) => m.userId)
                      .map((m) => (
                        <option key={m.userId!} value={m.userId!}>
                          {m.userName || m.userId}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">Created</div>
                <div className="mt-0.5 tabular-nums text-foreground">
                  {new Date(openTicket.ticket?.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mb-5">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Issue Description
              </div>
              <p className="whitespace-pre-wrap rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-foreground">
                {openTicket.ticket?.description || 'No description provided.'}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <MessageSquare className="h-3.5 w-3.5 text-[var(--jt-teal)]" />
                  Conversation & Audit Events
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={commentInternal}
                    onChange={(e) => setCommentInternal(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                  />
                  Internal staff note
                </label>
              </div>

              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {openTicket.comments?.map((c: any) => (
                  <div
                    key={c.id}
                    className={`rounded-lg border p-3 text-xs ${
                      c.isInternal
                        ? 'border-[var(--jt-warning-border)] bg-[var(--jt-warning-bg)]'
                        : 'border-border bg-card'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {memberMap.get(c.authorUserId) || 'Participant'}
                        {c.isInternal ? ' · Internal Note' : ''}
                      </span>
                      <span className="tabular-nums">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">{c.body}</p>
                  </div>
                ))}
                {openTicket.events?.map((ev: any) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground"
                  >
                    <span>
                      <strong className="text-foreground">
                        {String(ev.eventType).replaceAll('_', ' ')}
                      </strong>
                      {ev.toValue ? ` → ${ev.toValue}` : ''}
                    </span>
                    <span className="tabular-nums">{new Date(ev.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={commentInternal ? 'Add an internal staff note...' : 'Write a response to the customer...'}
                  className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                />
                <button
                  type="button"
                  disabled={submitting || !commentText.trim()}
                  onClick={() => openTicket.ticket && handleAddComment(openTicket.ticket.id)}
                  className="primary-button self-end"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
              {openTicket.ticket?.status !== 'resolved' && openTicket.ticket?.status !== 'closed' && (
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() =>
                    setConfirmAction({ ticketId: openTicket.ticket.id, action: 'resolve' })
                  }
                >
                  Resolve Ticket
                </button>
              )}
              {openTicket.ticket?.status !== 'closed' && (
                <button
                  type="button"
                  className="row-action danger"
                  onClick={() =>
                    setConfirmAction({ ticketId: openTicket.ticket.id, action: 'close' })
                  }
                >
                  Close Ticket
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.action === 'close' ? 'Close Service Ticket' : 'Resolve Service Ticket'}
        description={
          confirmAction?.action === 'close'
            ? 'Closing this ticket finalizes the case and prevents further updates.'
            : 'Mark this ticket as resolved? The client will see the resolved status.'
        }
        confirmLabel={confirmAction?.action === 'close' ? 'Close Ticket' : 'Resolve Ticket'}
        destructive={confirmAction?.action === 'close'}
        busy={submitting}
        onConfirm={handleConfirmTicketAction}
        onClose={() => setConfirmAction(null)}
      />
    </StandaloneShell>
  );
}
