'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  Phone,
  TicketPlus,
} from 'lucide-react';
import { listClientServiceTickets } from '@/app/actions/service-desk';
import { PortalShell } from '@/components/erp/PortalShell';
import { PageHeader } from '@/components/erp/ErpShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '@/components/erp/StateViews';

export default function ClientPortalDashboardPage() {
  const [stats, setStats] = useState({
    openTickets: 0,
    inProgressTickets: 0,
    resolvedTickets: 0,
    totalTickets: 0,
  });
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const tickets = await listClientServiceTickets({ limit: 50 });
      const open = tickets.filter((t) => t.status === 'open').length;
      const inProgress = tickets.filter((t) => t.status === 'in_progress').length;
      const resolved = tickets.filter(
        (t) => t.status === 'resolved' || t.status === 'closed',
      ).length;

      setStats({
        openTickets: open,
        inProgressTickets: inProgress,
        resolvedTickets: resolved,
        totalTickets: tickets.length,
      });
      setRecentTickets(tickets.slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portal requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <PortalShell activeTab="overview">
      <PageHeader
        eyebrow="Client Support Portal"
        title="Your Support Workspace"
        description="Submit service requests, review live resolution progress, and communicate directly with your JITHUB-TEQ support desk."
        actions={
          <Link href="/portal/tickets?new=1" className="primary-button">
            <TicketPlus className="h-4 w-4" />
            New Service Request
          </Link>
        }
      />

      {loading ? (
        <LoadingState rows={4} title="Loading your service requests..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Open Requests"
              value={stats.openTickets}
              note="Queued for support"
              icon={<FileText className="h-4 w-4" />}
              tone="teal"
            />
            <MetricCard
              label="In Progress"
              value={stats.inProgressTickets}
              note="Actively investigated"
              icon={<Clock className="h-4 w-4" />}
              tone="warning"
            />
            <MetricCard
              label="Resolved"
              value={stats.resolvedTickets}
              note="Completed requests"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="success"
            />
            <MetricCard
              label="Total Requests"
              value={stats.totalTickets}
              note="All portal submissions"
              icon={<Building2 className="h-4 w-4" />}
              tone="primary"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)] lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Recent Service Requests</h2>
                <Link
                  href="/portal/tickets"
                  className="text-xs font-medium text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                >
                  View All Requests
                </Link>
              </div>
              {recentTickets.length === 0 ? (
                <EmptyState
                  title="No service requests yet"
                  description="Submit your first request and our support team will respond according to your SLA."
                  action={
                    <Link href="/portal/tickets?new=1" className="primary-button">
                      Create First Request
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-border/60 rounded-lg border border-border">
                  {recentTickets.map((ticket) => (
                    <Link
                      key={ticket.id}
                      href={`/portal/tickets?ticket=${ticket.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs transition-colors hover:bg-muted/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{ticket.title}</div>
                        <div className="mt-0.5 tabular-nums text-[11px] text-muted-foreground">
                          Priority: {ticket.priority} · Updated{' '}
                          {new Date(ticket.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <StatusBadge status={ticket.status} />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)] lg:col-span-5">
              <h2 className="mb-2 text-sm font-semibold text-foreground">Support Channels</h2>
              <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
                Reach out to our team directly for urgent billing inquiries or technical assistance.
              </p>
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
                  <Mail className="h-4 w-4 text-[var(--jt-teal)]" />
                  <div>
                    <div className="font-medium text-foreground">Support Email</div>
                    <div className="text-muted-foreground">support@jithub-teq.com</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
                  <Phone className="h-4 w-4 text-[var(--jt-teal)]" />
                  <div>
                    <div className="font-medium text-foreground">Telephone</div>
                    <div className="text-muted-foreground">+256 414 123 456</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
                  <Clock className="h-4 w-4 text-[var(--jt-teal)]" />
                  <div>
                    <div className="font-medium text-foreground">Business Hours</div>
                    <div className="text-muted-foreground">Mon–Fri, 08:00 – 18:00 EAT</div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </PortalShell>
  );
}
