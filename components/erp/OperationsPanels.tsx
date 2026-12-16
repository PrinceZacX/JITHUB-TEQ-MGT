'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileSpreadsheet,
  Package,
  Plus,
  RefreshCcw,
  RotateCcw,
  Send,
  ShoppingCart,
  Warehouse,
  X,
} from 'lucide-react';
import {
  acceptQuotation,
  cancelCreditNote,
  cancelSalesOrder,
  confirmSalesOrder,
  convertQuotationToSalesOrder,
  createCreditNote,
  createItem,
  createPurchaseReturn,
  createQuotation,
  createValuationGroup,
  createWarehouse,
  getInventoryValuation,
  issueCreditNote,
  listCreditNotes,
  listItems,
  listPurchaseOrders,
  listPurchaseReturns,
  listQuotations,
  listSalesOrders,
  listStockLevels,
  listStockReservations,
  listSuppliers,
  listValuationGroups,
  listWarehouses,
  releaseStockReservation,
  sendQuotation,
} from '@/app/actions/finance';
import { roleHasPermission, type BusinessRole } from '@/lib/permissions';
import { ConfirmDialog } from './ConfirmDialog';
import { DataTable, type DataColumn } from './DataTable';
import { PageHeader, type DashboardSection } from './ErpShell';
import { MetricCard } from './MetricCard';
import { StatusBadge } from './StatusBadge';

function formatMoney(amount: number | string, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'UGX',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function formatDate(d: string | Date | null | undefined) {
  if (!d) return '—';
  const parsed = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(parsed.getTime())) return String(d);
  return parsed.toISOString().slice(0, 10);
}

/* ================================================================== */
/* My Workspace Panel                                                 */
/* ================================================================== */
export function MyWorkspacePanel({
  userName,
  role,
  businessName,
  currency,
  invoices,
  refunds,
  auditTrail,
  onNavigateSection,
}: {
  userName: string;
  role: BusinessRole | 'platform_owner';
  businessName: string;
  currency: string;
  invoices: Array<{ id: string; number: string; customer: string; status: string; total: string; dueDate: string | null }>;
  refunds: Array<{ id: string; amount: string; reason: string | null; status: string }>;
  auditTrail: Array<{ id: string; action: string; entityType: string; createdAt: Date | string }>;
  onNavigateSection: (s: DashboardSection) => void;
}) {
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  const overdue = invoices.filter((i) => i.status === 'overdue');
  const drafts = invoices.filter((i) => i.status === 'draft');
  const pendingRefunds = refunds.filter((r) => r.status === 'pending');

  return (
    <div>
      <PageHeader
        eyebrow={`My Workspace · ${businessName}`}
        title={`Welcome back, ${userName.split(' ')[0]}`}
        description="Your operational action queue, pending authorizations, and recent tenant activity."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Overdue Receivables"
          value={overdue.length}
          note={overdue.length > 0 ? 'Requires follow-up' : 'All accounts current'}
          tone={overdue.length > 0 ? 'danger' : 'success'}
          icon={<AlertTriangle className="h-4 w-4" />}
          onClick={() => onNavigateSection('Invoices')}
          actionLabel="Open Invoices"
        />
        <MetricCard
          label="Draft Invoices"
          value={drafts.length}
          note="Ready for review & issuance"
          tone="neutral"
          icon={<FileCheck2 className="h-4 w-4" />}
          onClick={() => onNavigateSection('Invoices')}
          actionLabel="Review Drafts"
        />
        <MetricCard
          label="Pending Refunds"
          value={pendingRefunds.length}
          note={roleHasPermission(effectiveRole, 'refund.approve') ? 'Awaiting approval' : 'Finance queue'}
          tone={pendingRefunds.length > 0 ? 'warning' : 'success'}
          icon={<RefreshCcw className="h-4 w-4" />}
          onClick={() => onNavigateSection('Refunds')}
          actionLabel="View Refunds"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Priority Action Queue</h2>
            <span className="text-xs text-muted-foreground">{overdue.length + drafts.length + pendingRefunds.length} items</span>
          </div>
          {overdue.length === 0 && drafts.length === 0 && pendingRefunds.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              You have no pending approvals or overdue receivables at the moment.
            </div>
          ) : (
            <ul className="divide-y divide-border/70 text-xs">
              {overdue.slice(0, 4).map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="font-semibold text-foreground">
                      {inv.number} · {inv.customer}
                    </div>
                    <div className="text-muted-foreground">
                      Overdue invoice · {formatMoney(inv.total, currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('Invoices')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                  >
                    Follow up <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
              {pendingRefunds.slice(0, 3).map((ref) => (
                <li key={ref.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="font-semibold text-foreground">
                      Refund Request · {formatMoney(ref.amount, currency)}
                    </div>
                    <div className="text-muted-foreground">{ref.reason}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('Refunds')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                  >
                    Review <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Recent Activity</h2>
            {roleHasPermission(effectiveRole, 'audit.read') && (
              <button
                type="button"
                onClick={() => onNavigateSection('Audit')}
                className="text-xs font-semibold text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
              >
                Full audit log
              </button>
            )}
          </div>
          {auditTrail.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No recorded audit events yet.
            </div>
          ) : (
            <ul className="divide-y divide-border/70 text-xs">
              {auditTrail.slice(0, 6).map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <div className="font-medium text-foreground">{entry.action}</div>
                    <div className="text-[11px] text-muted-foreground">{entry.entityType}</div>
                  </div>
                  <span className="tabular-nums text-[11px] text-muted-foreground">
                    {formatDate(entry.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Quotations Panel                                                   */
/* ================================================================== */
interface QuotationRow {
  id: string;
  number: string;
  status: string;
  validUntil: string;
  total: string;
  currency: string;
  customerName: string;
  createdAt: Date | string;
}

export function QuotationsPanel({
  currency,
  customers,
  role,
  onToast,
}: {
  currency: string;
  customers: Array<{ id: string; name: string }>;
  role: BusinessRole | 'platform_owner';
  onToast: (msg: string) => void;
}) {
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  const canCreate = roleHasPermission(effectiveRole, 'quotation.create');
  const canSend = roleHasPermission(effectiveRole, 'quotation.send');
  const canAccept = roleHasPermission(effectiveRole, 'quotation.accept');
  const canConvert = roleHasPermission(effectiveRole, 'sales_order.create');

  const [rows, setRows] = useState<QuotationRow[]>([]);
  const [itemsList, setItemsList] = useState<Array<{ id: string; name: string; sku: string; unitPrice: string }>>([]);
  const [warehouses, setWarehouses] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [convertTarget, setConvertTarget] = useState<QuotationRow | null>(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [validUntil, setValidUntil] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  );
  const [itemId, setItemId] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');
  const [taxRate, setTaxRate] = useState('0');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [qRows, itRows, whRows] = await Promise.all([
        listQuotations(statusFilter ? { status: statusFilter } : undefined),
        listItems().catch(() => []),
        listWarehouses().catch(() => []),
      ]);
      setRows(qRows);
      setItemsList(itRows);
      setWarehouses(whRows);
      if (!itemId && itRows[0]) {
        setItemId(itRows[0].id);
        setDescription(itRows[0].name);
        setUnitPrice(String(itRows[0].unitPrice || '0'));
      }
      if (!selectedWarehouseId && whRows[0]) {
        setSelectedWarehouseId(whRows[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quotations.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, itemId, selectedWarehouseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !itemId) {
      onToast('Select a customer and inventory item to create a quotation.');
      return;
    }
    setSubmitting(true);
    try {
      await createQuotation({
        customerId,
        validUntil,
        lines: [
          {
            itemId,
            description: description || 'Quoted item',
            quantity,
            unitPrice,
            taxRate,
          },
        ],
      });
      setModalOpen(false);
      onToast('Quotation created successfully.');
      await load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not create quotation.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<QuotationRow>[] = [
    {
      id: 'number',
      header: 'Quotation #',
      sortable: true,
      sortValue: (r) => r.number,
      cell: (r) => <span className="font-mono font-semibold text-foreground">{r.number}</span>,
    },
    {
      id: 'customer',
      header: 'Customer',
      sortable: true,
      sortValue: (r) => r.customerName,
      cell: (r) => <span className="font-medium text-foreground">{r.customerName}</span>,
    },
    {
      id: 'validUntil',
      header: 'Valid Until',
      sortable: true,
      sortValue: (r) => r.validUntil,
      cell: (r) => <span className="tabular-nums text-muted-foreground">{r.validUntil}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      id: 'total',
      header: 'Total',
      align: 'right',
      sortable: true,
      sortValue: (r) => Number(r.total),
      cell: (r) => (
        <span className="font-semibold text-foreground">
          {formatMoney(r.total, r.currency || currency)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (r) => (
        <div className="flex justify-end gap-1.5">
          {r.status === 'draft' && canSend && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await sendQuotation({ quotationId: r.id });
                  onToast(`Quotation ${r.number} sent.`);
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Failed to send quotation.');
                }
              }}
              className="button-secondary min-h-[30px] px-2.5 text-xs"
            >
              <Send className="h-3 w-3" /> Send
            </button>
          )}
          {r.status === 'sent' && canAccept && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await acceptQuotation({ quotationId: r.id });
                  onToast(`Quotation ${r.number} marked accepted.`);
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Failed to accept quotation.');
                }
              }}
              className="button-secondary min-h-[30px] px-2.5 text-xs"
            >
              <CheckCircle2 className="h-3 w-3" /> Accept
            </button>
          )}
          {r.status === 'accepted' && canConvert && (
            <button
              type="button"
              onClick={() => setConvertTarget(r)}
              className="primary-button min-h-[30px] px-2.5 text-xs"
            >
              <ShoppingCart className="h-3 w-3" /> Convert to Order
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Sales & CRM"
        title="Quotations"
        description="Prepare commercial quotes, dispatch proposals to customers, and convert accepted quotes into stock-reserved sales orders."
        actions={
          canCreate ? (
            <button type="button" className="primary-button" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> New Quotation
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={load}
        searchPlaceholder="Search quotations by number or customer..."
        exportFilename="jithub-quotations"
        filters={[
          {
            id: 'status',
            label: 'Filter by status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All statuses', value: '' },
              { label: 'Draft', value: 'draft' },
              { label: 'Sent', value: 'sent' },
              { label: 'Accepted', value: 'accepted' },
              { label: 'Converted', value: 'converted' },
            ],
          },
        ]}
        emptyTitle="No quotations yet"
        emptyDescription="Create a quotation for a customer using your active inventory items."
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Sales Proposal</span>
                <h2>New Quotation</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form className="modal-form" onSubmit={handleCreate}>
              <label>
                Customer
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                  <option value="">Select customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Inventory Item
                <select
                  value={itemId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setItemId(nextId);
                    const found = itemsList.find((it) => it.id === nextId);
                    if (found) {
                      setDescription(found.name);
                      setUnitPrice(String(found.unitPrice || '0'));
                    }
                  }}
                  required
                >
                  <option value="">Select inventory item...</option>
                  {itemsList.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.sku} · {it.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Line Description
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </label>
              <div className="form-three">
                <label>
                  Qty
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Unit Price ({currency})
                  <input
                    type="text"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Tax Rate (%)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    required
                  />
                </label>
              </div>
              <label>
                Valid Until
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  required
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {convertTarget && (
        <div className="modal-backdrop" onClick={() => setConvertTarget(null)}>
          <div className="modal-card max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Convert Quotation</span>
                <h2>Create Sales Order from {convertTarget.number}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setConvertTarget(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              className="modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!selectedWarehouseId) {
                  onToast('Please select a fulfillment warehouse.');
                  return;
                }
                setSubmitting(true);
                try {
                  const res = await convertQuotationToSalesOrder({
                    quotationId: convertTarget.id,
                    warehouseId: selectedWarehouseId,
                  });
                  setConvertTarget(null);
                  onToast(`Sales order ${res.number} created and stock reserved.`);
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Conversion failed.');
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              <label>
                Fulfillment Warehouse
                <select
                  value={selectedWarehouseId}
                  onChange={(e) => setSelectedWarehouseId(e.target.value)}
                  required
                >
                  <option value="">Select warehouse...</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setConvertTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Converting...' : 'Convert to Sales Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Sales Orders Panel                                                 */
/* ================================================================== */
interface SalesOrderRow {
  id: string;
  number: string;
  status: string;
  orderDate: string;
  expectedDate: string | null;
  total: string;
  currency: string;
  customerName: string;
  warehouseName: string;
}

export function SalesOrdersPanel({
  currency,
  role,
  onToast,
}: {
  currency: string;
  role: BusinessRole | 'platform_owner';
  onToast: (msg: string) => void;
}) {
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  const canConfirm = roleHasPermission(effectiveRole, 'sales_order.confirm');
  const canCancel = roleHasPermission(effectiveRole, 'sales_order.cancel');

  const [rows, setRows] = useState<SalesOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState<SalesOrderRow | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listSalesOrders(statusFilter ? { status: statusFilter } : undefined);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sales orders.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const columns: DataColumn<SalesOrderRow>[] = [
    {
      id: 'number',
      header: 'Order #',
      sortable: true,
      sortValue: (r) => r.number,
      cell: (r) => <span className="font-mono font-semibold text-foreground">{r.number}</span>,
    },
    {
      id: 'customer',
      header: 'Customer',
      sortable: true,
      sortValue: (r) => r.customerName,
      cell: (r) => <span className="font-medium text-foreground">{r.customerName}</span>,
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      sortable: true,
      sortValue: (r) => r.warehouseName,
      cell: (r) => <span className="text-muted-foreground">{r.warehouseName}</span>,
    },
    {
      id: 'orderDate',
      header: 'Order Date',
      sortable: true,
      sortValue: (r) => r.orderDate,
      cell: (r) => <span className="tabular-nums text-muted-foreground">{r.orderDate}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      id: 'total',
      header: 'Total',
      align: 'right',
      sortable: true,
      sortValue: (r) => Number(r.total),
      cell: (r) => (
        <span className="font-semibold text-foreground">
          {formatMoney(r.total, r.currency || currency)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (r) => (
        <div className="flex justify-end gap-1.5">
          {r.status === 'draft' && canConfirm && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await confirmSalesOrder({ salesOrderId: r.id });
                  onToast(`Sales order ${r.number} confirmed.`);
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Could not confirm sales order.');
                }
              }}
              className="primary-button min-h-[30px] px-2.5 text-xs"
            >
              Confirm
            </button>
          )}
          {(r.status === 'draft' || r.status === 'confirmed') && canCancel && (
            <button
              type="button"
              onClick={() => setCancelTarget(r)}
              className="button-secondary min-h-[30px] px-2.5 text-xs text-[var(--jt-danger-fg)]"
            >
              Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Sales & Fulfillment"
        title="Sales Orders"
        description="Track confirmed customer orders, warehouse stock reservations, and fulfillment status. Convert accepted quotations directly into orders."
      />

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={load}
        searchPlaceholder="Search sales orders by number, customer, or warehouse..."
        exportFilename="jithub-sales-orders"
        filters={[
          {
            id: 'status',
            label: 'Filter by status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All statuses', value: '' },
              { label: 'Draft', value: 'draft' },
              { label: 'Confirmed', value: 'confirmed' },
              { label: 'Fulfilled', value: 'fulfilled' },
              { label: 'Cancelled', value: 'cancelled' },
            ],
          },
        ]}
        emptyTitle="No sales orders yet"
        emptyDescription="Accept a quotation and convert it to generate a stock-reserved sales order."
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Sales Order ${cancelTarget?.number ?? ''}?`}
        description="Cancelling this sales order releases any active stock reservations associated with it."
        confirmLabel="Cancel Order"
        destructive
        busy={busy}
        onClose={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          setBusy(true);
          try {
            await cancelSalesOrder({ salesOrderId: cancelTarget.id });
            onToast(`Sales order ${cancelTarget.number} cancelled.`);
            setCancelTarget(null);
            await load();
          } catch (err) {
            onToast(err instanceof Error ? err.message : 'Unable to cancel sales order.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

/* ================================================================== */
/* Credit Notes Panel                                                 */
/* ================================================================== */
interface CreditNoteRow {
  id: string;
  number: string;
  status: string;
  total: string;
  reason: string | null;
  issueDate: string;
  invoiceId: string;
  customerId: string;
  invoiceNumber: string;
  customerName: string;
}

export function CreditNotesPanel({
  currency,
  invoices,
  role,
  onToast,
}: {
  currency: string;
  invoices: Array<{ id: string; number: string; customer: string; status: string; total: string }>;
  role: BusinessRole | 'platform_owner';
  onToast: (msg: string) => void;
}) {
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  const canCredit = roleHasPermission(effectiveRole, 'invoice.credit');

  const eligibleInvoices = invoices.filter((i) =>
    ['issued', 'partially_paid', 'paid', 'overdue'].includes(i.status),
  );

  const [rows, setRows] = useState<CreditNoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<CreditNoteRow | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [invoiceId, setInvoiceId] = useState(eligibleInvoices[0]?.id ?? '');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('Invoice adjustment');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCreditNotes();
      const invMap = new Map(invoices.map((i) => [i.id, i]));
      setRows(
        data.map((cn) => {
          const inv = invMap.get(cn.invoiceId);
          return {
            id: cn.id,
            number: cn.number,
            status: cn.status,
            total: cn.total,
            reason: cn.reason,
            issueDate: cn.issueDate,
            invoiceId: cn.invoiceId,
            customerId: cn.customerId,
            invoiceNumber: inv?.number ?? cn.invoiceId.slice(0, 8),
            customerName: inv?.customer ?? '—',
          };
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load credit notes.');
    } finally {
      setLoading(false);
    }
  }, [invoices]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceId) {
      onToast('Select an issued invoice to credit.');
      return;
    }
    setSubmitting(true);
    try {
      await createCreditNote({
        invoiceId,
        reason,
        lines: [
          {
            description,
            quantity,
            unitPrice,
            taxType: 'zero_rated',
            taxRate: '0',
          },
        ],
      });
      setModalOpen(false);
      setReason('');
      onToast('Credit note drafted successfully.');
      await load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not create credit note.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<CreditNoteRow>[] = [
    {
      id: 'number',
      header: 'Credit Note #',
      sortable: true,
      sortValue: (r) => r.number,
      cell: (r) => <span className="font-mono font-semibold text-foreground">{r.number}</span>,
    },
    {
      id: 'invoiceNumber',
      header: 'Against Invoice',
      sortable: true,
      sortValue: (r) => r.invoiceNumber,
      cell: (r) => <span className="font-mono text-muted-foreground">{r.invoiceNumber}</span>,
    },
    {
      id: 'customer',
      header: 'Customer',
      sortable: true,
      sortValue: (r) => r.customerName,
      cell: (r) => <span className="font-medium text-foreground">{r.customerName}</span>,
    },
    {
      id: 'reason',
      header: 'Reason',
      cell: (r) => <span className="max-w-xs truncate text-muted-foreground">{r.reason || '—'}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      id: 'total',
      header: 'Credit Amount',
      align: 'right',
      sortable: true,
      sortValue: (r) => Number(r.total),
      cell: (r) => (
        <span className="font-semibold text-foreground">{formatMoney(r.total, currency)}</span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (r) => (
        <div className="flex justify-end gap-1.5">
          {r.status === 'draft' && canCredit && (
            <>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await issueCreditNote({ creditNoteId: r.id });
                    onToast(`Credit note ${r.number} issued.`);
                    await load();
                  } catch (err) {
                    onToast(err instanceof Error ? err.message : 'Unable to issue credit note.');
                  }
                }}
                className="primary-button min-h-[30px] px-2.5 text-xs"
              >
                Issue
              </button>
              <button
                type="button"
                onClick={() => setCancelTarget(r)}
                className="button-secondary min-h-[30px] px-2.5 text-xs text-[var(--jt-danger-fg)]"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Finance & Receivables"
        title="Credit Notes"
        description="Issue audited credit adjustments linked directly to customer invoices."
        actions={
          canCredit ? (
            <button type="button" className="primary-button" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> New Credit Note
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={load}
        searchPlaceholder="Search credit notes by number, invoice, or customer..."
        exportFilename="jithub-credit-notes"
        emptyTitle="No credit notes recorded"
        emptyDescription="Draft a credit note against any issued or partially paid invoice when an adjustment is required."
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Receivables Adjustment</span>
                <h2>Draft Credit Note</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form className="modal-form" onSubmit={handleCreate}>
              <label>
                Target Invoice
                <select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} required>
                  <option value="">Select issued invoice...</option>
                  {eligibleInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.number} · {inv.customer} ({formatMoney(inv.total, currency)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Adjustment Reason
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Returned goods, billing discrepancy, or agreed rebate"
                  required
                />
              </label>
              <label>
                Line Description
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </label>
              <div className="form-two">
                <label>
                  Quantity
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Credit Unit Amount ({currency})
                  <input
                    type="text"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    required
                  />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Draft Credit Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Credit Note ${cancelTarget?.number ?? ''}?`}
        description="This marks the draft credit note as cancelled and prevents issuance."
        confirmLabel="Cancel Credit Note"
        destructive
        busy={submitting}
        onClose={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          setSubmitting(true);
          try {
            await cancelCreditNote({ creditNoteId: cancelTarget.id });
            onToast(`Credit note ${cancelTarget.number} cancelled.`);
            setCancelTarget(null);
            await load();
          } catch (err) {
            onToast(err instanceof Error ? err.message : 'Unable to cancel credit note.');
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </div>
  );
}

/* ================================================================== */
/* Inventory, Warehouses & Valuation Panel                            */
/* ================================================================== */
export function InventoryValuationPanel({
  currency,
  role,
  onToast,
}: {
  currency: string;
  role: BusinessRole | 'platform_owner';
  onToast: (msg: string) => void;
}) {
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  const canConfigure = roleHasPermission(effectiveRole, 'business.settings');
  const canManageItems = roleHasPermission(effectiveRole, 'catalogue.manage');
  const canAdjustStock = roleHasPermission(effectiveRole, 'stock.adjust');

  const [tab, setTab] = useState<'levels' | 'warehouses' | 'items' | 'valuation' | 'reservations'>(
    'levels',
  );
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [itemsList, setItemsList] = useState<any[]>([]);
  const [stockLevels, setStockLevels] = useState<any[]>([]);
  const [valuation, setValuation] = useState<any[]>([]);
  const [valuationGroups, setValuationGroups] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [whModal, setWhModal] = useState(false);
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whCity, setWhCity] = useState('');

  const [itemModal, setItemModal] = useState(false);
  const [sku, setSku] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('0');
  const [itemCost, setItemCost] = useState('0');
  const [itemUom, setItemUom] = useState('unit');

  const [vgModal, setVgModal] = useState(false);
  const [vgName, setVgName] = useState('');
  const [vgMethod, setVgMethod] = useState<'fifo' | 'weighted_average'>('fifo');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [wh, it, sl, val, vg, res] = await Promise.all([
        listWarehouses().catch(() => []),
        listItems().catch(() => []),
        listStockLevels().catch(() => []),
        getInventoryValuation().catch(() => []),
        listValuationGroups().catch(() => []),
        listStockReservations().catch(() => []),
      ]);
      setWarehouses(wh);
      setItemsList(it);
      setStockLevels(sl);
      setValuation(Array.isArray(val) ? val : []);
      setValuationGroups(Array.isArray(vg) ? vg : []);
      setReservations(Array.isArray(res) ? res : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const whNameMap = new Map(warehouses.map((w) => [w.id, w.name]));
  const itemMap = new Map(itemsList.map((i) => [i.id, i]));

  return (
    <div>
      <PageHeader
        eyebrow="Inventory & Warehousing"
        title="Warehouses, Stock & Cost Valuation"
        description="Manage warehouse locations, inventory SKUs, live stock levels, active sales reservations, and FIFO / weighted average costing groups."
        actions={
          <div className="flex flex-wrap gap-2">
            {canConfigure && (
              <button type="button" className="button-secondary" onClick={() => setWhModal(true)}>
                <Warehouse className="h-4 w-4" /> Add Warehouse
              </button>
            )}
            {canManageItems && (
              <button type="button" className="primary-button" onClick={() => setItemModal(true)}>
                <Package className="h-4 w-4" /> Add Inventory Item
              </button>
            )}
            <Link href="/stock-movements" className="button-secondary">
              Stock Movements
            </Link>
          </div>
        }
      />

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-1 border-b border-border pb-2">
        {(
          [
            ['levels', 'Stock Levels'],
            ['items', `Inventory Items (${itemsList.length})`],
            ['warehouses', `Warehouses (${warehouses.length})`],
            ['valuation', 'Costing & Valuation'],
            ['reservations', `Reservations (${reservations.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[var(--jt-forest)] text-white'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'levels' && (
        <DataTable
          data={stockLevels}
          rowKey={(r) => r.id}
          loading={loading}
          exportFilename="jithub-stock-levels"
          searchPlaceholder="Search stock levels..."
          columns={[
            {
              id: 'item',
              header: 'Item',
              sortable: true,
              sortValue: (r) => itemMap.get(r.itemId)?.name ?? r.itemId,
              cell: (r) => {
                const it = itemMap.get(r.itemId);
                return (
                  <div>
                    <div className="font-medium text-foreground">{it?.name ?? r.itemId}</div>
                    {it?.sku && <div className="font-mono text-[11px] text-muted-foreground">{it.sku}</div>}
                  </div>
                );
              },
            },
            {
              id: 'warehouse',
              header: 'Warehouse',
              sortable: true,
              sortValue: (r) => whNameMap.get(r.warehouseId) ?? r.warehouseId,
              cell: (r) => <span>{whNameMap.get(r.warehouseId) ?? r.warehouseId}</span>,
            },
            {
              id: 'onHand',
              header: 'On Hand',
              align: 'right',
              sortable: true,
              sortValue: (r) => Number(r.quantityOnHand || 0),
              cell: (r) => <span className="font-semibold">{r.quantityOnHand}</span>,
            },
            {
              id: 'reserved',
              header: 'Reserved',
              align: 'right',
              sortable: true,
              sortValue: (r) => Number(r.quantityReserved || 0),
              cell: (r) => <span className="text-muted-foreground">{r.quantityReserved ?? '0'}</span>,
            },
            {
              id: 'available',
              header: 'Available',
              align: 'right',
              sortable: true,
              sortValue: (r) => Number(r.quantityAvailable || 0),
              cell: (r) => (
                <span className="font-semibold text-[var(--jt-teal-dark)] dark:text-[var(--jt-teal)]">
                  {r.quantityAvailable}
                </span>
              ),
            },
          ]}
          emptyTitle="No stock balances recorded"
          emptyDescription="Receive a goods receipt against a purchase order or post a stock movement to establish inventory balances."
        />
      )}

      {tab === 'items' && (
        <DataTable
          data={itemsList}
          rowKey={(r) => r.id}
          loading={loading}
          exportFilename="jithub-inventory-items"
          searchPlaceholder="Search items by SKU or name..."
          columns={[
            {
              id: 'sku',
              header: 'SKU',
              sortable: true,
              sortValue: (r) => r.sku,
              cell: (r) => <span className="font-mono font-semibold">{r.sku}</span>,
            },
            {
              id: 'name',
              header: 'Item Name',
              sortable: true,
              sortValue: (r) => r.name,
              cell: (r) => <span className="font-medium">{r.name}</span>,
            },
            {
              id: 'uom',
              header: 'UoM',
              cell: (r) => <span className="text-muted-foreground">{r.unitOfMeasure}</span>,
            },
            {
              id: 'costPrice',
              header: 'Cost Price',
              align: 'right',
              sortable: true,
              sortValue: (r) => Number(r.costPrice || 0),
              cell: (r) => <span>{formatMoney(r.costPrice, currency)}</span>,
            },
            {
              id: 'unitPrice',
              header: 'Selling Price',
              align: 'right',
              sortable: true,
              sortValue: (r) => Number(r.unitPrice || 0),
              cell: (r) => <span className="font-semibold">{formatMoney(r.unitPrice, currency)}</span>,
            },
          ]}
          emptyTitle="No inventory items"
          emptyDescription="Add stockable SKUs to track warehouse balances, quotations, and purchase orders."
        />
      )}

      {tab === 'warehouses' && (
        <DataTable
          data={warehouses}
          rowKey={(r) => r.id}
          loading={loading}
          searchPlaceholder="Search warehouses..."
          columns={[
            {
              id: 'code',
              header: 'Code',
              cell: (r) => <span className="font-mono font-semibold">{r.code}</span>,
            },
            {
              id: 'name',
              header: 'Warehouse Name',
              cell: (r) => <span className="font-medium">{r.name}</span>,
            },
            {
              id: 'location',
              header: 'Location',
              cell: (r) => (
                <span className="text-muted-foreground">
                  {[r.city, r.country].filter(Boolean).join(', ') || '—'}
                </span>
              ),
            },
            {
              id: 'status',
              header: 'Status',
              cell: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          emptyTitle="No warehouses configured"
          emptyDescription="Create your first warehouse before receiving goods or fulfilling sales orders."
        />
      )}

      {tab === 'valuation' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Valuation & Costing Groups</h3>
            {canConfigure && (
              <button type="button" className="button-secondary" onClick={() => setVgModal(true)}>
                <Plus className="h-3.5 w-3.5" /> New Valuation Group
              </button>
            )}
          </div>
          {valuationGroups.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {valuationGroups.map((vg) => (
                <div key={vg.id} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground text-xs">{vg.name}</span>
                    <StatusBadge status="active" label={vg.costingMethod?.toUpperCase()} />
                  </div>
                  {vg.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{vg.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}
          <DataTable
            data={valuation}
            rowKey={(r, ) => `${r.itemId}-${r.warehouseId}`}
            loading={loading}
            exportFilename="jithub-inventory-valuation"
            searchPlaceholder="Search inventory valuation..."
            columns={[
              {
                id: 'item',
                header: 'Item',
                cell: (r) => <span className="font-medium">{r.itemName ?? r.itemId}</span>,
              },
              {
                id: 'warehouse',
                header: 'Warehouse',
                cell: (r) => <span>{r.warehouseName ?? r.warehouseId}</span>,
              },
              {
                id: 'qty',
                header: 'Remaining Qty',
                align: 'right',
                cell: (r) => <span>{r.totalQuantity ?? r.quantityRemaining ?? '0'}</span>,
              },
              {
                id: 'value',
                header: 'Total Valuation',
                align: 'right',
                cell: (r) => (
                  <span className="font-semibold">
                    {formatMoney(r.totalValue ?? r.totalCost ?? 0, currency)}
                  </span>
                ),
              },
            ]}
            emptyTitle="No valuation layers recorded"
            emptyDescription="Costing layers populate automatically as goods are received into warehouses."
          />
        </div>
      )}

      {tab === 'reservations' && (
        <DataTable
          data={reservations}
          rowKey={(r) => r.id}
          loading={loading}
          searchPlaceholder="Search stock reservations..."
          columns={[
            {
              id: 'item',
              header: 'Item',
              cell: (r) => <span>{itemMap.get(r.itemId)?.name ?? r.itemId}</span>,
            },
            {
              id: 'warehouse',
              header: 'Warehouse',
              cell: (r) => <span>{whNameMap.get(r.warehouseId) ?? r.warehouseId}</span>,
            },
            {
              id: 'qty',
              header: 'Reserved Qty',
              align: 'right',
              cell: (r) => <span className="font-semibold">{r.quantityReserved}</span>,
            },
            {
              id: 'status',
              header: 'Status',
              cell: (r) => <StatusBadge status={r.status} />,
            },
            {
              id: 'actions',
              header: 'Actions',
              align: 'right',
              cell: (r) =>
                r.status === 'active' && canAdjustStock ? (
                  <button
                    type="button"
                    className="button-secondary min-h-[30px] px-2.5 text-xs"
                    onClick={async () => {
                      try {
                        await releaseStockReservation({ reservationId: r.id });
                        onToast('Stock reservation released.');
                        await load();
                      } catch (err) {
                        onToast(err instanceof Error ? err.message : 'Unable to release reservation.');
                      }
                    }}
                  >
                    Release
                  </button>
                ) : null,
            },
          ]}
          emptyTitle="No stock reservations"
          emptyDescription="Reservations appear here when sales orders allocate inventory."
        />
      )}

      {whModal && (
        <div className="modal-backdrop" onClick={() => setWhModal(false)}>
          <div className="modal-card max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Storage Location</span>
                <h2>Add Warehouse</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setWhModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              className="modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createWarehouse({ name: whName, code: whCode, city: whCity || undefined });
                  setWhModal(false);
                  setWhName('');
                  setWhCode('');
                  setWhCity('');
                  onToast('Warehouse created.');
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Unable to create warehouse.');
                }
              }}
            >
              <label>
                Warehouse Name
                <input value={whName} onChange={(e) => setWhName(e.target.value)} required />
              </label>
              <div className="form-two">
                <label>
                  Code
                  <input value={whCode} onChange={(e) => setWhCode(e.target.value)} placeholder="WH-01" required />
                </label>
                <label>
                  City
                  <input value={whCity} onChange={(e) => setWhCity(e.target.value)} />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setWhModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Save Warehouse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {itemModal && (
        <div className="modal-backdrop" onClick={() => setItemModal(false)}>
          <div className="modal-card max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Inventory Master</span>
                <h2>Add Stock Item</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setItemModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              className="modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createItem({
                    sku,
                    name: itemName,
                    unitOfMeasure: itemUom,
                    unitPrice: itemPrice,
                    costPrice: itemCost,
                  });
                  setItemModal(false);
                  setSku('');
                  setItemName('');
                  onToast('Inventory item added.');
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Unable to create item.');
                }
              }}
            >
              <div className="form-two">
                <label>
                  SKU
                  <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU-1001" required />
                </label>
                <label>
                  Unit of Measure
                  <input value={itemUom} onChange={(e) => setItemUom(e.target.value)} required />
                </label>
              </div>
              <label>
                Item Name
                <input value={itemName} onChange={(e) => setItemName(e.target.value)} required />
              </label>
              <div className="form-two">
                <label>
                  Cost Price ({currency})
                  <input value={itemCost} onChange={(e) => setItemCost(e.target.value)} required />
                </label>
                <label>
                  Selling Price ({currency})
                  <input value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} required />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setItemModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {vgModal && (
        <div className="modal-backdrop" onClick={() => setVgModal(false)}>
          <div className="modal-card max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Inventory Costing</span>
                <h2>New Valuation Group</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setVgModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              className="modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createValuationGroup({ name: vgName, costingMethod: vgMethod });
                  setVgModal(false);
                  setVgName('');
                  onToast('Valuation group created.');
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Unable to create valuation group.');
                }
              }}
            >
              <label>
                Group Name
                <input value={vgName} onChange={(e) => setVgName(e.target.value)} required />
              </label>
              <label>
                Costing Method
                <select
                  value={vgMethod}
                  onChange={(e) => setVgMethod(e.target.value as 'fifo' | 'weighted_average')}
                >
                  <option value="fifo">FIFO (First-In, First-Out)</option>
                  <option value="weighted_average">Weighted Average</option>
                </select>
              </label>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setVgModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Create Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Purchase Returns Panel                                             */
/* ================================================================== */
export function PurchaseReturnsPanel({
  currency,
  role,
  onToast,
}: {
  currency: string;
  role: BusinessRole | 'platform_owner';
  onToast: (msg: string) => void;
}) {
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  const canCreate = roleHasPermission(effectiveRole, 'purchase_order.approve');

  const [rows, setRows] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [poId, setPoId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pr, poList, supList, whList] = await Promise.all([
        listPurchaseReturns().catch(() => []),
        listPurchaseOrders().catch(() => []),
        listSuppliers().catch(() => []),
        listWarehouses().catch(() => []),
      ]);
      setRows(pr);
      setPos(poList);
      setSuppliers(supList);
      setWarehouses(whList);
      if (!poId && poList[0]) {
        setPoId(poList[0].id);
        setSupplierId(poList[0].supplierId);
      }
      if (!warehouseId && whList[0]) setWarehouseId(whList[0].id);
    } finally {
      setLoading(false);
    }
  }, [poId, warehouseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));

  return (
    <div>
      <PageHeader
        eyebrow="Procurement"
        title="Purchase Returns"
        description="Log supplier returns linked to purchase orders and dispatch warehouses."
        actions={
          canCreate ? (
            <button type="button" className="primary-button" onClick={() => setModalOpen(true)}>
              <RotateCcw className="h-4 w-4" /> New Purchase Return
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={rows}
        rowKey={(r) => r.id}
        loading={loading}
        exportFilename="jithub-purchase-returns"
        searchPlaceholder="Search purchase returns..."
        columns={[
          {
            id: 'number',
            header: 'Return #',
            cell: (r) => <span className="font-mono font-semibold">{r.number}</span>,
          },
          {
            id: 'supplier',
            header: 'Supplier',
            cell: (r) => <span>{supMap.get(r.supplierId) ?? r.supplierId}</span>,
          },
          {
            id: 'warehouse',
            header: 'Warehouse',
            cell: (r) => <span>{whMap.get(r.warehouseId) ?? r.warehouseId}</span>,
          },
          {
            id: 'returnDate',
            header: 'Return Date',
            cell: (r) => <span className="tabular-nums text-muted-foreground">{r.returnDate}</span>,
          },
          {
            id: 'status',
            header: 'Status',
            cell: (r) => <StatusBadge status={r.status} />,
          },
          {
            id: 'total',
            header: 'Total',
            align: 'right',
            cell: (r) => <span className="font-semibold">{formatMoney(r.total, currency)}</span>,
          },
        ]}
        emptyTitle="No purchase returns recorded"
        emptyDescription="Record a purchase return when damaged or excess goods are returned to a supplier."
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="panel-eyebrow">Supplier Return</span>
                <h2>Create Purchase Return</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              className="modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createPurchaseReturn({
                    purchaseOrderId: poId,
                    supplierId,
                    warehouseId,
                    reason,
                  });
                  setModalOpen(false);
                  setReason('');
                  onToast('Purchase return created.');
                  await load();
                } catch (err) {
                  onToast(err instanceof Error ? err.message : 'Unable to create purchase return.');
                }
              }}
            >
              <label>
                Purchase Order
                <select
                  value={poId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPoId(id);
                    const found = pos.find((p) => p.id === id);
                    if (found) setSupplierId(found.supplierId);
                  }}
                  required
                >
                  <option value="">Select PO...</option>
                  {pos.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.number} · {supMap.get(po.supplierId) ?? 'Supplier'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Supplier
                <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                  <option value="">Select supplier...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Warehouse
                <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required>
                  <option value="">Select warehouse...</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Reason
                <input value={reason} onChange={(e) => setReason(e.target.value)} required />
              </label>
              <div className="modal-actions">
                <button type="button" className="button-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Submit Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
