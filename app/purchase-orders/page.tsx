'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  approvePurchaseOrder,
  createPurchaseOrder,
  getShellContext,
  listItems,
  listPurchaseOrders,
  listSuppliers,
  listWarehouses,
} from '@/app/actions/finance';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { ConfirmDialog } from '@/components/erp/ConfirmDialog';
import { FormSection, TransactionSummary } from '@/components/erp/WorkflowWidgets';

type PoRow = {
  id: string;
  number: string;
  supplierId: string;
  warehouseId: string;
  status: string;
  orderDate: string;
  expectedDate: string | null;
  total: string | number;
  currency: string;
};

type SupplierOption = { id: string; name: string; status: string };
type WarehouseOption = { id: string; name: string; code?: string | null };
type ItemOption = {
  id: string;
  sku: string;
  name: string;
  costPrice: string | number;
  unitPrice: string | number;
};

type LineDraft = {
  itemId: string;
  description: string;
  quantity: string;
  unitPrice: string;
  taxRate: string;
};

export default function PurchaseOrdersPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [pos, setPos] = useState<PoRow[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    supplierId: '',
    warehouseId: '',
    expectedDate: '',
    notes: '',
  });
  const [lineItems, setLineItems] = useState<LineDraft[]>([]);
  const [newLine, setNewLine] = useState<LineDraft>({
    itemId: '',
    description: '',
    quantity: '1',
    unitPrice: '0',
    taxRate: '0',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [approveTarget, setApproveTarget] = useState<PoRow | null>(null);
  const [approving, setApproving] = useState(false);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, fetchedPos, sups, whs, catItems] = await Promise.all([
        getShellContext(),
        listPurchaseOrders(),
        listSuppliers().catch(() => []),
        listWarehouses().catch(() => []),
        listItems().catch(() => []),
      ]);
      setShell(ctx);
      setPos(fetchedPos as PoRow[]);
      setSuppliers(sups as SupplierOption[]);
      setWarehouses(whs as WarehouseOption[]);
      setItems(catItems as ItemOption[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load purchase orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const supplierNames = useMemo(() => {
    const map = new Map<string, string>();
    suppliers.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [suppliers]);

  const warehouseNames = useMemo(() => {
    const map = new Map<string, string>();
    warehouses.forEach((w) => map.set(w.id, w.name));
    return map;
  }, [warehouses]);

  const handleSelectItem = (itemId: string) => {
    const found = items.find((it) => it.id === itemId);
    if (found) {
      setNewLine((prev) => ({
        ...prev,
        itemId: found.id,
        description: found.name,
        unitPrice: String(Number(found.costPrice || found.unitPrice || 0)),
      }));
    } else {
      setNewLine((prev) => ({ ...prev, itemId }));
    }
  };

  function addLineItem() {
    if (!newLine.itemId || !newLine.description.trim()) {
      setFormError('Select a catalogue item and quantity before adding a line.');
      return;
    }
    setFormError('');
    setLineItems((prev) => [...prev, newLine]);
    setNewLine({
      itemId: '',
      description: '',
      quantity: '1',
      unitPrice: '0',
      taxRate: '0',
    });
  }

  function removeLineItem(index: number) {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  }

  const draftTotals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const line of lineItems) {
      const q = Number(line.quantity || 0);
      const p = Number(line.unitPrice || 0);
      const t = Number(line.taxRate || 0);
      const lineSub = q * p;
      subtotal += lineSub;
      tax += lineSub * (t / 100);
    }
    return { subtotal, tax, total: subtotal + tax };
  }, [lineItems]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.supplierId || !form.warehouseId) {
      setFormError('Choose both a supplier and receiving warehouse.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const created = await createPurchaseOrder({
        supplierId: form.supplierId,
        warehouseId: form.warehouseId,
        expectedDate: form.expectedDate || undefined,
        notes: form.notes || undefined,
        lines: lineItems.map((item) => ({
          itemId: item.itemId,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate || '0',
        })),
      });
      setModalOpen(false);
      setForm({ supplierId: '', warehouseId: '', expectedDate: '', notes: '' });
      setLineItems([]);
      setToast(`Purchase order ${created.number} created.`);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create purchase order.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmApprove() {
    if (!approveTarget) return;
    setApproving(true);
    try {
      await approvePurchaseOrder({ purchaseOrderId: approveTarget.id });
      setToast(`Purchase order ${approveTarget.number} submitted/approved.`);
      setApproveTarget(null);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to approve purchase order.');
    } finally {
      setApproving(false);
    }
  }

  const filteredPos = useMemo(() => {
    if (statusFilter === 'all') return pos;
    return pos.filter((p) => p.status === statusFilter);
  }, [pos, statusFilter]);

  const currency = shell?.activeBusiness?.currency ?? 'UGX';
  const draftCount = pos.filter((p) => p.status === 'draft').length;
  const approvedCount = pos.filter((p) => ['submitted', 'approved', 'issued'].includes(p.status)).length;
  const totalCommitted = pos
    .filter((p) => p.status !== 'cancelled')
    .reduce((acc, p) => acc + Number(p.total || 0), 0);

  const columns: DataColumn<PoRow>[] = [
    {
      id: 'number',
      header: 'Order #',
      sortable: true,
      sortValue: (p) => p.number,
      csvValue: (p) => p.number,
      cell: (p) => <span className="font-mono text-xs font-semibold text-foreground">{p.number}</span>,
    },
    {
      id: 'supplier',
      header: 'Supplier',
      sortable: true,
      sortValue: (p) => supplierNames.get(p.supplierId) ?? p.supplierId,
      csvValue: (p) => supplierNames.get(p.supplierId) ?? p.supplierId,
      cell: (p) => (
        <span className="font-medium text-foreground">
          {supplierNames.get(p.supplierId) ?? `${p.supplierId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'warehouse',
      header: 'Destination Warehouse',
      sortable: true,
      sortValue: (p) => warehouseNames.get(p.warehouseId) ?? p.warehouseId,
      csvValue: (p) => warehouseNames.get(p.warehouseId) ?? p.warehouseId,
      cell: (p) => (
        <span className="text-xs text-muted-foreground">
          {warehouseNames.get(p.warehouseId) ?? `${p.warehouseId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'orderDate',
      header: 'Order Date',
      sortable: true,
      sortValue: (p) => p.orderDate,
      csvValue: (p) => p.orderDate,
      cell: (p) => <span className="tabular-nums text-xs text-muted-foreground">{p.orderDate}</span>,
    },
    {
      id: 'total',
      header: 'Order Total',
      align: 'right',
      sortable: true,
      sortValue: (p) => Number(p.total || 0),
      csvValue: (p) => Number(p.total || 0),
      cell: (p) => (
        <span className="tabular-nums font-medium text-foreground">
          {p.currency || currency} {Number(p.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (p) => p.status,
      csvValue: (p) => p.status,
      cell: (p) => <StatusBadge status={p.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (p) => (
        <div className="flex justify-end">
          {p.status === 'draft' ? (
            <button
              type="button"
              className="row-action"
              onClick={() => setApproveTarget(p)}
            >
              Approve & Submit
            </button>
          ) : (
            <span className="text-[11px] text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="purchase-orders"
      breadcrumbs={[{ label: 'Procurement' }, { label: 'Purchase Orders' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Procurement Workflow"
        title="Purchase Orders"
        description="Raise vendor purchase orders, allocate receiving warehouses, and authorize commitments."
        actions={
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setFormError('');
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Purchase Order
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

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Total Orders"
          value={pos.length}
          note={`${draftCount} pending approval`}
          icon={<ClipboardCheck className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Active / Submitted"
          value={approvedCount}
          note="Ready for goods receipt"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="teal"
        />
        <MetricCard
          label="Committed Spend"
          value={`${currency} ${totalCommitted.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          note="Excluding cancelled orders"
          icon={<Clock className="h-4 w-4" />}
          tone="warning"
        />
      </div>

      <DataTable
        data={filteredPos}
        columns={columns}
        rowKey={(p) => p.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search purchase orders by number or supplier..."
        searchPredicate={(p, q) =>
          [p.number, supplierNames.get(p.supplierId), warehouseNames.get(p.warehouseId), p.status]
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
              { label: 'Draft', value: 'draft' },
              { label: 'Submitted', value: 'submitted' },
              { label: 'Approved', value: 'approved' },
              { label: 'Paid', value: 'paid' },
              { label: 'Cancelled', value: 'cancelled' },
            ],
          },
        ]}
        exportFilename="purchase-orders"
        emptyTitle="No purchase orders recorded"
        emptyDescription="Create a purchase order against an active supplier and destination warehouse."
        emptyAction={
          <button type="button" className="primary-button" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Purchase Order
          </button>
        }
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => !saving && setModalOpen(false)}>
          <div
            className="modal-card max-w-3xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="po-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 id="po-modal-title" className="text-base font-semibold text-foreground">
                  Create Purchase Order
                </h2>
                <p className="text-xs text-muted-foreground">
                  Select a registered vendor, destination warehouse, and inventory items.
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close purchase order modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-3 py-2 text-xs text-[var(--jt-danger-fg)]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormSection title="Order Header">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="po-supplier" className="mb-1 block text-xs font-medium text-foreground">
                      Supplier *
                    </label>
                    <select
                      id="po-supplier"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={form.supplierId}
                      onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                      required
                    >
                      <option value="">Select supplier...</option>
                      {suppliers
                        .filter((s) => s.status === 'active')
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="po-warehouse" className="mb-1 block text-xs font-medium text-foreground">
                      Receiving Warehouse *
                    </label>
                    {warehouses.length > 0 ? (
                      <select
                        id="po-warehouse"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.warehouseId}
                        onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                        required
                      >
                        <option value="">Select warehouse...</option>
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} {w.code ? `(${w.code})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="po-warehouse"
                        placeholder="Enter warehouse ID"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.warehouseId}
                        onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                        required
                      />
                    )}
                  </div>

                  <div>
                    <label htmlFor="po-date" className="mb-1 block text-xs font-medium text-foreground">
                      Expected Delivery
                    </label>
                    <input
                      id="po-date"
                      type="date"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={form.expectedDate}
                      onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="po-notes" className="mb-1 block text-xs font-medium text-foreground">
                    Procurement Notes
                  </label>
                  <textarea
                    id="po-notes"
                    rows={2}
                    placeholder="Delivery instructions or supplier reference..."
                    className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </FormSection>

              <FormSection title="Order Line Items">
                <div className="grid gap-2 sm:grid-cols-6">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-muted-foreground">Catalogue Item</label>
                    {items.length > 0 ? (
                      <select
                        className="h-9 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground"
                        value={newLine.itemId}
                        onChange={(e) => handleSelectItem(e.target.value)}
                      >
                        <option value="">Choose item...</option>
                        {items.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.sku} — {it.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        placeholder="Item ID"
                        className="h-9 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground"
                        value={newLine.itemId}
                        onChange={(e) => setNewLine({ ...newLine, itemId: e.target.value })}
                      />
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Description</label>
                    <input
                      placeholder="Description"
                      className="h-9 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground"
                      value={newLine.description}
                      onChange={(e) => setNewLine({ ...newLine, description: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Qty</label>
                    <input
                      type="number"
                      min="0.001"
                      step="any"
                      className="h-9 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground tabular-nums"
                      value={newLine.quantity}
                      onChange={(e) => setNewLine({ ...newLine, quantity: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Unit Cost</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="h-9 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground tabular-nums"
                      value={newLine.unitPrice}
                      onChange={(e) => setNewLine({ ...newLine, unitPrice: e.target.value })}
                    />
                  </div>
                  <div className="flex items-end gap-1.5">
                    <div className="flex-1">
                      <label className="mb-1 block text-[11px] text-muted-foreground">Tax %</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="h-9 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground tabular-nums"
                        value={newLine.taxRate}
                        onChange={(e) => setNewLine({ ...newLine, taxRate: e.target.value })}
                      />
                    </div>
                    <button
                      type="button"
                      className="button-secondary h-9 px-3"
                      onClick={addLineItem}
                    >
                      Add
                    </button>
                  </div>
                </div>

                {lineItems.length > 0 && (
                  <div className="overflow-x-auto rounded-md border border-border">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                          <th className="px-3 py-2 text-left">Item</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                          <th className="px-3 py-2 text-right">Unit Cost</th>
                          <th className="px-3 py-2 text-right">Tax %</th>
                          <th className="px-3 py-2 text-right">Line Total</th>
                          <th className="px-3 py-2 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {lineItems.map((line, idx) => {
                          const base = Number(line.quantity || 0) * Number(line.unitPrice || 0);
                          const total = base * (1 + Number(line.taxRate || 0) / 100);
                          return (
                            <tr key={idx}>
                              <td className="px-3 py-2 font-medium text-foreground">{line.description}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{line.quantity}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{Number(line.unitPrice).toLocaleString()}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{line.taxRate || '0'}%</td>
                              <td className="px-3 py-2 text-right tabular-nums font-medium">
                                {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  className="text-destructive hover:underline"
                                  onClick={() => removeLineItem(idx)}
                                  aria-label="Remove line item"
                                >
                                  <Trash2 className="inline h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </FormSection>

              <TransactionSummary
                title="Order Summary"
                rows={[
                  {
                    label: 'Subtotal',
                    value: `${currency} ${draftTotals.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                  },
                  {
                    label: 'Estimated Tax',
                    value: `${currency} ${draftTotals.tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                  },
                ]}
                totalLabel="Total Commitment"
                totalValue={`${currency} ${draftTotals.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title="Approve & Submit Purchase Order"
        description={`Authorize purchase order ${approveTarget?.number} and submit it for supplier fulfillment and goods receiving?`}
        confirmLabel="Approve Purchase Order"
        busy={approving}
        onConfirm={handleConfirmApprove}
        onClose={() => setApproveTarget(null)}
      />
    </StandaloneShell>
  );
}
