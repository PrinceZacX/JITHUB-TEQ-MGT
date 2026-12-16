'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { roleHasPermission, type BusinessRole } from '@/lib/permissions';
import type { DashboardSection } from './ErpShell';
import { MetricCard } from './MetricCard';
import { PageHeader } from './ErpShell';

export interface AiTenantSnapshot {
  role: BusinessRole | 'platform_owner';
  businessName: string;
  currency: string;
  summary: {
    invoiced: number;
    received: number;
    outstanding: number;
    overdue: number;
  };
  invoices: Array<{
    id: string;
    number: string;
    customer: string;
    status: string;
    total: string;
    amountPaid: string;
    issueDate: string;
    dueDate: string | null;
  }>;
  receipts: Array<{
    id: string;
    number: string;
    customer: string;
    status: string;
    amount: string;
    method: string;
    paidAt: string;
  }>;
  customers: Array<{
    id: string;
    name: string;
    email: string | null;
  }>;
  expenses: Array<{
    id: string;
    category: string;
    payee: string;
    amount: string;
    paidAt: string;
  }>;
  refunds: Array<{
    id: string;
    amount: string;
    reason: string | null;
    status: string;
  }>;
  catalogue: Array<{
    id: string;
    name: string;
    unitPrice: string;
    status: string;
  }>;
}

interface InsightMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  bullets?: string[];
  actionLabel?: string;
  actionSection?: DashboardSection;
  href?: string;
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'UGX',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function AiIntelligencePanel({
  snapshot,
  onNavigateSection,
}: {
  snapshot: AiTenantSnapshot;
  onNavigateSection: (section: DashboardSection) => void;
}) {
  const effectiveRole: BusinessRole = snapshot.role === 'platform_owner' ? 'owner' : snapshot.role;
  const canRemind = roleHasPermission(effectiveRole, 'invoice.remind');
  const canApproveRefund = roleHasPermission(effectiveRole, 'refund.approve');

  const analytics = useMemo(() => {
    const totalExpenses = snapshot.expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const collectionRate =
      snapshot.summary.invoiced > 0
        ? Math.round((snapshot.summary.received / snapshot.summary.invoiced) * 100)
        : 0;
    const netCashFlow = snapshot.summary.received - totalExpenses;
    const overdueInvoices = snapshot.invoices.filter((i) => i.status === 'overdue');
    const overdueAmount = overdueInvoices.reduce(
      (s, i) => s + Math.max(0, Number(i.total) - Number(i.amountPaid)),
      0,
    );
    const draftInvoices = snapshot.invoices.filter((i) => i.status === 'draft');
    const pendingRefunds = snapshot.refunds.filter((r) => r.status === 'pending');

    const byCustomer = new Map<string, number>();
    snapshot.invoices.forEach((inv) => {
      if (inv.status === 'cancelled') return;
      byCustomer.set(inv.customer, (byCustomer.get(inv.customer) ?? 0) + Number(inv.total || 0));
    });
    const topCustomers = Array.from(byCustomer.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const byExpenseCat = new Map<string, number>();
    snapshot.expenses.forEach((exp) => {
      byExpenseCat.set(exp.category, (byExpenseCat.get(exp.category) ?? 0) + Number(exp.amount || 0));
    });
    const topExpenseCategories = Array.from(byExpenseCat.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      totalExpenses,
      collectionRate,
      netCashFlow,
      overdueInvoices,
      overdueAmount,
      draftInvoices,
      pendingRefunds,
      topCustomers,
      topExpenseCategories,
    };
  }, [snapshot]);

  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<InsightMessage[]>(() => [
    {
      id: 'initial-brief',
      role: 'assistant',
      content: `Live ERP intelligence summary for ${snapshot.businessName} (${snapshot.currency}). All insights below are computed exclusively from your organisation's verified database records.`,
      bullets: [
        `Collection efficiency stands at ${analytics.collectionRate}% (${formatMoney(snapshot.summary.received, snapshot.currency)} collected out of ${formatMoney(snapshot.summary.invoiced, snapshot.currency)} invoiced).`,
        analytics.overdueInvoices.length > 0
          ? `${analytics.overdueInvoices.length} overdue invoice(s) represent ${formatMoney(analytics.overdueAmount, snapshot.currency)} in uncollected receivables.`
          : 'Zero overdue invoices are currently flagged on your receivables ledger.',
        `Recorded outgoing expenses total ${formatMoney(analytics.totalExpenses, snapshot.currency)}, yielding a net cash position of ${formatMoney(analytics.netCashFlow, snapshot.currency)}.`,
      ],
      actionLabel: 'Inspect Financial Reports',
      actionSection: 'Reports',
    },
  ]);

  const answerPrompt = (rawText: string) => {
    const q = rawText.trim();
    if (!q) return;
    const lower = q.toLowerCase();

    let response: InsightMessage;

    if (lower.includes('overdue') || lower.includes('receivable') || lower.includes('collect')) {
      const lines =
        analytics.overdueInvoices.length > 0
          ? analytics.overdueInvoices.slice(0, 5).map((inv) => {
              const bal = Math.max(0, Number(inv.total) - Number(inv.amountPaid));
              return `${inv.number} · ${inv.customer} — Balance ${formatMoney(bal, snapshot.currency)} (Due ${inv.dueDate ?? 'N/A'})`;
            })
          : [
              `There are currently no overdue invoices. Open receivables across issued/partial invoices total ${formatMoney(snapshot.summary.outstanding, snapshot.currency)}.`,
            ];
      response = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content:
          analytics.overdueInvoices.length > 0
            ? `Found ${analytics.overdueInvoices.length} overdue invoice(s) totaling ${formatMoney(analytics.overdueAmount, snapshot.currency)}:`
            : 'Receivables health check completed:',
        bullets: lines,
        actionLabel: canRemind ? 'Review Invoices & Send Reminders' : 'Open Invoices',
        actionSection: 'Invoices',
      };
    } else if (lower.includes('expense') || lower.includes('spend') || lower.includes('cash')) {
      const catLines =
        analytics.topExpenseCategories.length > 0
          ? analytics.topExpenseCategories.map(
              ([cat, val]) => `${cat}: ${formatMoney(val, snapshot.currency)}`,
            )
          : ['No expenses have been recorded for this organisation yet.'];
      response = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: `Cash flow & expenditure analysis for ${snapshot.businessName}:`,
        bullets: [
          `Collected revenue: ${formatMoney(snapshot.summary.received, snapshot.currency)}`,
          `Recorded expenses: ${formatMoney(analytics.totalExpenses, snapshot.currency)}`,
          `Net cash position: ${formatMoney(analytics.netCashFlow, snapshot.currency)}`,
          ...catLines,
        ],
        actionLabel: 'Open Expenses Ledger',
        actionSection: 'Expenses',
      };
    } else if (lower.includes('customer') || lower.includes('concentration') || lower.includes('top')) {
      const custLines =
        analytics.topCustomers.length > 0
          ? analytics.topCustomers.map(([name, val]) => {
              const pct =
                snapshot.summary.invoiced > 0
                  ? Math.round((val / snapshot.summary.invoiced) * 100)
                  : 0;
              return `${name}: ${formatMoney(val, snapshot.currency)} (${pct}% of billed revenue)`;
            })
          : ['No customer billing activity recorded yet.'];
      response = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: `Customer concentration across ${snapshot.customers.length} active customer account(s):`,
        bullets: custLines,
        actionLabel: 'Open Customer Directory',
        actionSection: 'Customers',
      };
    } else if (lower.includes('approval') || lower.includes('pending') || lower.includes('risk')) {
      response = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: 'Operational governance & pending action queue:',
        bullets: [
          `${analytics.draftInvoices.length} draft invoice(s) awaiting review and issuance.`,
          `${analytics.pendingRefunds.length} pending refund request(s) awaiting ${canApproveRefund ? 'your approval' : 'finance authorization'}.`,
          `${analytics.overdueInvoices.length} overdue invoice(s) requiring collection follow-up.`,
        ],
        actionLabel: analytics.pendingRefunds.length > 0 ? 'Review Refund Approvals' : 'Review Invoices',
        actionSection: analytics.pendingRefunds.length > 0 ? 'Refunds' : 'Invoices',
      };
    } else if (lower.includes('draft') || lower.includes('reminder') || lower.includes('email')) {
      const target = analytics.overdueInvoices[0] ?? snapshot.invoices.find((i) => i.status === 'issued');
      response = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: target
          ? `Suggested payment reminder draft for ${target.customer} (Invoice ${target.number}) — review and send via the Invoices module:`
          : 'No open or overdue invoices currently require a payment reminder.',
        bullets: target
          ? [
              `Subject: Payment Reminder — Invoice ${target.number} (${snapshot.businessName})`,
              `Outstanding balance: ${formatMoney(Math.max(0, Number(target.total) - Number(target.amountPaid)), snapshot.currency)}`,
              `Due date: ${target.dueDate ?? 'Upon receipt'}`,
            ]
          : undefined,
        actionLabel: 'Open Invoices',
        actionSection: 'Invoices',
      };
    } else {
      response = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: `Tenant snapshot for ${snapshot.businessName}: ${snapshot.invoices.length} invoices, ${snapshot.receipts.length} receipts, ${snapshot.customers.length} customers, and ${snapshot.catalogue.length} catalogue items are active in this entity.`,
        bullets: [
          `Invoiced: ${formatMoney(snapshot.summary.invoiced, snapshot.currency)} · Collected: ${formatMoney(snapshot.summary.received, snapshot.currency)}`,
          `Outstanding: ${formatMoney(snapshot.summary.outstanding, snapshot.currency)}`,
          'Ask specifically about overdue receivables, top customers, cash & expenses, pending approvals, or payment reminder drafts.',
        ],
        actionLabel: 'Open Reports & Analytics',
        actionSection: 'Reports',
      };
    }

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: 'user', content: q },
      response,
    ]);
    setPrompt('');
  };

  const quickPrompts = [
    'Which customers have overdue balances?',
    'Summarize cash collections vs expenses',
    'What pending approvals or risks need action?',
    'Analyze revenue concentration by top customers',
    'Draft a payment reminder for overdue invoices',
  ];

  return (
    <div>
      <PageHeader
        eyebrow="AI Intelligence · Tenant-Scoped Read-Only Advisory"
        title="AI Business Intelligence"
        description={`Grounded analytical workspace for ${snapshot.businessName}. Insights reflect your live role permissions and verified ERP records without executing automatic postings.`}
      />

      {/* Advisory Guardrail Notice */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--jt-info-border)] bg-[var(--jt-info-bg)] px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--jt-info-fg)]" />
          <span className="font-medium text-foreground">
            Advisory Workspace · Strictly scoped to {snapshot.businessName} · Financial actions require explicit human confirmation
          </span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {snapshot.invoices.length} invoices · {snapshot.receipts.length} receipts analyzed
        </span>
      </div>

      {/* Computed Intelligence KPIs */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Collection Efficiency"
          value={`${analytics.collectionRate}%`}
          note={`${formatMoney(snapshot.summary.received, snapshot.currency)} collected`}
          tone="teal"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <MetricCard
          label="Overdue Exposure"
          value={formatMoney(analytics.overdueAmount, snapshot.currency)}
          note={`${analytics.overdueInvoices.length} overdue invoice(s)`}
          tone={analytics.overdueInvoices.length > 0 ? 'danger' : 'success'}
          icon={<AlertTriangle className="h-4 w-4" />}
          onClick={() => onNavigateSection('Invoices')}
          actionLabel="View"
        />
        <MetricCard
          label="Net Cash Position"
          value={formatMoney(analytics.netCashFlow, snapshot.currency)}
          note={`After ${formatMoney(analytics.totalExpenses, snapshot.currency)} expenses`}
          tone={analytics.netCashFlow >= 0 ? 'primary' : 'warning'}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <MetricCard
          label="Pending Approvals"
          value={analytics.draftInvoices.length + analytics.pendingRefunds.length}
          note={`${analytics.draftInvoices.length} drafts · ${analytics.pendingRefunds.length} refunds`}
          tone="warning"
          icon={<FileText className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Interactive Assistant Console */}
        <div className="lg:col-span-2 flex flex-col rounded-[var(--jt-radius)] border border-border bg-card shadow-[var(--jt-shadow)]">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--jt-teal)]" />
              <h2 className="text-sm font-semibold text-foreground">
                Intelligence Assistant
              </h2>
            </div>
            <span className="text-[11px] text-muted-foreground">Live Tenant Ledger</span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[460px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg border p-4 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-8 border-border bg-muted/50 text-foreground'
                    : 'mr-4 border-border bg-card text-foreground'
                }`}
              >
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {msg.role === 'user' ? 'Your Query' : 'JITHUB-TEQ Intelligence'}
                </div>
                <p className="font-medium text-foreground">{msg.content}</p>
                {msg.bullets && msg.bullets.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2.5 text-muted-foreground">
                    {msg.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--jt-teal)]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {msg.actionLabel && msg.actionSection && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection(msg.actionSection!)}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                  >
                    {msg.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              answerPrompt(prompt);
            }}
            className="border-t border-border p-4"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about receivables, cash flow, customer concentration, or approvals..."
                className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[var(--jt-teal)] focus:outline-none"
              />
              <button type="submit" className="primary-button" disabled={!prompt.trim()}>
                <Send className="h-3.5 w-3.5" />
                Analyze
              </button>
            </div>
          </form>
        </div>

        {/* Suggested Prompts & Customer Concentration */}
        <div className="space-y-4">
          <div className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
            <h3 className="text-sm font-semibold text-foreground">Suggested Analysis Prompts</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Run structured checks grounded in current tenant data.
            </p>
            <div className="mt-3 space-y-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => answerPrompt(qp)}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-[var(--jt-teal)]/50 hover:bg-muted"
                >
                  <span>{qp}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
            <h3 className="text-sm font-semibold text-foreground">Top Billed Accounts</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Computed from non-cancelled invoices in {snapshot.currency}.
            </p>
            {analytics.topCustomers.length === 0 ? (
              <p className="mt-4 text-xs text-muted-foreground">No customer billing data yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border/60">
                {analytics.topCustomers.map(([name, val]) => (
                  <li key={name} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="truncate font-medium text-foreground">{name}</span>
                    <span className="tabular-nums font-semibold text-foreground">
                      {formatMoney(val, snapshot.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
