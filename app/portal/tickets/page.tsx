'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, Plus, Send, X } from 'lucide-react';
import {
  addClientServiceTicketComment,
  createClientServiceTicket,
  getClientServiceTicket,
  listClientServiceTickets,
} from '@/app/actions/service-desk';
import { PortalShell } from '@/components/erp/PortalShell';
import { PageHeader } from '@/components/erp/ErpShell';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type Priority = 'low' | 'normal' | 'high' | 'critical' | 'urgent';

export default function ClientPortalTicketsPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState('');

  const [openTicket, setOpenTicket] = useState<any | null>(null);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showNewTicket, setShowNewTicket] = useState(false);
  const [formError, setFormError] = useState('');
  const [newTicketForm, setNewTicketForm] = useState<{
    title: string;
    description: string;
    priority: Priority;
  }>({ title: '', description: '', priority: 'normal' });

  const openTicketDetails = useCallback(async (ticketId: string) => {
    try {
      const data = await getClientServiceTicket(ticketId);
      setOpenTicket(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load request details.');
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ticketsData = await listClientServiceTickets({ limit: 100 });
      setTickets(ticketsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load service requests.');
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
    const ticketId = params.get('ticket');
    if (params.get('new') === '1') setShowNewTicket(true);
    if (ticketId) openTicketDetails(ticketId);
  }, [openTicketDetails]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'all') return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!newTicketForm.title.trim()) return;
    setSubmitting(true);
    setFormError('');
    try {
      await createClientServiceTicket({
        title: newTicketForm.title.trim(),
        description: newTicketForm.description.trim(),
        priority: newTicketForm.priority,
      });
      setShowNewTicket(false);
      setNewTicketForm({ title: '', description: '', priority: 'normal' });
      setToast('Service request submitted.');
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddComment(ticketId: string) {
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      await addClientServiceTicketComment({ ticketId, body: commentText });
      setCommentText('');
      await openTicketDetails(ticketId);
      setToast('Reply posted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post reply.');
    } finally {
      setSubmitting(false);
    }
  }

  const columns: DataColumn<any>[] = [
    {
      id: 'title',
      header: 'Request Subject',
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
      id: 'priority',
      header: 'Priority',
      sortable: true,
      sortValue: (t) => t.priority,
      csvValue: (t) => t.priority,
      cell: (t) => <StatusBadge status={t.priority} />,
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
      id: 'createdAt',
      header: 'Submitted',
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
      id: 'updatedAt',
      header: 'Last Updated',
      sortable: true,
      sortValue: (t) => String(t.updatedAt),
      csvValue: (t) => new Date(t.updatedAt).toISOString().slice(0, 10),
      cell: (t) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {new Date(t.updatedAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (t) => (
        <button type="button" className="row-action" onClick={() => openTicketDetails(t.id)}>
          Open Thread
        </button>
      ),
    },
  ];

  return (
    <PortalShell activeTab="tickets">
      <PageHeader
        eyebrow="Client Support"
        title="Service Requests"
        description="Submit new inquiries, attach clarifications, and follow live ticket updates."
        actions={
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setFormError('');
              setShowNewTicket(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Request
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

      <DataTable
        data={filteredTickets}
        columns={columns}
        rowKey={(t) => t.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search your requests..."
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
            ],
          },
        ]}
        emptyTitle="No service requests found"
        emptyDescription="Submit a request to get help from your service desk team."
        emptyAction={
          <button type="button" className="primary-button" onClick={() => setShowNewTicket(true)}>
            <Plus className="h-4 w-4" />
            Create Request
          </button>
        }
      />

      {showNewTicket && (
        <div className="modal-backdrop" onClick={() => !submitting && setShowNewTicket(false)}>
          <div
            className="modal-card max-w-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="portal-new-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <h2 id="portal-new-title" className="text-base font-semibold text-foreground">
                Submit Service Request
              </h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowNewTicket(false)}
                disabled={submitting}
                aria-label="Close new request modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-3 py-2 text-xs text-[var(--jt-danger-fg)]">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <FormSection title="Request Details">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="pt-title" className="mb-1 block text-xs font-medium text-foreground">
                      Subject *
                    </label>
                    <input
                      id="pt-title"
                      type="text"
                      required
                      placeholder="Brief summary of your issue"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={newTicketForm.title}
                      onChange={(e) =>
                        setNewTicketForm({ ...newTicketForm, title: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-prio" className="mb-1 block text-xs font-medium text-foreground">
                      Urgency
                    </label>
                    <select
                      id="pt-prio"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={newTicketForm.priority}
                      onChange={(e) =>
                        setNewTicketForm({
                          ...newTicketForm,
                          priority: e.target.value as Priority,
                        })
                      }
                    >
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="pt-desc" className="mb-1 block text-xs font-medium text-foreground">
                    Details
                  </label>
                  <textarea
                    id="pt-desc"
                    rows={4}
                    placeholder="Provide any invoice numbers, screenshots, or context..."
                    className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                    value={newTicketForm.description}
                    onChange={(e) =>
                      setNewTicketForm({ ...newTicketForm, description: e.target.value })
                    }
                  />
                </div>
              </FormSection>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowNewTicket(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {openTicket && (
        <div className="modal-backdrop" onClick={() => !submitting && setOpenTicket(null)}>
          <div
            className="modal-card max-w-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="portal-ticket-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={openTicket.ticket?.status || 'open'} />
                  <StatusBadge status={openTicket.ticket?.priority || 'normal'} />
                </div>
                <h2 id="portal-ticket-title" className="mt-1.5 text-lg font-semibold text-foreground">
                  {openTicket.ticket?.title || 'Request Details'}
                </h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setOpenTicket(null)}
                aria-label="Close request modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Description
              </div>
              <p className="whitespace-pre-wrap rounded-lg border border-border bg-card p-3 text-xs text-foreground">
                {openTicket.ticket?.description || 'No description provided.'}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <MessageSquare className="h-3.5 w-3.5 text-[var(--jt-teal)]" />
                Conversation
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {openTicket.comments?.map((c: any) => (
                  <div key={c.id} className="rounded-lg border border-border bg-card p-3 text-xs">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {c.authorUserId === openTicket.ticket?.customerId ? 'You' : 'Support Team'}
                      </span>
                      <span className="tabular-nums">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">{c.body}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                />
                <button
                  type="button"
                  disabled={submitting || !commentText.trim()}
                  onClick={() => openTicket.ticket && handleAddComment(openTicket.ticket.id)}
                  className="primary-button self-end"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Sending...' : 'Reply'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
