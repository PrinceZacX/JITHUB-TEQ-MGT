'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Filter, ChevronDown, MoreHorizontal, X, ArrowLeft, FileText as FileTextIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  listServiceTickets,
  updateServiceTicket,
  assignServiceTicket,
  resolveServiceTicket,
  closeServiceTicket,
  addServiceTicketComment,
  listServiceTicketComments,
  listServiceDeskMembers,
} from '@/app/actions/service-desk';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';

export default function ServiceDeskTicketsPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    assignee: '',
    search: '',
  });
  const [openTicket, setOpenTicket] = useState<any | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentInternal, setCommentInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    ticketId: string;
    action: 'resolve' | 'close';
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard navigation: Esc closes ticket modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && openTicket) {
        setOpenTicket(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openTicket]);

  async function loadData() {
    setLoading(true);
    try {
      const [ticketsData, membersData] = await Promise.all([
        listServiceTickets({ limit: 100 }),
        listServiceDeskMembers(),
      ]);
      setTickets(ticketsData);
      setMembers(membersData.filter((m) => m.status === 'active'));
    } catch (err) {
      console.error('Failed to load tickets:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredTickets = tickets.filter((t) => {
    if (filters.status && t.status !== filters.status) return false;
    if (filters.priority && t.priority !== filters.priority) return false;
    if (filters.assignee && t.assigneeUserId !== filters.assignee) return false;
    if (filters.search) {
      const search = filters.search.toLowerCase();
      if (!t.title.toLowerCase().includes(search) && !t.customerId.toLowerCase().includes(search))
        return false;
    }
    return true;
  });

  async function handleAction(ticketId: string, action: 'resolve' | 'close') {
    // Destructive actions require confirmation
    if (action === 'close') {
      setConfirmAction({ ticketId, action });
      return;
    }
    try {
      setSubmitting(true);
      if (action === 'resolve') await resolveServiceTicket(ticketId);
      await loadData();
      if (openTicket?.id === ticketId) setOpenTicket(null);
    } catch (err: any) {
      alert(err.message || 'Failed to update ticket');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return;
    const { ticketId, action } = confirmAction;
    try {
      setSubmitting(true);
      if (action === 'close') await closeServiceTicket(ticketId);
      await loadData();
      if (openTicket?.id === ticketId) setOpenTicket(null);
    } catch (err: any) {
      alert(err.message || 'Failed to update ticket');
    } finally {
      setSubmitting(false);
      setConfirmAction(null);
    }
  }

  async function handleAssign(ticketId: string, assigneeUserId: string) {
    try {
      setSubmitting(true);
      await assignServiceTicket(ticketId, assigneeUserId);
      await loadData();
      if (openTicket?.id === ticketId) setOpenTicket(null);
    } catch (err: any) {
      alert(err.message || 'Failed to assign ticket');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddComment(ticketId: string) {
    if (!commentText.trim()) return;
    try {
      setSubmitting(true);
      await addServiceTicketComment({
        ticketId,
        body: commentText,
        isInternal: commentInternal,
      });
      setCommentText('');
      setCommentInternal(false);
      if (openTicket?.id === ticketId) {
        const ticket = await getTicketDetails(ticketId);
        setOpenTicket(ticket);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  }

  async function getTicketDetails(ticketId: string) {
    try {
      const response = await fetch(`/api/service-desk/tickets/${ticketId}`);
      return response.json();
    } catch {
      return null;
    }
  }

  async function openTicketDetails(ticket: any) {
    try {
      const response = await fetch(`/api/service-desk/tickets/${ticket.id}`);
      const data = await response.json();
      setOpenTicket(data);
    } catch (err) {
      console.error('Failed to load ticket details:', err);
    }
  }

  const statusOptions = ['open', 'in_progress', 'on_hold', 'resolved', 'closed', 'cancelled'];
  const priorityOptions = ['low', 'normal', 'high', 'critical', 'urgent'];

  const rowVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'in_progress': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'resolved': return 'bg-green-100 text-green-700 border-green-200';
      case 'closed': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'cancelled': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    }
  };

  // Non-color status indicators for accessibility (color alone is insufficient)
  const statusIcon = (status: string) => {
    switch (status) {
      case 'open': return 'circle';
      case 'in_progress': return 'loader';
      case 'on_hold': return 'pause';
      case 'resolved': return 'check';
      case 'closed': return 'x';
      case 'cancelled': return 'ban';
      default: return 'help-circle';
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'open': return 'Open';
      case 'in_progress': return 'In Progress';
      case 'on_hold': return 'On Hold';
      case 'resolved': return 'Resolved';
      case 'closed': return 'Closed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const priorityColor = (priority: string) => {
    if (['critical', 'urgent'].includes(priority)) return 'bg-rose-100 text-rose-700 border-rose-200';
    if (priority === 'high') return 'bg-amber-100 text-amber-700 border-amber-200';
    if (priority === 'normal') return 'bg-blue-100 text-blue-700 border-blue-200';
    return 'bg-indigo-100 text-indigo-700 border-indigo-200';
  };

  return (
    <div className="space-y-6">
      {/* Toolbar header — compact, Liquid Glass functional layer */}
      <header className="flex flex-col items-start justify-between gap-3 px-4 py-3 md:flex-row md:items-center rounded-xl border border-jt-border/50 bg-jt-surface/80 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-jt-teal/10 text-jt-teal text-[10px] font-semibold tracking-wider uppercase">
            Service Desk
          </span>
          <h1 className="text-lg font-semibold text-jt-text-strong tracking-tight">
            Service Tickets
          </h1>
        </div>
        <button
          onClick={() => (window.location.href = '/service-desk/tickets/new')}
          className="primary-button px-4 py-2.5 text-sm font-medium min-h-[44px] min-w-[44px] w-full md:w-auto"
        >
          <Plus size={14} /> New Ticket
        </button>
      </header>

      {/* Filter Toolbar */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 100 }}
        className="border border-jt-border bg-jt-surface rounded-[var(--jt-radius-lg)] shadow-sm overflow-hidden"
      >
        <CardHeader className="border-b border-jt-border/50 pb-4">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-jt-muted" />
            <CardTitle className="text-base mb-0">Filters</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            <div className="relative flex-1 min-w-[0]">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-jt-muted"
                size={16}
              />
              <input
                type="text"
                placeholder="Search tickets..."
                className="w-full pl-10 pr-4 py-3 border border-jt-border rounded-lg bg-jt-surface text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal transition-all"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <select
              className="border border-jt-border rounded-lg bg-jt-surface px-3 py-3 text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal transition-all"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>
            <select
              className="border border-jt-border rounded-lg bg-jt-surface px-3 py-3 text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal transition-all"
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            >
              <option value="">All Priorities</option>
              {priorityOptions.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              className="border border-jt-border rounded-lg bg-jt-surface px-3 py-3 text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal transition-all"
              value={filters.assignee}
              onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}
            >
              <option value="">All Assignees</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </motion.section>

      {/* Ticket List */}
      {loading ? (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border border-jt-border bg-jt-surface rounded-[var(--jt-radius-lg)] shadow-sm"
        >
          <div className="p-8 flex items-center justify-center gap-3">
            <div className="h-5 w-24 rounded-full bg-jt-border/50 animate-pulse" />
            <div className="h-5 w-48 rounded-full bg-jt-border/50 animate-pulse" />
            <p className="text-sm text-jt-muted">Loading tickets…</p>
          </div>
        </motion.section>
      ) : filteredTickets.length === 0 ? (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border border-jt-border bg-jt-surface rounded-[var(--jt-radius-lg)] shadow-sm"
        >
          <div className="p-10 flex flex-col items-center justify-center text-center">
            <FileTextIcon size={36} className="text-jt-muted/50 mb-4" />
            <CardTitle className="text-base mb-1">No tickets found</CardTitle>
            <CardDescription className="text-center max-w-xs">
              Adjust your filters or create a new ticket to get started.
            </CardDescription>
            <button
              onClick={() => (window.location.href = '/service-desk/tickets/new')}
              className="mt-4 primary-button px-5"
            >
              <Plus size={14} /> Create Ticket
            </button>
          </div>
        </motion.section>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="border border-jt-border bg-jt-surface rounded-[var(--jt-radius-lg)] shadow-sm overflow-hidden"
        >
          {/* Mobile: Card-based list */}
          <div className="md:hidden space-y-3 p-4">
            {filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex flex-col gap-3 p-4 rounded-xl border border-jt-border bg-jt-surface/50 hover:bg-jt-surface transition-colors group active:scale-[0.98] transition-transform"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => openTicketDetails(ticket)}
                    className="text-sm font-medium text-jt-primary underline underline-offset-4 hover:text-jt-teal-dark focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2"
                    aria-label={`View ticket: ${ticket.title}`}
                  >
                    {ticket.title}
                  </button>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border min-h-[20px] min-w-[20px] ${statusColor(ticket.status)}`}
                    aria-label={`Status: ${statusLabel(ticket.status)}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full bg-current ${ticket.status === 'resolved' || ticket.status === 'closed' ? 'opacity-100' : 'opacity-60'}`} />
                    {statusLabel(ticket.status)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-jt-muted">
                  <span>
                    <span className="font-medium text-jt-text">Customer:</span> {ticket.customerId}
                  </span>
                  <span>
                    <span className="font-medium text-jt-text">Priority:</span>{' '}
                    {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-jt-muted">
                  <span>
                    <span className="font-medium text-jt-text">Assignee:</span>{' '}
                    {ticket.assigneeUserId
                      ? members.find((m) => m.userId === ticket.assigneeUserId)?.name ||
                        ticket.assigneeUserId
                      : '—'}
                  </span>
                  <span>
                    <span className="font-medium text-jt-text">Created:</span>{' '}
                    {new Date(ticket.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-jt-border/50">
                  {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
                    <button
                      onClick={() => handleAction(ticket.id, 'resolve')}
                      className="text-xs font-medium text-green-600 hover:bg-green-50 active:bg-green-100 px-3 py-1.5 rounded-lg transition-all"
                      aria-label="Resolve ticket"
                    >
                      Resolve
                    </button>
                  )}
                  {ticket.status !== 'closed' && (
                    <button
                      onClick={() => handleAction(ticket.id, 'close')}
                      className="text-xs font-medium text-rose-600 hover:bg-rose-50 active:bg-rose-100 px-3 py-1.5 rounded-lg transition-all"
                      aria-label="Close ticket"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-jt-border/50 bg-jt-surface/50 sticky top-0 z-10">
                  <th
                    className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider cursor-pointer select-none hover:bg-jt-surface/30 transition-colors"
                    onClick={() => {}}
                  >
                    Ticket
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                    Assignee
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-semibold text-jt-muted uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-jt-border/50">
                {filteredTickets.map((ticket, i) => (
                  <motion.tr
                    key={ticket.id}
                    initial="hidden"
                    animate={mounted ? 'visible' : 'hidden'}
                    variants={rowVariants}
                    transition={{ delay: 100 + i * 25 }}
                    className={`hover:bg-jt-surface/50 transition-colors group border-b border-jt-border/50 last:border-0 ${i % 2 === 1 ? 'bg-jt-surface/30' : ''}`}
                  >
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => openTicketDetails(ticket)}
                        className="text-sm font-medium text-jt-primary underline underline-offset-4 hover:text-jt-teal-dark focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2"
                        aria-label={`View ticket: ${ticket.title}`}
                      >
                        {ticket.title}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-jt-text truncate max-w-[120px]">
                      {ticket.customerId}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border min-h-[20px] min-w-[20px] ${statusColor(ticket.status)}`}
                        aria-label={`Status: ${statusLabel(ticket.status)}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full bg-current ${ticket.status === 'resolved' || ticket.status === 'closed' ? 'opacity-100' : 'opacity-60'}`} />
                        {statusLabel(ticket.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border min-h-[20px] min-w-[20px] ${priorityColor(ticket.priority)}`}
                        aria-label={`Priority: ${ticket.priority}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full bg-current ${ticket.priority === 'critical' || ticket.priority === 'urgent' ? 'opacity-100' : 'opacity-60'}`} />
                        {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm truncate max-w-[100px] block text-jt-text">
                        {ticket.assigneeUserId
                          ? members.find((m) => m.userId === ticket.assigneeUserId)?.name ||
                            ticket.assigneeUserId
                          : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-jt-muted">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openTicketDetails(ticket)}
                          className="row-action text-jt-primary hover:bg-jt-surface/50 focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2"
                          aria-label="View ticket details"
                          title="View"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                        {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
                          <button
                            onClick={() => handleAction(ticket.id, 'resolve')}
                            className="row-action text-green-600 hover:bg-green-50 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 disabled:opacity-50"
                            disabled={submitting}
                            aria-label="Resolve ticket"
                            title="Resolve"
                          >
                            <ChevronDown size={16} />
                          </button>
                        )}
                        {ticket.status !== 'closed' && (
                          <button
                            onClick={() => handleAction(ticket.id, 'close')}
                            className="row-action text-rose-600 hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:opacity-50"
                            disabled={submitting}
                            aria-label="Close ticket"
                            title="Close"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.section>
      )}

      {/* Ticket Detail Modal */}
      {openTicket && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
        >
          <div
            className="bg-jt-surface rounded-[var(--jt-radius-lg)] shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-jt-border/50"
            role="dialog"
            aria-modal="true"
          >
            <div className="p-6 border-b border-jt-border/50 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => (window.location.href = '/service-desk')}
                  className="text-jt-muted hover:text-jt-primary transition-colors flex items-center gap-1 px-2 py-1 rounded hover:bg-jt-surface/50"
                  title="Back to Dashboard"
                >
                  <ArrowLeft size={14} /> Dashboard
                </button>
              </div>
              <h2 className="text-xl font-semibold text-jt-text-strong">
                {openTicket.ticket?.title || 'Ticket Details'}
              </h2>
              <button
                onClick={() => setOpenTicket(null)}
                className="text-jt-muted hover:text-jt-text transition-colors focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2"
                aria-label="Close ticket details"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Status
                  </p>
                  <p className="font-medium">
                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-semibold border ${statusColor(openTicket.ticket?.status)}`}
                    >
                      {openTicket.ticket?.status?.replace('_', ' ')}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Priority
                  </p>
                  <p className="font-medium">
                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-semibold border ${priorityColor(openTicket.ticket?.priority)}`}
                    >
                      {openTicket.ticket?.priority}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Assignee
                  </p>
                  <p className="font-medium text-jt-text">
                    {openTicket.ticket?.assigneeUserId
                      ? members.find((m) => m.userId === openTicket.ticket?.assigneeUserId)?.name ||
                        openTicket.ticket?.assigneeUserId
                      : 'Unassigned'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Customer
                  </p>
                  <p className="font-medium text-jt-text truncate">
                    {openTicket.ticket?.customerId}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Created
                  </p>
                  <p className="font-medium text-jt-text">
                    {new Date(openTicket.ticket?.createdAt).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Last Updated
                  </p>
                  <p className="font-medium text-jt-text">
                    {new Date(openTicket.ticket?.updatedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider mb-2">
                  Description
                </p>
                <p className="text-jt-text whitespace-pre-wrap">
                  {openTicket.ticket?.description || 'No description'}
                </p>
              </div>

              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-jt-muted uppercase tracking-wider">
                    Comments
                  </p>
                  {openTicket.ticket && (
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={commentInternal}
                          onChange={(e) => setCommentInternal(e.target.checked)}
                          className="rounded border-jt-border text-jt-teal"
                        />
                        Internal
                      </label>
                    </div>
                  )}
                </div>
                <div className="space-y-3 mb-4 max-h-60 overflow-y-auto pr-2">
                  {openTicket.comments?.map((comment: any) => (
                    <div
                      key={comment.id}
                      className={`p-3.5 rounded-lg border ${
                        comment.isInternal
                          ? 'bg-amber-50 border-amber-100'
                          : 'bg-jt-surface border-jt-border'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-medium text-jt-text">
                          {comment.authorUserId}
                        </span>
                        <span className="text-[10px] text-jt-muted">
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-jt-text whitespace-pre-wrap">{comment.body}</p>
                      {comment.isInternal && (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-100/50 px-1.5 py-0.5 rounded">
                          Internal
                        </span>
                      )}
                    </div>
                  ))}
                  {openTicket.events?.map((event: any) => (
                    <div
                      key={event.id}
                      className="p-3 rounded-lg border border-blue-100 bg-blue-50"
                    >
                      <span className="text-[10px] font-semibold text-blue-700">
                        {event.eventType.replace('_', ' ')}
                      </span>
                      {event.fromValue && <span className="mx-1 text-jt-muted">→</span>}
                      {event.toValue && (
                        <span className="text-[10px] text-blue-700">{event.toValue}</span>
                      )}
                      <span className="text-[10px] text-jt-muted ml-1">
                        {new Date(event.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 border border-jt-border rounded-lg px-3 py-2.5 bg-jt-surface text-sm focus:border-jt-teal focus:ring-1 focus:ring-jt-teal transition-all"
                    rows={3}
                  />
                  <button
                    onClick={() => openTicket.ticket && handleAddComment(openTicket.ticket.id)}
                    disabled={submitting || !commentText.trim()}
                    className="primary-button px-5"
                  >
                    {submitting ? 'Posting...' : 'Post Comment'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Confirmation dialog for destructive actions */}
      {confirmAction && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <div
            className="bg-jt-surface rounded-[var(--jt-radius-lg)] shadow-2xl max-w-md w-full border border-jt-border/50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
          >
            <div className="p-6">
              <h3 id="confirm-dialog-title" className="text-lg font-semibold text-jt-text-strong">
                Confirm {confirmAction.action === 'close' ? 'Close' : 'Resolve'} Ticket
              </h3>
              <p className="mt-2 text-sm text-jt-muted">
                {confirmAction.action === 'close'
                  ? 'Closing this ticket cannot be undone. Are you sure?'
                  : 'Resolving this ticket will mark it as complete. Are you sure?'}
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setConfirmAction(null)}
                  className="px-4 py-2.5 text-sm font-medium text-jt-muted hover:bg-jt-surface/50 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmAction}
                  disabled={submitting}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-jt-teal hover:bg-jt-teal-dark rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-jt-teal focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {submitting ? 'Processing…' : confirmAction.action === 'close' ? 'Close Ticket' : 'Resolve Ticket'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
