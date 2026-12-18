'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Settings,
  Ticket,
  TicketPlus,
  Users,
} from 'lucide-react';
import { getShellContext } from '@/app/actions/finance';
import {
  listBusinessInvitations,
  listServiceLevelPolicies,
  listServiceTickets,
} from '@/app/actions/service-desk';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { EmptyState } from '@/components/erp/StateViews';

export default function ServiceDeskDashboardPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [stats, setStats] = useState({
    openTickets: 0,
    inProgressTickets: 0,
    resolvedToday: 0,
    pendingInvitations: 0,
    activeClients: 0,
    urgentEscalations: 0,
  });
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, tickets, policiesData, invitations] = await Promise.all([
        getShellContext(),
        listServiceTickets({ limit: 50 }),
        listServiceLevelPolicies(),
        listBusinessInvitations(),
      ]);
      setShell(ctx);

      const open = tickets.filter((t) => t.status === 'open').length;
      const inProgress = tickets.filter((t) => t.status === 'in_progress').length;
      const todayStr = new Date().toDateString();
      const resolved = tickets.filter(
        (t) =>
          t.status === 'resolved' &&
          t.resolvedAt &&
          new Date(t.resolvedAt).toDateString() === todayStr,
      ).length;
      const pendingInvites = invitations.filter((i) => i.status === 'pending').length;
      const activeClients = new Set(tickets.map((t) => t.customerId)).size;
      const urgentEscalations = tickets.filter(
        (t) =>
          !['resolved', 'closed', 'cancelled'].includes(t.status) &&
          ['critical', 'urgent'].includes(t.priority),
      ).length;

      setStats({
        openTickets: open,
        inProgressTickets: inProgress,
        resolvedToday: resolved,
        pendingInvitations: pendingInvites,
        activeClients,
        urgentEscalations,
      });
      setRecentTickets(tickets.slice(0, 6));
      setPolicies(policiesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Service Desk overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const quickActions = [
    { label: 'New Service Ticket', href: '/service-desk/tickets/new', icon: TicketPlus },
    { label: 'Open Tickets Queue', href: '/service-desk/tickets', icon: Ticket },
    { label: 'Portal Clients', href: '/service-desk/clients', icon: Users },
    { label: 'SLA & Escalations', href: '/service-desk/settings', icon: Settings },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="service-desk"
      breadcrumbs={[{ label: 'Service Desk' }, { label: 'Overview' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Customer Support & SLAs"
        title="Service Desk Overview"
        description="Monitor incoming service requests, resolution SLA adherence, and client portal access."
        actions={
          <>
            <Link href="/portal" className="button-secondary">
              Client Portal View
            </Link>
            <Link href="/service-desk/tickets/new" className="primary-button">
              <TicketPlus className="h-4 w-4" />
              New Ticket
            </Link>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Open Tickets"
          value={stats.openTickets}
          note="Awaiting triage or response"
          icon={<FileText className="h-4 w-4" />}
          tone="teal"
        />
        <MetricCard
          label="In Progress"
          value={stats.inProgressTickets}
          note="Actively worked by team"
          icon={<Clock className="h-4 w-4" />}
          tone="warning"
        />
        <MetricCard
          label="Resolved Today"
          value={stats.resolvedToday}
          note="Closed with confirmation"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
        />
        <MetricCard
          label="Active Clients"
          value={stats.activeClients}
          note="Customers with support threads"
          icon={<Building2 className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Pending Portal Invites"
          value={stats.pendingInvitations}
          note="Awaiting client activation"
          icon={<Users className="h-4 w-4" />}
          tone="neutral"
        />
        <MetricCard
          label="Critical & Urgent"
          value={stats.urgentEscalations}
          note="Active high-severity tickets"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={stats.urgentEscalations > 0 ? 'danger' : 'success'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Quick Workflows</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-xs font-medium text-foreground transition-colors hover:border-[var(--jt-teal)]/50 hover:bg-muted"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{action.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Configured SLA Policies</h2>
              <Link
                href="/service-desk/settings"
                className="text-xs font-medium text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
              >
                Manage Policies
              </Link>
            </div>
            {policies.length === 0 ? (
              <EmptyState
                title="No SLA policies configured"
                description="Define first-response and resolution time targets for incoming service tickets."
                action={
                  <Link href="/service-desk/settings" className="primary-button">
                    Configure SLA Policy
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border">
                {policies.slice(0, 4).map((policy) => (
                  <div
                    key={policy.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-foreground">{policy.name}</div>
                      <div className="mt-0.5 tabular-nums text-[11px] text-muted-foreground">
                        Response: {policy.responseMinutes}m · Resolution: {policy.resolutionMinutes}m
                      </div>
                    </div>
                    <StatusBadge
                      status={policy.isDefault ? 'active' : 'open'}
                      label={policy.isDefault ? 'Default' : 'Active'}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="lg:col-span-5">
          <section className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Recent Tickets</h2>
              <Link
                href="/service-desk/tickets"
                className="text-xs font-medium text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
              >
                View Queue
              </Link>
            </div>
            {recentTickets.length === 0 ? (
              <EmptyState
                title="No tickets logged yet"
                description="Create a service ticket to track client issues and SLA targets."
                action={
                  <Link href="/service-desk/tickets/new" className="primary-button">
                    Create First Ticket
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border">
                {recentTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/service-desk/tickets?ticket=${ticket.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">{ticket.title}</div>
                      <div className="mt-0.5 tabular-nums text-[11px] text-muted-foreground">
                        {ticket.priority.toUpperCase()} ·{' '}
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <StatusBadge status={ticket.status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </StandaloneShell>
  );
}
