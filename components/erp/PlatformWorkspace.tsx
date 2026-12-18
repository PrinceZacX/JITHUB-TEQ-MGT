'use client';

import Link from 'next/link';
import {
  Building2,
  CreditCard,
  FileText,
  Shield,
  Users,
} from 'lucide-react';
import {
  ErpShell,
  PageHeader,
  WorkspaceLayout,
  type ErpShellContext,
} from '@/components/erp/ErpShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';

export interface PlatformBusiness {
  id: string;
  name: string;
  city: string | null;
  country: string;
  currency: string;
  status: string;
  createdAt: Date | string;
}

export interface PlatformAuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: Date | string;
}

export interface PlatformSummary {
  totalBusinesses: number;
  totalUsers: number;
  totalInvoiced: number;
  totalReceived: number;
  totalOutstanding: number;
}

export function PlatformWorkspace({
  shellContext,
  data,
}: {
  shellContext: ErpShellContext;
  data: {
    businesses: PlatformBusiness[];
    auditTrail: PlatformAuditEntry[];
    summary: PlatformSummary;
  };
}) {
  const money = (value: number) =>
    `UGX ${new Intl.NumberFormat('en-UG', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value || 0)}`;

  const businessColumns: DataColumn<PlatformBusiness>[] = [
    {
      id: 'name',
      header: 'Organisation',
      sortable: true,
      sortValue: (b) => b.name,
      csvValue: (b) => b.name,
      cell: (b) => (
        <div>
          <div className="font-medium text-foreground">{b.name}</div>
          <div className="text-[11px] text-muted-foreground">
            {b.city ? `${b.city}, ` : ''}
            {b.country}
          </div>
        </div>
      ),
    },
    {
      id: 'currency',
      header: 'Currency',
      sortable: true,
      sortValue: (b) => b.currency,
      csvValue: (b) => b.currency,
      cell: (b) => <span className="font-mono text-xs text-foreground">{b.currency}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (b) => b.status,
      csvValue: (b) => b.status,
      cell: (b) => <StatusBadge status={b.status} />,
    },
    {
      id: 'createdAt',
      header: 'Registered',
      sortable: true,
      sortValue: (b) => String(b.createdAt),
      csvValue: (b) => new Date(b.createdAt).toISOString().slice(0, 10),
      cell: (b) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {new Date(b.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (b) => (
        <Link href={`/business/members/${b.id}`} className="row-action inline-flex">
          Manage Members
        </Link>
      ),
    },
  ];

  const auditColumns: DataColumn<PlatformAuditEntry>[] = [
    {
      id: 'createdAt',
      header: 'Timestamp',
      sortable: true,
      sortValue: (e) => String(e.createdAt),
      csvValue: (e) => new Date(e.createdAt).toISOString(),
      cell: (e) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {new Date(e.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      sortable: true,
      sortValue: (e) => e.action,
      csvValue: (e) => e.action,
      cell: (e) => <span className="font-mono text-xs font-medium text-foreground">{e.action}</span>,
    },
    {
      id: 'entityType',
      header: 'Entity Type',
      sortable: true,
      sortValue: (e) => e.entityType,
      csvValue: (e) => e.entityType,
      cell: (e) => <span className="text-xs text-muted-foreground">{e.entityType}</span>,
    },
    {
      id: 'entityId',
      header: 'Entity Reference',
      csvValue: (e) => e.entityId,
      cell: (e) => <span className="font-mono text-xs text-muted-foreground">{e.entityId}</span>,
    },
  ];

  return (
    <ErpShell
      context={shellContext}
      activeKey="platform"
      breadcrumbs={[{ label: 'Administration' }, { label: 'Platform Control' }]}
    >
      <WorkspaceLayout>
        <PageHeader
          eyebrow="Platform Governance"
          title="JITHUB-TEQ Platform Control"
          description="Cross-tenant overview of registered organisations, active users, receivables exposure, and platform audit logs."
          actions={
            <Link href="/" className="button-secondary">
              Open Active ERP Workspace
            </Link>
          }
        />

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Registered Organisations"
            value={data.summary.totalBusinesses}
            note="Multi-tenant entities"
            icon={<Building2 className="h-4 w-4" />}
            tone="primary"
          />
          <MetricCard
            label="Platform Users"
            value={data.summary.totalUsers}
            note="Authenticated accounts"
            icon={<Users className="h-4 w-4" />}
            tone="teal"
          />
          <MetricCard
            label="Total Invoiced"
            value={money(data.summary.totalInvoiced)}
            note="Cumulative billed volume"
            icon={<FileText className="h-4 w-4" />}
            tone="success"
          />
          <MetricCard
            label="Total Outstanding"
            value={money(data.summary.totalOutstanding)}
            note={`${money(data.summary.totalReceived)} collected`}
            icon={<CreditCard className="h-4 w-4" />}
            tone={data.summary.totalOutstanding > 0 ? 'warning' : 'neutral'}
          />
        </div>

        <div className="space-y-8">
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--jt-teal-dark)] dark:text-[var(--jt-teal)]" />
              <h2 className="text-base font-semibold text-foreground">Registered Organisations</h2>
            </div>
            <DataTable
              data={data.businesses}
              columns={businessColumns}
              rowKey={(b) => b.id}
              searchPlaceholder="Search organisations by name, city, country..."
              exportFilename="platform-organisations"
              emptyTitle="No organisations registered"
              emptyDescription="Create a business workspace to begin multi-tenant operations."
            />
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-foreground">Platform Audit Trail</h2>
            <DataTable
              data={data.auditTrail}
              columns={auditColumns}
              rowKey={(e) => e.id}
              searchPlaceholder="Search audit events by action or entity..."
              exportFilename="platform-audit-trail"
              emptyTitle="No platform audit events yet"
              emptyDescription="Security, tenant, and financial governance events will appear here."
            />
          </section>
        </div>
      </WorkspaceLayout>
    </ErpShell>
  );
}
