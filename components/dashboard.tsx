'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  ClipboardList,
  CreditCard,
  Download,
  FilePlus2,
  FileText,
  History,
  Mail,
  Package,
  Plus,
  ReceiptText,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import {
  approveRefund,
  cancelInvoice,
  completeRefund,
  createCustomer,
  createInvoice,
  getFinancialReport,
  inviteMember,
  issueDraftInvoice,
  listBusinessMembers,
  recordExpense,
  recordPayment,
  recordRefund,
  removeMembership,
  saveCatalogueItem,
  sendInvoiceReminder,
  setCatalogueItemStatus,
  suspendMembership,
  updateBusiness,
  updateCustomer,
  updateMembershipRole,
  voidReceipt,
} from '@/app/actions/finance';
import {
  filterReceipts,
  formatReceiptDate,
  sortReceipts,
  type ReceiptSort,
} from '@/lib/receipt-ui';
import {
  roleHasPermission,
  type BusinessPermission,
  type BusinessRole,
} from '@/lib/permissions';
import { AiIntelligencePanel } from './erp/AiIntelligencePanel';
import type { CommandItem } from './erp/CommandPalette';
import { ConfirmDialog } from './erp/ConfirmDialog';
import {
  ErpShell,
  PageHeader,
  WorkspaceLayout,
  type DashboardSection,
  type ErpShellContext,
} from './erp/ErpShell';
import { MetricCard } from './erp/MetricCard';
import {
  CreditNotesPanel,
  InventoryValuationPanel,
  MyWorkspacePanel,
  PurchaseReturnsPanel,
  QuotationsPanel,
  SalesOrdersPanel,
} from './erp/OperationsPanels';
import { EmptyState } from './erp/StateViews';
import { StatusBadge } from './erp/StatusBadge';
import { ApprovalTimeline } from './erp/WorkflowWidgets';

export type Section = DashboardSection;

type Data = Awaited<ReturnType<typeof import('@/app/actions/finance').getDashboardData>>;
type CatalogueItem = Data['catalogue'][number];

const VALID_SECTIONS: DashboardSection[] = [
  'Dashboard',
  'My Workspace',
  'Invoices',
  'Credit Notes',
  'Payments',
  'Receipts',
  'Refunds',
  'Expenses',
  'Quotations',
  'Sales Orders',
  'Customers',
  'Products & services',
  'Purchase Returns',
  'Inventory & Warehouses',
  'Reports',
  'AI Intelligence',
  'Notifications',
  'Users',
  'Audit',
  'Settings',
];

const moneyWithCurrency = (value: string | number, currency = 'UGX') =>
  `${currency} ${new Intl.NumberFormat('en-UG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}`;

const localISODate = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const todayISO = () => localISODate(new Date());
const maxDueDateISO = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 2);
  return localISODate(date);
};

const formatDate = (dateValue: string | Date) => {
  const d = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue || '—');
  return d.toISOString().slice(0, 10);
};

const formatDateShort = (dateValue: string | Date) => {
  const d = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue || '—');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' });
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
};

function isValidFormDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1900 || year > 2200) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function readableError(cause: unknown) {
  const message = cause instanceof Error ? cause.message : '';
  if (!message || /Minified React error|Server Components render/i.test(message)) {
    return 'We could not complete that action. Please verify your details and try again.';
  }
  return message;
}

export function Dashboard({
  user,
  data,
  shellContext,
  initialSection,
}: {
  user: { name: string; email: string };
  data: Data;
  shellContext?: ErpShellContext;
  initialSection?: DashboardSection;
}) {
  const router = useRouter();
  const currency = data.business?.currency || 'UGX';
  const money = (value: string | number) => moneyWithCurrency(value, currency);

  const effectiveRole: BusinessRole =
    data.role === 'platform_owner' ? 'owner' : (data.role as BusinessRole) || 'viewer';
  const can = (perm: BusinessPermission) => roleHasPermission(effectiveRole, perm);

  const resolvedInitialSection: DashboardSection =
    initialSection && VALID_SECTIONS.includes(initialSection) ? initialSection : 'Dashboard';

  const [section, setSection] = useState<DashboardSection>(resolvedInitialSection);
  const [modal, setModal] = useState<
    'customer' | 'invoice' | 'payment' | 'expense' | 'catalogue' | null
  >(null);
  const [selectedCatalogue, setSelectedCatalogue] = useState<CatalogueItem | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Data['customers'][number] | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<Data['receipts'][number] | null>(null);
  const [receiptSort, setReceiptSort] = useState<ReceiptSort>('newest');
  const [busy, setBusy] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [businessEdit, setBusinessEdit] = useState<{
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    currency: string;
    receiptPrefix: string;
    invoicePrefix: string;
  } | null>(null);

  const [businessMembers, setBusinessMembers] = useState<any[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [inviteFormOpen, setInviteFormOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState<{ email: string; role: BusinessRole }>({
    email: '',
    role: 'cashier',
  });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleInvoices = useMemo(
    () =>
      data.invoices.filter(
        (item) =>
          `${item.number} ${item.customer} ${item.status}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (invoiceStatusFilter === 'all' || item.status === invoiceStatusFilter),
      ),
    [data.invoices, query, invoiceStatusFilter],
  );

  const visibleCustomers = useMemo(
    () =>
      data.customers.filter((item) =>
        `${item.name} ${item.email || ''} ${item.phone || ''}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [data.customers, query],
  );

  const visibleReceipts = useMemo(() => {
    const filtered = filterReceipts(data.receipts, query);
    return sortReceipts(filtered, receiptSort);
  }, [data.receipts, query, receiptSort]);

  useEffect(() => {
    if (section !== 'Users' || !data.business?.id || !can('membership.manage')) return;
    let active = true;
    setMembersLoading(true);
    listBusinessMembers({ businessId: data.business.id })
      .then((rows) => {
        if (active) setBusinessMembers(rows);
      })
      .catch(() => {
        if (active) setBusinessMembers([]);
      })
      .finally(() => {
        if (active) setMembersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section, data.business?.id]);

  function openPayment(invoiceId = '') {
    setSelectedInvoiceId(invoiceId);
    setModal('payment');
  }

  async function issueInvoice(id: string) {
    setBusy(true);
    setError('');
    try {
      await issueDraftInvoice(id);
      setToast('Draft invoice issued.');
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function sendReminderHandler(id: string, number: string, status?: string) {
    setBusy(true);
    setError('');
    try {
      await sendInvoiceReminder({
        invoiceId: id,
        reminderType: status === 'overdue' ? 'overdue' : 'payment_due',
      });
      setToast(`Payment reminder logged for ${number}.`);
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  function promptVoidReceipt(receiptId: string, number: string) {
    setConfirmState({
      title: `Void Receipt ${number}?`,
      description:
        'Voiding a receipt marks it permanently invalid in the audit ledger while preserving historical traceability.',
      confirmLabel: 'Void Receipt',
      destructive: true,
      onConfirm: async () => {
        await voidReceipt({ receiptId });
        setToast(`Receipt ${number} voided.`);
        router.refresh();
      },
    });
  }

  function promptCancelInvoice(invoiceId: string, number: string) {
    setConfirmState({
      title: `Cancel Invoice ${number}?`,
      description:
        'Cancelling this invoice stops any further collections against it. This action is logged.',
      confirmLabel: 'Cancel Invoice',
      destructive: true,
      onConfirm: async () => {
        await cancelInvoice({ invoiceId });
        setToast(`Invoice ${number} cancelled.`);
        router.refresh();
      },
    });
  }

  async function requestRefund(
    amount: string,
    reason: string,
    method: string,
    reference: string,
    paymentId: string,
  ) {
    setBusy(true);
    setError('');
    try {
      const result = await recordRefund({ paymentId, amount, reason, method, reference });
      setToast(`Refund requested (${result.id.slice(0, 8)}).`);
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function decideRefund(refundId: string, approve: boolean) {
    setBusy(true);
    setError('');
    try {
      await approveRefund({ refundId, approve });
      setToast(approve ? 'Refund approved.' : 'Refund rejected.');
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function completeRefundHandler(refundId: string) {
    setBusy(true);
    setError('');
    try {
      await completeRefund({ refundId });
      setToast('Refund marked completed.');
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function saveBusinessSettings() {
    if (!businessEdit) return;
    setBusy(true);
    setError('');
    try {
      await updateBusiness(businessEdit);
      setToast('Organisation profile updated.');
      setBusinessEdit(null);
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function downloadReceiptPdf(receiptId: string) {
    try {
      const res = await fetch(`/api/documents/receipt/${receiptId}`);
      if (!res.ok) throw new Error('Failed to download receipt PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'receipt.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(readableError(cause));
    }
  }

  async function downloadThermalReceipt(receiptId: string, widthMm: 58 | 80) {
    try {
      const res = await fetch(`/api/documents/receipt/thermal/${receiptId}?width=${widthMm}`);
      if (!res.ok) throw new Error('Failed to download thermal receipt');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${widthMm}mm.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(readableError(cause));
    }
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      if (modal === 'customer') {
        const customerInput = {
          name: String(form.get('name')),
          email: String(form.get('email')),
          phone: String(form.get('phone')),
          address: String(form.get('address')),
        };
        if (selectedCustomer) {
          await updateCustomer({ id: selectedCustomer.id, ...customerInput });
          setToast('Customer details updated.');
        } else {
          await createCustomer(customerInput);
          setToast('Customer added to directory.');
        }
        setSelectedCustomer(null);
      } else if (modal === 'invoice') {
        const dueDate = String(form.get('dueDate'));
        if (!isValidFormDate(dueDate)) {
          setError('Choose a valid due date.');
          return;
        }
        const status = form.get('invoiceStatus') === 'draft' ? 'draft' : 'issued';
        const result = await createInvoice({
          customerId: String(form.get('customerId')),
          dueDate,
          status,
          lines: [
            {
              description: String(form.get('description')),
              quantity: String(form.get('quantity')),
              unitPrice: String(form.get('unitPrice')),
              taxType: 'standard',
              taxRate: String(form.get('taxRate')),
            },
          ],
        });
        setToast(
          status === 'draft'
            ? `${result.number} saved as a draft.`
            : `${result.number} issued successfully.`,
        );
      } else if (modal === 'payment') {
        const result = await recordPayment({
          invoiceId: String(form.get('invoiceId')),
          amount: String(form.get('amount')),
          method: String(form.get('method')),
          reference: String(form.get('reference')),
          paidAt: String(form.get('paidAt')),
        });
        setToast(`Payment recorded. Receipt ${result.receiptNumber} issued.`);
      } else if (modal === 'expense') {
        await recordExpense({
          category: String(form.get('category')),
          payee: String(form.get('payee')),
          description: String(form.get('description')),
          method: String(form.get('method')),
          paidAt: String(form.get('paidAt')),
          amount: String(form.get('amount')),
        });
        setToast('Expense recorded in business ledger.');
      } else if (modal === 'catalogue') {
        await saveCatalogueItem({
          id: selectedCatalogue?.id,
          name: String(form.get('name')),
          description: String(form.get('description')),
          unitPrice: String(form.get('unitPrice')),
        });
        setToast(selectedCatalogue ? 'Catalogue item updated.' : 'Catalogue item added.');
        setSelectedCatalogue(null);
      }
      setModal(null);
      setSelectedInvoiceId('');
      router.refresh();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  const effectiveShellContext: ErpShellContext = shellContext ?? {
    user,
    role: data.role ?? 'viewer',
    isPlatformOwner: Boolean(data.isPlatformOwner),
    activeBusiness: data.business
      ? {
          id: data.business.id,
          name: data.business.name,
          currency: data.business.currency,
          logoUrl: data.business.logoUrl,
          city: data.business.city,
          country: data.business.country,
        }
      : null,
    businesses: data.business
      ? [
          {
            id: data.business.id,
            name: data.business.name,
            currency: data.business.currency,
            status: 'active',
          },
        ]
      : [],
    alerts: {
      overdueInvoices: data.summary?.overdue ?? 0,
      draftInvoices: data.invoices.filter((i) => i.status === 'draft').length,
      pendingRefunds: data.refunds.filter((r) => r.status === 'pending').length,
      pendingPurchaseOrders: 0,
    },
  };

  const extraCommands: CommandItem[] = useMemo(() => {
    const cmds: CommandItem[] = [];
    if (can('invoice.create')) {
      cmds.push({
        id: 'act-new-invoice',
        title: 'Create New Invoice',
        subtitle: 'Issue or save draft customer invoice',
        group: 'Quick Actions',
        icon: <FilePlus2 className="h-4 w-4" />,
        onSelect: () => setModal('invoice'),
      });
    }
    if (can('payment.record')) {
      cmds.push({
        id: 'act-record-payment',
        title: 'Record Customer Payment',
        subtitle: 'Post funds & generate official receipt',
        group: 'Quick Actions',
        icon: <CreditCard className="h-4 w-4" />,
        onSelect: () => openPayment(),
      });
    }
    if (can('customer.manage')) {
      cmds.push({
        id: 'act-new-customer',
        title: 'Add New Customer',
        subtitle: 'Create customer directory record',
        group: 'Quick Actions',
        icon: <Users className="h-4 w-4" />,
        onSelect: () => {
          setSelectedCustomer(null);
          setModal('customer');
        },
      });
    }
    if (can('expense.record')) {
      cmds.push({
        id: 'act-new-expense',
        title: 'Record Business Expense',
        subtitle: 'Log outgoing supplier or operating spend',
        group: 'Quick Actions',
        icon: <WalletCards className="h-4 w-4" />,
        onSelect: () => setModal('expense'),
      });
    }
    data.invoices.slice(0, 6).forEach((inv) => {
      cmds.push({
        id: `inv-${inv.id}`,
        title: `Invoice ${inv.number}`,
        subtitle: `${inv.customer} · ${money(inv.total)} · ${inv.status}`,
        group: 'Recent Invoices',
        icon: <FileText className="h-4 w-4" />,
        onSelect: () => {
          setQuery(inv.number);
          setSection('Invoices');
        },
      });
    });
    return cmds;
  }, [data.invoices, effectiveRole]);

  const totalExpenses = useMemo(
    () => data.expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [data.expenses],
  );
  const draftCount = data.invoices.filter((i) => i.status === 'draft').length;
  const pendingRefundCount = data.refunds.filter((r) => r.status === 'pending').length;

  return (
    <ErpShell
      context={effectiveShellContext}
      activeKey={section}
      breadcrumbs={[{ label: section }]}
      onSelectSection={(next) => {
        setSection(next);
        setQuery('');
        setError('');
      }}
      extraCommands={extraCommands}
    >
      <WorkspaceLayout>
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-4 py-3 text-xs text-[var(--jt-danger-fg)]"
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* EXECUTIVE DASHBOARD                                          */}
        {/* ============================================================ */}
        {section === 'Dashboard' && (
          <>
            <PageHeader
              eyebrow={`${data.business?.name || 'JITHUB-TEQ'} · ${currency}`}
              title="Executive Overview"
              description="Real-time financial performance, receivables control, and multi-module operations across your organisation."
              actions={
                <>
                  {can('payment.record') && (
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => openPayment()}
                    >
                      <CreditCard className="h-4 w-4" />
                      Record payment
                    </button>
                  )}
                  {can('invoice.create') && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setModal('invoice')}
                    >
                      <Plus className="h-4 w-4" />
                      New invoice
                    </button>
                  )}
                </>
              }
            />

            {/* Primary KPI Strip */}
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Financial overview">
              <MetricCard
                label="Total Invoiced"
                value={money(data.summary?.invoiced ?? 0)}
                note={`${data.invoices.length} invoice(s) on ledger`}
                tone="primary"
                icon={<FileText className="h-4 w-4" />}
                onClick={() => setSection('Invoices')}
                actionLabel="Invoices"
              />
              <MetricCard
                label="Collected Revenue"
                value={money(data.summary?.received ?? 0)}
                note={`${data.receipts.length} confirmed receipt(s)`}
                tone="success"
                icon={<ArrowDownLeft className="h-4 w-4" />}
                onClick={() => setSection('Receipts')}
                actionLabel="Receipts"
              />
              <MetricCard
                label="Receivables Outstanding"
                value={money(data.summary?.outstanding ?? 0)}
                note={
                  (data.summary?.overdue ?? 0) > 0
                    ? `${data.summary.overdue} overdue invoice(s)`
                    : 'Zero overdue balances'
                }
                tone={(data.summary?.overdue ?? 0) > 0 ? 'danger' : 'warning'}
                icon={<WalletCards className="h-4 w-4" />}
                onClick={() => {
                  setInvoiceStatusFilter((data.summary?.overdue ?? 0) > 0 ? 'overdue' : 'all');
                  setSection('Invoices');
                }}
                actionLabel="Review"
              />
              <MetricCard
                label="Expenses & Accounts"
                value={money(totalExpenses)}
                note={`${data.customerCount} active customer(s)`}
                tone="teal"
                icon={<Users className="h-4 w-4" />}
                onClick={() => setSection(can('expense.record') ? 'Expenses' : 'Customers')}
                actionLabel="Open"
              />
            </section>

            {/* Analytics + Operational Command Center */}
            <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* 6-Month Cash Collection Chart */}
              <article className="lg:col-span-2 rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <span className="panel-eyebrow">Cash Collections</span>
                    <h2 className="mt-0.5 text-base font-semibold text-foreground">
                      6-Month Revenue Trend
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('Reports')}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    Full report <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mb-4 flex items-baseline gap-3">
                  <strong className="tabular-nums text-2xl font-semibold text-foreground">
                    {money(data.summary?.received ?? 0)}
                  </strong>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--jt-success-fg)]">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Cumulative verified receipts
                  </span>
                </div>
                <RevenueChart values={data.trend} currency={currency} />
              </article>

              {/* Quick Actions & Pending Control Queue */}
              <article className="flex flex-col justify-between rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
                <div>
                  <span className="panel-eyebrow">Operations</span>
                  <h2 className="mt-0.5 text-base font-semibold text-foreground">Quick Workflows</h2>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {can('invoice.create') && (
                      <QuickActionCard
                        icon={<FilePlus2 className="h-4 w-4" />}
                        title="New Invoice"
                        detail="Bill customer"
                        onClick={() => setModal('invoice')}
                      />
                    )}
                    {can('payment.record') && (
                      <QuickActionCard
                        icon={<CreditCard className="h-4 w-4" />}
                        title="Record Payment"
                        detail="Issue receipt"
                        onClick={() => openPayment()}
                      />
                    )}
                    {can('customer.manage') && (
                      <QuickActionCard
                        icon={<Users className="h-4 w-4" />}
                        title="Add Customer"
                        detail="Directory"
                        onClick={() => {
                          setSelectedCustomer(null);
                          setModal('customer');
                        }}
                      />
                    )}
                    {can('expense.record') && (
                      <QuickActionCard
                        icon={<WalletCards className="h-4 w-4" />}
                        title="Log Expense"
                        detail="Outgoing spend"
                        onClick={() => setModal('expense')}
                      />
                    )}
                    {can('reports.read') && (
                      <QuickActionCard
                        icon={<Sparkles className="h-4 w-4" />}
                        title="AI Intelligence"
                        detail="Tenant insights"
                        onClick={() => setSection('AI Intelligence')}
                      />
                    )}
                    {can('supplier.manage') && (
                      <Link
                        href="/suppliers"
                        className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/20 p-2.5 text-left transition-colors hover:border-[var(--jt-teal)]/50 hover:bg-muted"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                          <Truck className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <strong className="block truncate text-xs font-semibold text-foreground">
                            Procurement
                          </strong>
                          <small className="block truncate text-[11px] text-muted-foreground">
                            Suppliers & POs
                          </small>
                        </span>
                      </Link>
                    )}
                  </div>
                </div>

                <div className="mt-5 border-t border-border pt-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Control & Approvals</span>
                    <button
                      type="button"
                      onClick={() => setSection('My Workspace')}
                      className="font-medium text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                    >
                      My Workspace
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>Overdue invoices</span>
                      <span className="tabular-nums font-semibold text-foreground">
                        {data.summary?.overdue ?? 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Draft invoices</span>
                      <span className="tabular-nums font-semibold text-foreground">{draftCount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Pending refunds</span>
                      <span className="tabular-nums font-semibold text-foreground">
                        {pendingRefundCount}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </section>

            {/* Recent Invoices */}
            <RecentInvoices
              invoices={visibleInvoices}
              currency={currency}
              canPay={can('payment.record')}
              onView={() => setSection('Invoices')}
              onPayment={openPayment}
            />

            {/* Bottom Row: Customers & Governance */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <article className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <span className="panel-eyebrow">Accounts</span>
                    <h2 className="mt-0.5 text-base font-semibold text-foreground">
                      Recent Customers
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="panel-link"
                    onClick={() => setSection('Customers')}
                  >
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <CustomerList customers={data.customers.slice(0, 5)} />
              </article>

              <article className="flex flex-col justify-between rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="panel-eyebrow">Ledger Integrity</span>
                    <h2 className="mt-0.5 text-base font-semibold text-foreground">
                      Immutable Financial Audit Trail
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Every invoice issuance, receipt posting, credit adjustment, and role change is
                      recorded in an append-only audit ledger scoped strictly to{' '}
                      <strong>{data.business?.name || 'your organisation'}</strong>.
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">
                    {data.auditTrail.length} recent audit event(s)
                  </span>
                  {can('audit.read') && (
                    <button
                      type="button"
                      onClick={() => setSection('Audit')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                    >
                      Explore audit log <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            </section>
          </>
        )}

        {/* ============================================================ */}
        {/* MY WORKSPACE                                                 */}
        {/* ============================================================ */}
        {section === 'My Workspace' && (
          <MyWorkspacePanel
            userName={user.name}
            role={effectiveRole}
            businessName={data.business?.name ?? 'JITHUB-TEQ'}
            currency={currency}
            invoices={data.invoices}
            refunds={data.refunds}
            auditTrail={data.auditTrail}
            onNavigateSection={(s) => setSection(s)}
          />
        )}

        {/* ============================================================ */}
        {/* INVOICES                                                     */}
        {/* ============================================================ */}
        {section === 'Invoices' && (
          <>
            <PageHeader
              eyebrow="Finance · Receivables"
              title="Invoices"
              description="Create, issue, monitor due dates, collect payments, and download official invoice PDFs."
              actions={
                can('invoice.create') ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setModal('invoice')}
                  >
                    <Plus className="h-4 w-4" /> New invoice
                  </button>
                ) : undefined
              }
            />
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <label className="relative flex-1 min-w-[220px] sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  aria-label="Search invoices or customers"
                  placeholder="Search invoices or customers"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[var(--jt-teal)] focus:outline-none"
                />
              </label>
              <label className="sr-only" htmlFor="invoice-status-filter">
                Filter invoices by status
              </label>
              <select
                id="invoice-status-filter"
                className="h-9 rounded-md border border-border bg-card px-3 text-xs text-foreground focus:border-[var(--jt-teal)] focus:outline-none"
                value={invoiceStatusFilter}
                onChange={(event) => setInvoiceStatusFilter(event.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="issued">Issued</option>
                <option value="partially_paid">Partially paid</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <InvoiceTable
              invoices={visibleInvoices}
              currency={currency}
              canIssue={can('invoice.issue')}
              canCancel={can('invoice.cancel')}
              canPay={can('payment.record')}
              canRemind={can('invoice.remind')}
              onPayment={openPayment}
              onIssue={(id) => void issueInvoice(id)}
              onRemind={(id, number, status) => void sendReminderHandler(id, number, status)}
              onCancel={(id, number) => promptCancelInvoice(id, number)}
            />
          </>
        )}

        {/* ============================================================ */}
        {/* CREDIT NOTES                                                 */}
        {/* ============================================================ */}
        {section === 'Credit Notes' && (
          <CreditNotesPanel
            currency={currency}
            invoices={data.invoices}
            role={effectiveRole}
            onToast={(m) => setToast(m)}
          />
        )}

        {/* ============================================================ */}
        {/* CUSTOMERS                                                    */}
        {/* ============================================================ */}
        {section === 'Customers' && (
          <>
            <PageHeader
              eyebrow="Sales & CRM"
              title="Customers"
              description="Maintain accurate customer billing contacts and account records."
              actions={
                can('customer.manage') ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      setSelectedCustomer(null);
                      setModal('customer');
                    }}
                  >
                    <Plus className="h-4 w-4" /> Add customer
                  </button>
                ) : undefined
              }
            />
            <div className="mb-4 flex items-center gap-2.5">
              <label className="relative flex-1 min-w-[220px] sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  aria-label="Search customers"
                  placeholder="Search customers"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[var(--jt-teal)] focus:outline-none"
                />
              </label>
            </div>
            <div className="panel overflow-hidden">
              <CustomerTable
                customers={visibleCustomers}
                onEdit={(customer) => {
                  setSelectedCustomer(customer);
                  setModal('customer');
                }}
              />
            </div>
          </>
        )}

        {/* ============================================================ */}
        {/* PAYMENTS                                                     */}
        {/* ============================================================ */}
        {section === 'Payments' && (
          <>
            <PageHeader
              eyebrow="Finance · Collections"
              title="Payments"
              description="Record full or partial incoming payments against issued invoices. Every posted payment generates an official numbered receipt."
              actions={
                can('payment.record') ? (
                  <button type="button" className="primary-button" onClick={() => openPayment()}>
                    <Plus className="h-4 w-4" /> Record payment
                  </button>
                ) : undefined
              }
            />
            <RecentInvoices
              invoices={visibleInvoices.filter((i) => !['draft', 'cancelled'].includes(i.status))}
              currency={currency}
              canPay={can('payment.record')}
              onView={() => setSection('Invoices')}
              onPayment={openPayment}
            />
          </>
        )}

        {/* ============================================================ */}
        {/* RECEIPTS REGISTER (preserved test contract)                  */}
        {/* ============================================================ */}
        {section === 'Receipts' && (
          <>
            <PageHeader
              eyebrow="Finance · Verified Funds"
              title="Receipts"
              description="Official numbered payment receipts with print, PDF, and 58mm/80mm thermal export."
              actions={
                can('payment.record') ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      setSection('Payments');
                      openPayment();
                    }}
                  >
                    <Plus className="h-4 w-4" /> Record payment
                  </button>
                ) : undefined
              }
            />
            <section className="panel p-5 receipt-register">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 receipt-heading">
                <div>
                  <span className="panel-eyebrow">CONFIRMED PAYMENTS</span>
                  <h2 className="mt-0.5 text-base font-semibold text-foreground">Receipt register</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="relative min-w-[220px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      aria-label="Search receipts"
                      placeholder="Search receipts"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[var(--jt-teal)] focus:outline-none"
                    />
                  </label>
                  <select
                    aria-label="Sort receipts"
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:border-[var(--jt-teal)] focus:outline-none"
                    value={receiptSort}
                    onChange={(event) => setReceiptSort(event.target.value as ReceiptSort)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="amount-high">Highest amount</option>
                    <option value="amount-low">Lowest amount</option>
                  </select>
                </div>
              </div>
              <div className="invoice-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">RECEIPT</th>
                      <th scope="col">CUSTOMER</th>
                      <th scope="col">PAYMENT DATE</th>
                      <th scope="col">METHOD</th>
                      <th scope="col">STATUS</th>
                      <th scope="col" className="amount-col">
                        AMOUNT · {currency}
                      </th>
                      <th scope="col" className="text-right">
                        ACTIONS
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleReceipts.map((receipt) => (
                      <tr key={receipt.id}>
                        <td>
                          <strong className="invoice-number">{receipt.number}</strong>
                        </td>
                        <td className="max-w-[160px] truncate">{receipt.customer}</td>
                        <td className="tabular-nums text-muted-foreground">
                          {formatReceiptDate(receipt.paidAt)}
                        </td>
                        <td className="max-w-[120px] truncate">{receipt.method}</td>
                        <td>
                          <StatusBadge status={receipt.status || 'issued'} />
                        </td>
                        <td className="amount-col">
                          <strong>{money(receipt.amount)}</strong>
                        </td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="row-action receipt-view-button"
                              onClick={() => setSelectedReceipt(receipt)}
                              aria-label={`View receipt ${receipt.number}`}
                            >
                              <FileText size={15} />
                            </button>
                            {receipt.status === 'issued' && can('receipt.void') && (
                              <button
                                type="button"
                                className="row-action"
                                onClick={() => promptVoidReceipt(receipt.id, receipt.number)}
                                aria-label={`Void receipt ${receipt.number}`}
                              >
                                <X size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {visibleReceipts.length === 0 && (
                  <EmptyRows
                    label={
                      query
                        ? 'No receipts match your search.'
                        : 'Receipts will appear as you record customer payments.'
                    }
                  />
                )}
              </div>
            </section>
          </>
        )}

        {/* ============================================================ */}
        {/* PRODUCTS & SERVICES CATALOGUE                                */}
        {/* ============================================================ */}
        {section === 'Products & services' && (
          <CataloguePanel
            items={data.catalogue.filter((item) =>
              `${item.name} ${item.description || ''} ${item.status}`
                .toLowerCase()
                .includes(query.toLowerCase()),
            )}
            currency={currency}
            canManage={can('catalogue.manage')}
            query={query}
            onQueryChange={setQuery}
            onCreate={() => {
              setSelectedCatalogue(null);
              setModal('catalogue');
            }}
            onEdit={(item) => {
              setSelectedCatalogue(item);
              setModal('catalogue');
            }}
            onToggle={async (item) => {
              setError('');
              try {
                await setCatalogueItemStatus({
                  id: item.id,
                  status: item.status === 'active' ? 'inactive' : 'active',
                });
                setToast(
                  item.status === 'active'
                    ? 'Catalogue item archived.'
                    : 'Catalogue item reactivated.',
                );
                router.refresh();
              } catch (cause) {
                setError(readableError(cause));
              }
            }}
          />
        )}

        {/* ============================================================ */}
        {/* REFUNDS                                                      */}
        {/* ============================================================ */}
        {section === 'Refunds' && (
          <RefundsPanel
            refunds={data.refunds}
            currency={currency}
            canCreate={can('refund.create')}
            canApprove={can('refund.approve')}
            onRequestRefund={requestRefund}
            onDecideRefund={decideRefund}
            onCompleteRefund={completeRefundHandler}
            busy={busy}
          />
        )}

        {/* ============================================================ */}
        {/* QUOTATIONS, SALES ORDERS, INVENTORY, PURCHASE RETURNS, AI    */}
        {/* ============================================================ */}
        {section === 'Quotations' && (
          <QuotationsPanel
            currency={currency}
            customers={data.customers}
            role={effectiveRole}
            onToast={(m) => setToast(m)}
          />
        )}
        {section === 'Sales Orders' && (
          <SalesOrdersPanel
            currency={currency}
            role={effectiveRole}
            onToast={(m) => setToast(m)}
          />
        )}
        {section === 'Inventory & Warehouses' && (
          <InventoryValuationPanel
            currency={currency}
            role={effectiveRole}
            onToast={(m) => setToast(m)}
          />
        )}
        {section === 'Purchase Returns' && (
          <PurchaseReturnsPanel
            currency={currency}
            role={effectiveRole}
            onToast={(m) => setToast(m)}
          />
        )}
        {section === 'AI Intelligence' && (
          <AiIntelligencePanel
            snapshot={{
              role: effectiveRole,
              businessName: data.business?.name ?? 'JITHUB-TEQ',
              currency,
              summary: data.summary,
              invoices: data.invoices,
              receipts: data.receipts,
              customers: data.customers,
              expenses: data.expenses,
              refunds: data.refunds,
              catalogue: data.catalogue,
            }}
            onNavigateSection={(s) => setSection(s)}
          />
        )}

        {/* ============================================================ */}
        {/* EXPENSES, REPORTS, NOTIFICATIONS, USERS, AUDIT, SETTINGS     */}
        {/* ============================================================ */}
        {section === 'Expenses' && (
          <ExpensesView
            expenses={data.expenses}
            currency={currency}
            canCreate={can('expense.record')}
            onCreateExpense={() => setModal('expense')}
          />
        )}

        {section === 'Reports' && <ReportsView data={data} currency={currency} />}

        {section === 'Notifications' && (
          <NotificationsView
            invoices={data.invoices}
            refunds={data.refunds}
            currency={currency}
            onOpenSection={(s) => setSection(s)}
          />
        )}

        {section === 'Users' && (
          <UsersView
            businessId={data.business?.id}
            members={businessMembers}
            loading={membersLoading}
            canManage={can('membership.manage')}
            inviteFormOpen={inviteFormOpen}
            setInviteFormOpen={setInviteFormOpen}
            inviteForm={inviteForm}
            setInviteForm={setInviteForm}
            onRefresh={async () => {
              if (!data.business?.id) return;
              const rows = await listBusinessMembers({ businessId: data.business.id });
              setBusinessMembers(rows);
            }}
            onToast={(m) => setToast(m)}
            onError={(e) => setError(e)}
          />
        )}

        {section === 'Audit' && <AuditView auditTrail={data.auditTrail} />}

        {section === 'Settings' && (
          <BusinessSettingsPanel
            business={data.business}
            editing={businessEdit}
            onEdit={() =>
              setBusinessEdit({
                name: data.business?.name || '',
                email: data.business?.email || '',
                phone: data.business?.phone || '',
                address: data.business?.address || '',
                city: data.business?.city || '',
                country: data.business?.country || 'Uganda',
                currency: data.business?.currency || 'UGX',
                receiptPrefix: data.business?.receiptPrefix || 'RCP',
                invoicePrefix: data.business?.invoicePrefix || 'INV',
              })
            }
            onCancel={() => setBusinessEdit(null)}
            onSave={() => void saveBusinessSettings()}
            busy={busy}
          />
        )}
      </WorkspaceLayout>

      {/* ============================================================ */}
      {/* SHARED WORKFLOW MODAL (customer / invoice / payment / etc)   */}
      {/* ============================================================ */}
      {modal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModal(null);
              setError('');
            }
          }}
        >
          <section
            className="modal-card"
            style={{ maxWidth: 'min(100%, 680px)' }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">
                  JITHUB-TEQ ·{' '}
                  {modal === 'invoice'
                    ? 'BILLING'
                    : modal === 'payment'
                      ? 'RECEIVABLES'
                      : modal === 'expense'
                        ? 'EXPENDITURE'
                        : modal === 'catalogue'
                          ? 'CATALOGUE'
                          : 'DIRECTORY'}
                </span>
                <h2 id="modal-title">
                  {modal === 'invoice'
                    ? 'Create invoice'
                    : modal === 'payment'
                      ? 'Record a payment'
                      : modal === 'expense'
                        ? 'Record an expense'
                        : modal === 'catalogue'
                          ? selectedCatalogue
                            ? 'Edit catalogue item'
                            : 'Add catalogue item'
                          : selectedCustomer
                            ? 'Edit customer'
                            : 'Add a customer'}
                </h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => {
                  setModal(null);
                  setError('');
                }}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitForm} className="modal-form">
              {modal === 'customer' && (
                <>
                  <label>
                    Customer name
                    <input
                      name="name"
                      defaultValue={selectedCustomer?.name || ''}
                      placeholder="e.g. Amina Enterprises"
                      required
                      minLength={2}
                    />
                  </label>
                  <div className="form-two">
                    <label>
                      Email address
                      <input
                        name="email"
                        type="email"
                        defaultValue={selectedCustomer?.email || ''}
                        placeholder="accounts@business.com"
                      />
                    </label>
                    <label>
                      Phone number
                      <input
                        name="phone"
                        defaultValue={selectedCustomer?.phone || ''}
                        placeholder="+256 700 000 000"
                      />
                    </label>
                  </div>
                  <label>
                    Business address
                    <input
                      name="address"
                      defaultValue={selectedCustomer?.address || ''}
                      placeholder="Street, city, country"
                    />
                  </label>
                </>
              )}
              {modal === 'invoice' && (
                <>
                  <label>
                    Customer
                    <select name="customerId" required defaultValue="">
                      <option value="" disabled>
                        Select a customer
                      </option>
                      {data.customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}
                        </option>
                      ))}
                    </select>
                    {data.customers.length === 0 && (
                      <small className="field-hint">
                        Add a customer before creating an invoice.
                      </small>
                    )}
                  </label>
                  <label>
                    Item description
                    <input
                      name="description"
                      placeholder="Consulting service"
                      required
                    />
                  </label>
                  <div className="form-three">
                    <label>
                      Quantity
                      <input
                        name="quantity"
                        type="number"
                        min="0.001"
                        step="0.001"
                        defaultValue="1"
                        required
                      />
                    </label>
                    <label>
                      Unit price · {currency}
                      <input
                        name="unitPrice"
                        inputMode="decimal"
                        placeholder="350000"
                        required
                      />
                    </label>
                    <label>
                      Tax rate · %
                      <input
                        name="taxRate"
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        defaultValue="0"
                        required
                      />
                    </label>
                  </div>
                  <label>
                    Due date
                    <input
                      name="dueDate"
                      type="date"
                      min={todayISO()}
                      max={maxDueDateISO()}
                      required
                      suppressHydrationWarning
                    />
                  </label>
                  <p className="form-footnote">
                    <ShieldCheck size={14} /> Issued invoices preserve their original financial
                    history.
                  </p>
                </>
              )}
              {modal === 'payment' && (
                <>
                  <label>
                    Outstanding invoice
                    <select name="invoiceId" required defaultValue={selectedInvoiceId}>
                      <option value="" disabled>
                        Select an invoice
                      </option>
                      {data.invoices
                        .filter(
                          (invoice) =>
                            !['draft', 'cancelled'].includes(invoice.status) &&
                            Number(invoice.total) > Number(invoice.amountPaid),
                        )
                        .map((invoice) => (
                          <option key={invoice.id} value={invoice.id}>
                            {invoice.number} · {invoice.customer} ·{' '}
                            {money(Number(invoice.total) - Number(invoice.amountPaid))} due
                          </option>
                        ))}
                    </select>
                    {data.invoices.every(
                      (invoice) =>
                        ['draft', 'cancelled'].includes(invoice.status) ||
                        Number(invoice.total) <= Number(invoice.amountPaid),
                    ) && (
                      <small className="field-hint">
                        There are no outstanding invoices to collect.
                      </small>
                    )}
                  </label>
                  <div className="form-two">
                    <label>
                      Amount received · {currency}
                      <input
                        name="amount"
                        inputMode="decimal"
                        placeholder="250000"
                        required
                      />
                    </label>
                    <label>
                      Payment method
                      <select name="method" defaultValue="Mobile Money">
                        <option>Cash</option>
                        <option>Bank transfer</option>
                        <option>Mobile Money</option>
                        <option>Card</option>
                        <option>Cheque</option>
                        <option>Other</option>
                      </select>
                    </label>
                  </div>
                  <div className="form-two">
                    <label>
                      Payment date
                      <input
                        name="paidAt"
                        type="date"
                        defaultValue={todayISO()}
                        required
                        suppressHydrationWarning
                      />
                    </label>
                    <label>
                      Reference (optional)
                      <input name="reference" placeholder="Transaction reference" />
                    </label>
                  </div>
                  <p className="form-footnote">
                    <ShieldCheck size={14} /> Recording creates a permanent payment and receipt
                    record.
                  </p>
                </>
              )}
              {modal === 'expense' && (
                <>
                  <div className="form-two">
                    <label>
                      Category
                      <input
                        name="category"
                        placeholder="e.g. Transport"
                        required
                        minLength={2}
                      />
                    </label>
                    <label>
                      Supplier / payee
                      <input
                        name="payee"
                        placeholder="Business name"
                        required
                        minLength={2}
                      />
                    </label>
                  </div>
                  <label>
                    Description (optional)
                    <input name="description" placeholder="What was this expense for?" />
                  </label>
                  <div className="form-two">
                    <label>
                      Amount · {currency}
                      <input name="amount" inputMode="decimal" placeholder="50000" required />
                    </label>
                    <label>
                      Payment method
                      <select name="method" defaultValue="Mobile Money">
                        <option>Cash</option>
                        <option>Bank transfer</option>
                        <option>Mobile Money</option>
                        <option>Card</option>
                        <option>Cheque</option>
                        <option>Other</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Payment date
                    <input
                      name="paidAt"
                      type="date"
                      defaultValue={todayISO()}
                      required
                      suppressHydrationWarning
                    />
                  </label>
                </>
              )}
              {modal === 'catalogue' && (
                <>
                  <label>
                    Product or service name
                    <input
                      name="name"
                      defaultValue={selectedCatalogue?.name || ''}
                      placeholder="e.g. Business consulting"
                      required
                      minLength={2}
                      maxLength={160}
                    />
                  </label>
                  <label>
                    Description
                    <input
                      name="description"
                      defaultValue={selectedCatalogue?.description || ''}
                      placeholder="What does this item include?"
                      maxLength={500}
                    />
                  </label>
                  <label>
                    Unit price · {currency}
                    <input
                      name="unitPrice"
                      defaultValue={selectedCatalogue?.unitPrice || ''}
                      inputMode="decimal"
                      placeholder="350000.00"
                      required
                    />
                  </label>
                  <p className="form-footnote">
                    <ShieldCheck size={14} /> Archiving an item keeps it available on historical
                    invoices.
                  </p>
                </>
              )}
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="modal-actions">
                <button
                  className="button-secondary"
                  type="button"
                  onClick={() => {
                    setModal(null);
                    setSelectedCatalogue(null);
                    setSelectedCustomer(null);
                  }}
                >
                  Cancel
                </button>
                {modal === 'invoice' ? (
                  <>
                    <button
                      className="button-secondary"
                      type="submit"
                      name="invoiceStatus"
                      value="draft"
                      disabled={busy || !data.customers.length}
                    >
                      {busy ? 'Saving…' : 'Save draft'}
                    </button>
                    <button
                      className="primary-button"
                      type="submit"
                      name="invoiceStatus"
                      value="issued"
                      disabled={busy || !data.customers.length}
                    >
                      {busy ? 'Saving…' : 'Issue invoice'}
                      <ArrowRight size={15} />
                    </button>
                  </>
                ) : (
                  <button
                    className="primary-button"
                    type="submit"
                    disabled={
                      busy ||
                      (modal === 'payment' &&
                        !data.invoices.some(
                          (invoice) =>
                            !['draft', 'cancelled'].includes(invoice.status) &&
                            Number(invoice.total) > Number(invoice.amountPaid),
                        ))
                    }
                  >
                    {busy
                      ? 'Saving…'
                      : modal === 'payment'
                        ? 'Record payment'
                        : modal === 'expense'
                          ? 'Save expense'
                          : modal === 'catalogue'
                            ? 'Save catalogue item'
                            : selectedCustomer
                              ? 'Save customer changes'
                              : 'Save customer'}
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Confirm Dialog for Destructive ERP Actions */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        destructive={confirmState?.destructive}
        busy={busy}
        onClose={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setBusy(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
          } catch (cause) {
            setError(readableError(cause));
            setConfirmState(null);
          } finally {
            setBusy(false);
          }
        }}
      />

      {selectedReceipt && (
        <ReceiptDialog
          receipt={selectedReceipt}
          business={data.business}
          onClose={() => setSelectedReceipt(null)}
          onDownloadPdf={() => downloadReceiptPdf(selectedReceipt.id)}
          onDownloadThermal={(width) => downloadThermalReceipt(selectedReceipt.id, width)}
        />
      )}

      {toast && (
        <div role="status" className="toast-message">
          <span>
            <Check size={14} />
          </span>
          {toast}
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
    </ErpShell>
  );
}

/* ================================================================== */
/* Subcomponents (preserving exact test selectors)                    */
/* ================================================================== */

function QuickActionCard({
  icon,
  title,
  detail,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/20 p-2.5 text-left transition-colors hover:border-[var(--jt-teal)]/50 hover:bg-muted"
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
        {icon}
      </span>
      <span className="min-w-0">
        <strong className="block truncate text-xs font-semibold text-foreground">{title}</strong>
        <small className="block truncate text-[11px] text-muted-foreground">{detail}</small>
      </span>
    </button>
  );
}

function RevenueChart({ values, currency }: { values: Data['trend']; currency: string }) {
  const months = useMemo(() => {
    const result = [];
    const now = new Date();
    for (let index = 5; index >= 0; index--) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      const label = new Intl.DateTimeFormat('en', { month: 'short' }).format(date);
      const found = values.find((item) => item.month.toLowerCase() === label.toLowerCase());
      result.push({ label, amount: Number(found?.amount || 0) });
    }
    return result;
  }, [values]);
  const max = Math.max(...months.map((month) => month.amount), 1);

  return (
    <div className="grid grid-cols-[72px_1fr] gap-2 pt-2">
      <div className="flex h-40 flex-col justify-between pb-6 text-right font-mono text-[10px] text-muted-foreground">
        <span className="truncate">{moneyWithCurrency(max, currency)}</span>
        <span className="truncate">{moneyWithCurrency(max * 0.5, currency)}</span>
        <span>{currency} 0</span>
      </div>
      <div className="relative flex h-40 items-end justify-around border-b border-border pb-6">
        <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border/60" />
        <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-3 border-t border-dashed border-border/60" />
        {months.map((month, idx) => {
          const pct = Math.max((month.amount / max) * 100, 4);
          return (
            <div key={`${month.label}-${idx}`} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div
                title={`${month.label}: ${moneyWithCurrency(month.amount, currency)}`}
                style={{ height: `${pct}%` }}
                className={`w-7 max-w-[60%] rounded-t transition-all ${
                  month.amount > 0
                    ? 'bg-[var(--jt-teal)] dark:bg-[var(--jt-teal-dark)]'
                    : 'bg-muted'
                }`}
              />
              <span className="absolute bottom-0 text-[11px] font-medium text-muted-foreground">
                {month.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RecentInvoices({
  invoices,
  currency,
  canPay,
  onView,
  onPayment,
}: {
  invoices: Data['invoices'];
  currency: string;
  canPay: boolean;
  onView: () => void;
  onPayment: (invoiceId: string) => void;
}) {
  return (
    <section className="panel mb-6 overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <span className="panel-eyebrow">Receivables Ledger</span>
          <h2 className="mt-0.5 text-base font-semibold text-foreground">Recent Invoices</h2>
        </div>
        <button type="button" className="panel-link" onClick={onView}>
          All invoices <ArrowRight size={14} />
        </button>
      </div>
      {invoices.length ? (
        <div className="invoice-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>INVOICE</th>
                <th>CUSTOMER</th>
                <th>STATUS</th>
                <th>DUE DATE</th>
                <th className="amount-col">TOTAL · {currency}</th>
                <th className="text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {invoices.slice(0, 6).map((invoice) => (
                <tr key={invoice.id}>
                  <td>
                    <strong className="invoice-number">{invoice.number}</strong>
                  </td>
                  <td className="max-w-[160px] truncate">{invoice.customer}</td>
                  <td>
                    <StatusBadge status={invoice.status} />
                  </td>
                  <td className="tabular-nums text-muted-foreground">
                    {formatDateShort(invoice.dueDate ?? '')}
                  </td>
                  <td className="amount-col">
                    <strong>{moneyWithCurrency(invoice.total, currency)}</strong>
                  </td>
                  <td className="text-right">
                    {canPay &&
                    invoice.status !== 'draft' &&
                    !['paid', 'cancelled'].includes(invoice.status) &&
                    Number(invoice.total) > Number(invoice.amountPaid) ? (
                      <button
                        type="button"
                        className="button-secondary min-h-[30px] px-2.5 text-xs"
                        onClick={() => onPayment(invoice.id)}
                        aria-label={`Record payment for ${invoice.number}`}
                      >
                        <CreditCard size={13} /> Collect
                      </button>
                    ) : (
                      <a
                        href={`/api/documents/invoice/${invoice.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        <Download size={13} /> PDF
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyRows label="No invoices yet. Create an invoice to see your activity here." />
      )}
    </section>
  );
}

function InvoiceTable({
  invoices,
  currency,
  canIssue,
  canCancel,
  canPay,
  canRemind,
  onPayment,
  onIssue,
  onRemind,
  onCancel,
}: {
  invoices: Data['invoices'];
  currency: string;
  canIssue: boolean;
  canCancel: boolean;
  canPay: boolean;
  canRemind: boolean;
  onPayment: (invoiceId: string) => void;
  onIssue: (invoiceId: string) => void;
  onRemind: (invoiceId: string, number: string, status: string) => void;
  onCancel: (invoiceId: string, number: string) => void;
}) {
  return (
    <div className="panel overflow-hidden">
      <div className="invoice-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>INVOICE</th>
              <th>CUSTOMER</th>
              <th>ISSUED</th>
              <th>DUE DATE</th>
              <th>STATUS</th>
              <th className="amount-col">TOTAL · {currency}</th>
              <th className="amount-col">PAID</th>
              <th className="text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice) => {
              const hasBalance =
                !['draft', 'paid', 'cancelled'].includes(invoice.status) &&
                Number(invoice.total) > Number(invoice.amountPaid);
              return (
                <tr key={invoice.id}>
                  <td>
                    <strong className="invoice-number">{invoice.number}</strong>
                  </td>
                  <td className="max-w-[160px] truncate">{invoice.customer}</td>
                  <td className="tabular-nums text-muted-foreground">
                    {formatDate(invoice.issueDate)}
                  </td>
                  <td className="tabular-nums text-muted-foreground">
                    {formatDate(invoice.dueDate ?? '')}
                  </td>
                  <td>
                    <StatusBadge status={invoice.status} />
                  </td>
                  <td className="amount-col">
                    <strong>{moneyWithCurrency(invoice.total, currency)}</strong>
                  </td>
                  <td className="amount-col text-muted-foreground">
                    {moneyWithCurrency(invoice.amountPaid, currency)}
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <a
                        href={`/api/documents/invoice/${invoice.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="row-action"
                        title="Download invoice PDF"
                        aria-label={`Download PDF for ${invoice.number}`}
                      >
                        <Download size={14} />
                      </a>
                      {invoice.status === 'draft' && canIssue && (
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => onIssue(invoice.id)}
                          aria-label={`Issue invoice ${invoice.number}`}
                          title="Issue invoice"
                        >
                          <Check size={15} />
                        </button>
                      )}
                      {hasBalance && canPay && (
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => onPayment(invoice.id)}
                          aria-label={`Record payment for ${invoice.number}`}
                          title="Record payment"
                        >
                          <CreditCard size={15} />
                        </button>
                      )}
                      {invoice.status === 'overdue' && canRemind && (
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => onRemind(invoice.id, invoice.number, invoice.status)}
                          aria-label={`Send reminder for ${invoice.number}`}
                          title="Send overdue reminder"
                        >
                          <Mail size={14} />
                        </button>
                      )}
                      {canCancel &&
                        (invoice.status === 'draft' ||
                          (hasBalance && Number(invoice.amountPaid) === 0)) && (
                          <button
                            type="button"
                            className="row-action"
                            onClick={() => onCancel(invoice.id, invoice.number)}
                            aria-label={`Cancel invoice ${invoice.number}`}
                            title="Cancel invoice"
                          >
                            <X size={15} />
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!invoices.length && <EmptyRows label="No invoices match your search." />}
      </div>
    </div>
  );
}

function CustomerList({ customers }: { customers: Data['customers'] }) {
  return customers.length ? (
    <ul className="divide-y divide-border/70">
      {customers.map((customer) => (
        <li className="flex items-center justify-between gap-3 py-2.5" key={customer.id}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
              {customer.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-xs font-semibold text-foreground">
                {customer.name}
              </strong>
              <small className="block truncate text-[11px] text-muted-foreground">
                {customer.email || customer.phone || 'Customer account'}
              </small>
            </div>
          </div>
          <span className="tabular-nums text-[11px] text-muted-foreground">
            {formatDate(customer.createdAt)}
          </span>
        </li>
      ))}
    </ul>
  ) : (
    <EmptyRows label="Customers you add will appear here." />
  );
}

function CustomerTable({
  customers,
  onEdit,
}: {
  customers: Data['customers'];
  onEdit: (customer: Data['customers'][number]) => void;
}) {
  return (
    <div className="invoice-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>CUSTOMER</th>
            <th>EMAIL</th>
            <th>PHONE</th>
            <th>ADDED</th>
            <th>STATUS</th>
            <th className="text-right">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>
                <span className="inline-flex items-center gap-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {customer.name.slice(0, 1).toUpperCase()}
                  </span>
                  <strong className="text-foreground">{customer.name}</strong>
                </span>
              </td>
              <td className="max-w-[160px] truncate text-muted-foreground">
                {customer.email || '—'}
              </td>
              <td className="max-w-[140px] truncate text-muted-foreground">
                {customer.phone || '—'}
              </td>
              <td className="tabular-nums text-muted-foreground">
                {formatDate(customer.createdAt)}
              </td>
              <td>
                <StatusBadge status="active" />
              </td>
              <td className="text-right">
                <button
                  type="button"
                  className="row-action"
                  onClick={() => onEdit(customer)}
                  aria-label={`Edit ${customer.name}`}
                >
                  <Settings2 size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!customers.length && <EmptyRows label="Your customer directory is ready when you are." />}
    </div>
  );
}

function EmptyRows({ label }: { label: string }) {
  return (
    <div className="px-6 py-10 text-center text-xs text-muted-foreground">
      <p>{label}</p>
    </div>
  );
}

function CataloguePanel({
  items,
  currency,
  canManage,
  query,
  onQueryChange,
  onCreate,
  onEdit,
  onToggle,
}: {
  items: CatalogueItem[];
  currency: string;
  canManage: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onCreate: () => void;
  onEdit: (item: CatalogueItem) => void;
  onToggle: (item: CatalogueItem) => void;
}) {
  return (
    <>
      <PageHeader
        eyebrow="Sales & Catalogue"
        title="Products & Services"
        description="Maintain your reusable commercial catalogue for fast, accurate invoicing."
        actions={
          canManage ? (
            <button type="button" className="primary-button" onClick={onCreate}>
              <Plus size={16} /> Add item
            </button>
          ) : undefined
        }
      />
      <div className="mb-4 flex items-center gap-2.5">
        <label className="relative flex-1 min-w-[220px] sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Search catalogue"
            placeholder="Search catalogue"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[var(--jt-teal)] focus:outline-none"
          />
        </label>
      </div>
      <div className="panel overflow-hidden">
        <div className="invoice-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ITEM</th>
                <th>DESCRIPTION</th>
                <th className="amount-col">UNIT PRICE · {currency}</th>
                <th>STATUS</th>
                <th className="catalogue-actions-heading">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong className="text-foreground">{item.name}</strong>
                  </td>
                  <td className="max-w-xs truncate text-muted-foreground">
                    {item.description || '—'}
                  </td>
                  <td className="amount-col">
                    <strong>{moneyWithCurrency(item.unitPrice, currency)}</strong>
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="catalogue-actions">
                    {canManage && (
                      <>
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => onEdit(item)}
                          aria-label={`Edit ${item.name}`}
                        >
                          <FileText size={15} />
                        </button>
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => onToggle(item)}
                          aria-label={`${item.status === 'active' ? 'Archive' : 'Reactivate'} ${item.name}`}
                        >
                          <X size={15} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && (
            <EmptyRows
              label={
                query
                  ? 'No catalogue items match your search.'
                  : 'Add products and services to reuse their pricing on future invoices.'
              }
            />
          )}
        </div>
      </div>
    </>
  );
}

function ExpensesView({
  expenses,
  currency,
  canCreate,
  onCreateExpense,
}: {
  expenses: Data['expenses'];
  currency: string;
  canCreate: boolean;
  onCreateExpense: () => void;
}) {
  return (
    <>
      <PageHeader
        eyebrow="Finance · Expenditure"
        title="Expenses"
        description="Track outgoing supplier payments and operating costs separately from customer receipts."
        actions={
          canCreate ? (
            <button type="button" className="primary-button" onClick={onCreateExpense}>
              <Plus size={16} /> Record expense
            </button>
          ) : undefined
        }
      />
      <div className="panel overflow-hidden">
        <div className="invoice-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>CATEGORY</th>
                <th>PAYEE</th>
                <th>PAID ON</th>
                <th>METHOD</th>
                <th className="amount-col">AMOUNT · {currency}</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id}>
                  <td className="font-semibold text-foreground">{expense.category}</td>
                  <td>{expense.payee}</td>
                  <td className="tabular-nums text-muted-foreground">{expense.paidAt}</td>
                  <td>{expense.method}</td>
                  <td className="amount-col">
                    <strong>{moneyWithCurrency(expense.amount, currency)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!expenses.length && <EmptyRows label="No expenses have been recorded yet." />}
        </div>
      </div>
    </>
  );
}

function ReportsView({ data, currency }: { data: Data; currency: string }) {
  const [reportDays, setReportDays] = useState<'30' | '90' | '365' | 'all'>('all');
  const [reportData, setReportData] = useState<Awaited<ReturnType<typeof getFinancialReport>> | null>(
    null,
  );
  const [reportError, setReportError] = useState('');
  const [reportLoading, setReportLoading] = useState(false);

  async function loadReport(period: '30' | '90' | '365' | 'all') {
    setReportDays(period);
    setReportLoading(true);
    setReportError('');
    try {
      setReportData(await getFinancialReport(period));
    } catch (cause) {
      setReportError(cause instanceof Error ? cause.message : 'Could not load report.');
    } finally {
      setReportLoading(false);
    }
  }

  async function exportReport() {
    setReportLoading(true);
    setReportError('');
    try {
      const result = reportData || (await getFinancialReport(reportDays));
      setReportData(result);
      const rows: (string | number | null)[][] = [
        [
          'Record type',
          'Document',
          'Customer or payee',
          'Date',
          'Status or method',
          'Reference',
          `Amount ${currency}`,
          `Paid ${currency}`,
          `Outstanding ${currency}`,
        ],
        ...result.invoices.map((item) => [
          'Invoice',
          item.number,
          item.customer,
          item.date,
          item.status,
          '',
          item.total,
          item.paid,
          (Number(item.total) - Number(item.paid)).toFixed(2),
        ]),
        ...result.payments.map((item) => [
          'Receipt',
          item.receipt,
          item.customer,
          item.date,
          item.method,
          item.reference,
          item.amount,
          '',
          '',
        ]),
        ...result.expenses.map((item) => [
          'Expense',
          item.category,
          item.payee,
          item.date,
          item.method,
          '',
          item.amount,
          '',
          '',
        ]),
      ];
      const csv = rows
        .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
        .join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `jithub-teq-financial-report-${reportDays}-days.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (cause) {
      setReportError(cause instanceof Error ? cause.message : 'Could not export report.');
    } finally {
      setReportLoading(false);
    }
  }

  const reportInvoices = reportData
    ? reportData.invoices.map((item) => ({
        number: item.number,
        customer: item.customer,
        status: item.status,
        issueDate: item.date,
        total: item.total,
      }))
    : data.invoices;

  return (
    <>
      <PageHeader
        eyebrow="Reports & Analytics"
        title="Financial Statements & Ledger Export"
        description="Verified period summaries of invoiced billing, collected receipts, and outstanding receivables."
        actions={
          <div className="flex items-center gap-2">
            <select
              aria-label="Reporting period"
              value={reportDays}
              onChange={(event) =>
                void loadReport(event.target.value as '30' | '90' | '365' | 'all')
              }
              className="h-9 rounded-md border border-border bg-card px-3 text-xs text-foreground focus:border-[var(--jt-teal)] focus:outline-none"
            >
              <option value="all">All time</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="365">Last 12 months</option>
            </select>
            <button
              type="button"
              className="button-secondary"
              onClick={() => void exportReport()}
              disabled={reportLoading}
            >
              <Download size={15} />
              {reportLoading ? 'Preparing…' : 'Export CSV'}
            </button>
          </div>
        }
      />
      {reportError && <p className="mb-4 text-xs text-[var(--jt-danger-fg)]">{reportError}</p>}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Total Invoiced"
          value={moneyWithCurrency(reportData?.invoiced ?? data.summary?.invoiced ?? 0, currency)}
          note={reportData?.summary?.startDate ? `Since ${reportData.summary.startDate}` : 'All time'}
          tone="primary"
          icon={<FileText className="h-4 w-4" />}
        />
        <MetricCard
          label="Payments Received"
          value={moneyWithCurrency(reportData?.received ?? data.summary?.received ?? 0, currency)}
          note="Confirmed receipts"
          tone="success"
          icon={<ArrowDownLeft className="h-4 w-4" />}
        />
        <MetricCard
          label="Outstanding Balance"
          value={moneyWithCurrency(reportData?.outstanding ?? data.summary?.outstanding ?? 0, currency)}
          note="Net open receivables"
          tone="warning"
          icon={<WalletCards className="h-4 w-4" />}
        />
      </div>
      <div className="panel overflow-hidden">
        <div className="invoice-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>INVOICE</th>
                <th>CUSTOMER</th>
                <th>STATUS</th>
                <th>ISSUED</th>
                <th className="amount-col">TOTAL · {currency}</th>
              </tr>
            </thead>
            <tbody>
              {reportInvoices.map((inv) => (
                <tr key={inv.number}>
                  <td>
                    <strong className="invoice-number">{inv.number}</strong>
                  </td>
                  <td>{inv.customer}</td>
                  <td>
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="tabular-nums text-muted-foreground">{inv.issueDate}</td>
                  <td className="amount-col">
                    <strong>{moneyWithCurrency(inv.total, currency)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!reportInvoices.length && <EmptyRows label="No invoices recorded for this period." />}
        </div>
      </div>
    </>
  );
}

function NotificationsView({
  invoices,
  refunds,
  currency,
  onOpenSection,
}: {
  invoices: Data['invoices'];
  refunds: Data['refunds'];
  currency: string;
  onOpenSection: (s: DashboardSection) => void;
}) {
  const overdue = invoices.filter((i) => i.status === 'overdue');
  const pendingRefunds = refunds.filter((r) => r.status === 'pending');

  return (
    <>
      <PageHeader
        eyebrow="Operations Center"
        title="Notifications & Alerts"
        description="Live operational alerts generated from overdue invoices and pending financial approvals."
      />
      {overdue.length === 0 && pendingRefunds.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No pending alerts"
          description="Overdue receivables and pending refund approvals will surface here automatically."
        />
      ) : (
        <div className="space-y-3">
          {overdue.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jt-danger-fg)]" />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Overdue Invoice {inv.number} · {inv.customer}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    Balance {moneyWithCurrency(Number(inv.total) - Number(inv.amountPaid), currency)} ·
                    Due {inv.dueDate}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="button-secondary"
                onClick={() => onOpenSection('Invoices')}
              >
                Review Invoice
              </button>
            </div>
          ))}
          {pendingRefunds.map((ref) => (
            <div
              key={ref.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4"
            >
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Pending Refund Approval · {moneyWithCurrency(ref.amount, currency)}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">{ref.reason}</div>
              </div>
              <button
                type="button"
                className="button-secondary"
                onClick={() => onOpenSection('Refunds')}
              >
                Open Refunds
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function UsersView({
  businessId,
  members,
  loading,
  canManage,
  inviteFormOpen,
  setInviteFormOpen,
  inviteForm,
  setInviteForm,
  onRefresh,
  onToast,
  onError,
}: {
  businessId?: string;
  members: any[];
  loading: boolean;
  canManage: boolean;
  inviteFormOpen: boolean;
  setInviteFormOpen: (v: boolean) => void;
  inviteForm: { email: string; role: BusinessRole };
  setInviteForm: (v: { email: string; role: BusinessRole }) => void;
  onRefresh: () => Promise<void>;
  onToast: (m: string) => void;
  onError: (e: string) => void;
}) {
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Team & Access Control"
        description="Manage member roles, invitations, and least-privilege business permissions."
        actions={
          <div className="flex gap-2">
            {businessId && (
              <Link href={`/business/members/${businessId}`} className="button-secondary">
                Dedicated Member View
              </Link>
            )}
            {canManage && (
              <button
                type="button"
                className="primary-button"
                onClick={() => setInviteFormOpen(!inviteFormOpen)}
              >
                <Plus size={15} /> Invite Member
              </button>
            )}
          </div>
        }
      />

      {inviteFormOpen && businessId && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await inviteMember({
                businessId,
                email: inviteForm.email,
                role: inviteForm.role,
              });
              setInviteForm({ email: '', role: 'cashier' });
              setInviteFormOpen(false);
              onToast('Member invitation created.');
              await onRefresh();
            } catch (err) {
              onError(readableError(err));
            }
          }}
          className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-3"
        >
          <input
            type="email"
            required
            placeholder="colleague@company.com"
            value={inviteForm.email}
            onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
            className="h-9 rounded-md border border-border bg-background px-3 text-xs"
          />
          <select
            value={inviteForm.role}
            onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as BusinessRole })}
            className="h-9 rounded-md border border-border bg-background px-3 text-xs"
          >
            <option value="administrator">Administrator</option>
            <option value="finance_manager">Finance Manager</option>
            <option value="accountant">Accountant</option>
            <option value="sales_officer">Sales Officer</option>
            <option value="cashier">Cashier</option>
            <option value="viewer">Viewer</option>
          </select>
          <button type="submit" className="primary-button">
            Send Invite
          </button>
        </form>
      )}

      <div className="panel overflow-hidden">
        <div className="invoice-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>MEMBER</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th className="text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="font-semibold text-foreground">{m.userName || 'Pending User'}</td>
                  <td className="text-muted-foreground">{m.userEmail || m.invitedEmail}</td>
                  <td>
                    {canManage && businessId && m.userId ? (
                      <select
                        value={m.role}
                        disabled={m.role === 'owner'}
                        onChange={async (e) => {
                          if (!m.userId) return;
                          try {
                            await updateMembershipRole({
                              businessId,
                              userId: m.userId,
                              role: e.target.value as BusinessRole,
                            });
                            onToast('Member role updated.');
                            await onRefresh();
                          } catch (err) {
                            onError(readableError(err));
                          }
                        }}
                        className="h-8 rounded border border-border bg-background px-2 text-xs"
                      >
                        <option value="owner">Owner</option>
                        <option value="administrator">Administrator</option>
                        <option value="finance_manager">Finance Manager</option>
                        <option value="accountant">Accountant</option>
                        <option value="sales_officer">Sales Officer</option>
                        <option value="cashier">Cashier</option>
                        <option value="viewer">Viewer</option>
                      </select>
                    ) : (
                      <span>{m.role}</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="text-right">
                    {canManage && businessId && m.userId && m.role !== 'owner' && (
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="button-secondary min-h-[28px] px-2 text-xs"
                          onClick={async () => {
                            if (!m.userId) return;
                            try {
                              await suspendMembership({ businessId, userId: m.userId });
                              onToast('Membership status updated.');
                              await onRefresh();
                            } catch (err) {
                              onError(readableError(err));
                            }
                          }}
                        >
                          Suspend
                        </button>
                        <button
                          type="button"
                          className="button-secondary min-h-[28px] px-2 text-xs text-[var(--jt-danger-fg)]"
                          onClick={async () => {
                            if (!m.userId) return;
                            try {
                              await removeMembership({ businessId, userId: m.userId });
                              onToast('Member removed.');
                              await onRefresh();
                            } catch (err) {
                              onError(readableError(err));
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !members.length && (
            <EmptyRows label="No additional team members have been added yet." />
          )}
        </div>
      </div>
    </>
  );
}

function AuditView({ auditTrail }: { auditTrail: Data['auditTrail'] }) {
  return (
    <>
      <PageHeader
        eyebrow="Governance & Compliance"
        title="Audit Trail"
        description="Chronological record of business transactions, document approvals, and configuration changes."
      />
      <div className="panel overflow-hidden">
        <div className="invoice-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ACTION</th>
                <th>ENTITY TYPE</th>
                <th>RECORD ID</th>
                <th className="text-right">TIMESTAMP</th>
              </tr>
            </thead>
            <tbody>
              {auditTrail.map((entry) => (
                <tr key={entry.id}>
                  <td className="font-semibold text-foreground">{entry.action}</td>
                  <td>
                    <StatusBadge status="info" label={entry.entityType} />
                  </td>
                  <td className="font-mono text-xs text-muted-foreground">{entry.entityId}</td>
                  <td className="text-right tabular-nums text-muted-foreground">
                    {formatDate(entry.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!auditTrail.length && <EmptyRows label="No audit events recorded yet." />}
        </div>
      </div>
    </>
  );
}

function BusinessSettingsPanel({
  business,
  editing,
  onEdit,
  onCancel,
  onSave,
  busy,
}: {
  business: Data['business'] | undefined;
  editing: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    currency: string;
    receiptPrefix: string;
    invoicePrefix: string;
  } | null;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  busy: boolean;
}) {
  const [logoUrl, setLogoUrl] = useState<string | null>(business?.logoUrl || null);
  const [logoUploading, setLogoUploading] = useState(false);

  async function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return;
    setLogoUploading(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const res = await fetch('/api/upload/logo', { method: 'POST', body: formData });
      if (res.ok) {
        const d = await res.json();
        setLogoUrl(d.logoUrl);
      }
    } finally {
      setLogoUploading(false);
    }
  }

  const values = editing ?? {
    name: business?.name || '',
    email: business?.email || '',
    phone: business?.phone || '',
    address: business?.address || '',
    city: business?.city || '',
    country: business?.country || 'Uganda',
    currency: business?.currency || 'UGX',
    receiptPrefix: business?.receiptPrefix || 'RCP',
    invoicePrefix: business?.invoicePrefix || 'INV',
  };

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Organisation Settings"
        description="Configure legal profile, document numbering prefixes, currency, and brand logo."
        actions={
          editing ? (
            <button type="button" className="button-secondary" onClick={onCancel}>
              <X size={15} /> Cancel
            </button>
          ) : (
            <button type="button" className="primary-button" onClick={onEdit}>
              <Settings2 size={15} /> Edit profile
            </button>
          )
        }
      />

      <div className="panel p-6">
        {editing && (
          <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-border pb-5">
            <label className="text-xs font-semibold text-foreground">
              Organisation Logo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoUpload}
                disabled={logoUploading}
                className="mt-1.5 block text-xs"
              />
            </label>
            {logoUrl && (
              <div className="flex items-center gap-3">
                <img src={logoUrl} alt="Business logo" className="h-12 w-auto rounded border border-border" />
                <button type="button" className="button-secondary" onClick={() => setLogoUrl(null)}>
                  Remove
                </button>
              </div>
            )}
          </div>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
          className="modal-form"
        >
          <div className="form-two">
            <label>
              Business name
              <input name="name" defaultValue={values.name} required disabled={!editing} />
            </label>
            <label>
              Legal name
              <input name="legalName" defaultValue={business?.legalName || ''} disabled={!editing} />
            </label>
          </div>
          <div className="form-two">
            <label>
              Email
              <input name="email" type="email" defaultValue={values.email} disabled={!editing} />
            </label>
            <label>
              Phone
              <input name="phone" defaultValue={values.phone} disabled={!editing} />
            </label>
          </div>
          <div className="form-two">
            <label>
              Address
              <input name="address" defaultValue={values.address} disabled={!editing} />
            </label>
            <label>
              City
              <input name="city" defaultValue={values.city} disabled={!editing} />
            </label>
          </div>
          <div className="form-two">
            <label>
              Country
              <input name="country" defaultValue={values.country} disabled={!editing} />
            </label>
            <label>
              Currency
              <input name="currency" defaultValue={values.currency} disabled={!editing} />
            </label>
          </div>
          <div className="form-two">
            <label>
              Receipt prefix
              <input
                name="receiptPrefix"
                defaultValue={values.receiptPrefix}
                maxLength={10}
                disabled={!editing}
              />
            </label>
            <label>
              Invoice prefix
              <input
                name="invoicePrefix"
                defaultValue={values.invoicePrefix}
                maxLength={10}
                disabled={!editing}
              />
            </label>
          </div>
          {editing && (
            <div className="modal-actions">
              <button className="button-secondary" type="button" onClick={onCancel}>
                Cancel
              </button>
              <button className="primary-button" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          )}
        </form>
      </div>
    </>
  );
}

function RefundsPanel({
  refunds,
  currency,
  canCreate,
  canApprove,
  onRequestRefund,
  onDecideRefund,
  onCompleteRefund,
  busy,
}: {
  refunds: Data['refunds'];
  currency: string;
  canCreate: boolean;
  canApprove: boolean;
  onRequestRefund: (
    amount: string,
    reason: string,
    method: string,
    reference: string,
    paymentId: string,
  ) => void;
  onDecideRefund: (refundId: string, approve: boolean) => void;
  onCompleteRefund: (refundId: string) => void;
  busy: boolean;
}) {
  const [refundForm, setRefundForm] = useState<{
    paymentId: string;
    amount: string;
    reason: string;
    method: string;
    reference: string;
  } | null>(null);

  const pendingCount = refunds.filter((r) => r.status === 'pending').length;
  const approvedCount = refunds.filter((r) => r.status === 'approved').length;

  return (
    <>
      <PageHeader
        eyebrow="Finance · Reversals"
        title="Refund Management"
        description="Structured two-step refund authorization and payout completion."
        actions={
          canCreate ? (
            <button
              type="button"
              className="primary-button"
              onClick={() =>
                setRefundForm(
                  refundForm
                    ? null
                    : { paymentId: '', amount: '', reason: '', method: 'Mobile Money', reference: '' },
                )
              }
            >
              {refundForm ? 'Close form' : <><Plus size={15} /> Request refund</>}
            </button>
          ) : undefined
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 panel overflow-hidden">
          {refundForm && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                onRequestRefund(
                  refundForm.amount,
                  refundForm.reason,
                  refundForm.method,
                  refundForm.reference,
                  refundForm.paymentId,
                );
                setRefundForm(null);
              }}
              className="modal-form border-b border-border p-5"
            >
              <div className="form-two">
                <label>
                  Payment ID
                  <input
                    value={refundForm.paymentId}
                    onChange={(e) => setRefundForm({ ...refundForm, paymentId: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Amount · {currency}
                  <input
                    value={refundForm.amount}
                    onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
                    inputMode="decimal"
                    required
                  />
                </label>
              </div>
              <label>
                Reason
                <input
                  value={refundForm.reason}
                  onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                  required
                  minLength={2}
                />
              </label>
              <div className="form-two">
                <label>
                  Method
                  <select
                    value={refundForm.method}
                    onChange={(e) => setRefundForm({ ...refundForm, method: e.target.value })}
                    required
                  >
                    <option>Cash</option>
                    <option>Bank transfer</option>
                    <option>Mobile Money</option>
                    <option>Card</option>
                    <option>Cheque</option>
                    <option>Other</option>
                  </select>
                </label>
                <label>
                  Reference
                  <input
                    value={refundForm.reference}
                    onChange={(e) => setRefundForm({ ...refundForm, reference: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-actions">
                <button className="button-secondary" type="button" onClick={() => setRefundForm(null)}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={busy}>
                  {busy ? 'Requesting…' : 'Request refund'}
                </button>
              </div>
            </form>
          )}
          <div className="invoice-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>REFUND ID</th>
                  <th>AMOUNT · {currency}</th>
                  <th>REASON</th>
                  <th>METHOD</th>
                  <th>STATUS</th>
                  <th className="text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((refund) => (
                  <tr key={refund.id}>
                    <td>
                      <strong className="invoice-number">{refund.id.slice(0, 8)}</strong>
                    </td>
                    <td className="amount-col">
                      <strong>{moneyWithCurrency(refund.amount, currency)}</strong>
                    </td>
                    <td className="max-w-[160px] truncate">{refund.reason || '—'}</td>
                    <td className="max-w-[120px] truncate">{refund.method || '—'}</td>
                    <td>
                      <StatusBadge status={refund.status} />
                    </td>
                    <td className="text-right">
                      {refund.status === 'pending' && canApprove ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            className="primary-button min-h-[28px] px-2.5 text-xs"
                            onClick={() => onDecideRefund(refund.id, true)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="button-secondary min-h-[28px] px-2.5 text-xs text-[var(--jt-danger-fg)]"
                            onClick={() => onDecideRefund(refund.id, false)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : refund.status === 'approved' && canApprove ? (
                        <button
                          type="button"
                          className="primary-button min-h-[28px] px-2.5 text-xs"
                          onClick={() => onCompleteRefund(refund.id)}
                        >
                          Complete
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!refunds.length && <EmptyRows label="No refund requests have been made." />}
          </div>
        </div>

        <div className="panel p-5">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Refund Governance Flow</h3>
          <ApprovalTimeline
            steps={[
              {
                label: '1. Request Logged',
                description: 'Cashier or accountant submits refund against verified payment.',
                state: refunds.length > 0 ? 'completed' : 'current',
              },
              {
                label: '2. Finance Authorization',
                description: `${pendingCount} request(s) awaiting approval.`,
                state: pendingCount > 0 ? 'current' : approvedCount > 0 ? 'completed' : 'upcoming',
              },
              {
                label: '3. Payout Completed',
                description: 'Funds disbursed and ledger entry finalized.',
                state: refunds.some((r) => r.status === 'completed') ? 'completed' : 'upcoming',
              },
            ]}
          />
        </div>
      </div>
    </>
  );
}

/* ================================================================== */
/* Native <dialog> ReceiptViewer (strict test contract)               */
/* ================================================================== */
function ReceiptDialog({
  receipt,
  business,
  onClose,
  onDownloadPdf,
  onDownloadThermal,
}: {
  receipt: Data['receipts'][number];
  business: Data['business'] | undefined;
  onClose: () => void;
  onDownloadPdf: () => void;
  onDownloadThermal: (width: 58 | 80) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };
    dialog.addEventListener('cancel', handleCancel);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  const cur = business?.currency || 'UGX';

  return (
    <dialog
      ref={dialogRef}
      className="receipt-dialog"
      aria-labelledby="receipt-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal-card receipt-modal">
        <div className="receipt-toolbar">
          <span className="panel-eyebrow">PAYMENT CONFIRMATION</span>
          <div>
            <button type="button" className="button-secondary" onClick={() => window.print()}>
              <Download size={14} /> Print
            </button>
            <button type="button" className="button-secondary" onClick={onDownloadPdf}>
              <Download size={14} /> PDF
            </button>
            <button type="button" className="button-secondary" onClick={() => onDownloadThermal(58)}>
              58mm
            </button>
            <button type="button" className="button-secondary" onClick={() => onDownloadThermal(80)}>
              80mm
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label="Close receipt"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <article className="receipt-document">
          <div className="receipt-brand">
            <span className="brand-mark">J</span>
            <div>
              <strong>{business?.name || 'JITHUB-TEQ'}</strong>
              <small>Intelligent Business Management</small>
            </div>
          </div>
          <div className="receipt-title">
            <span>OFFICIAL RECEIPT</span>
            <h2 id="receipt-title">{receipt.number}</h2>
            <StatusBadge
              status={receipt.status || 'issued'}
              label={receipt.status === 'voided' ? 'Voided' : 'Payment confirmed'}
            />
          </div>
          <div className="receipt-amount">
            <small>AMOUNT RECEIVED</small>
            <strong>{moneyWithCurrency(receipt.amount, cur)}</strong>
          </div>
          <dl className="receipt-details">
            <div>
              <dt>Received from</dt>
              <dd>{receipt.customer}</dd>
            </div>
            <div>
              <dt>Payment date</dt>
              <dd>{formatReceiptDate(receipt.paidAt)}</dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>{receipt.method}</dd>
            </div>
            <div>
              <dt>Payment reference</dt>
              <dd>{receipt.reference || 'Not provided'}</dd>
            </div>
          </dl>
          <p className="receipt-thanks">Thank you for your payment.</p>
          <div className="receipt-foot">
            {business?.name || 'JITHUB-TEQ LTD'} <span>·</span> {business?.city || 'Kampala'},{' '}
            {business?.country || 'UGANDA'} <span>·</span> {cur}
          </div>
        </article>
      </section>
    </dialog>
  );
}
