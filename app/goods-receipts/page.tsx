'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, PackageCheck, Plus, X } from 'lucide-react';
import {
  createGoodsReceipt,
  getShellContext,
  listGoodsReceipts,
  listPurchaseOrders,
  listSuppliers,
  listWarehouses,
  receiveGoodsReceipt,
} from '@/app/actions/finance';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { ConfirmDialog } from '@/components/erp/ConfirmDialog';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type GoodsReceiptRow = {
  id: string;
  number: string;
  purchaseOrderId: string;
  supplierId: string;
  warehouseId: string;
  status: string;
  receivedDate: string;
  total: string | number;
};

type PoOption = {
  id: string;
  number: string;
  supplierId: string;
  warehouseId: string;
  status: string;
};

type SupplierOption = { id: string; name: string };
type WarehouseOption = { id: string; name: string };

export default function GoodsReceiptsPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [receipts, setReceipts] = useState<GoodsReceiptRow[]>([]);
  const [pos, setPos] = useState<PoOption[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    purchaseOrderId: '',
    supplierId: '',
    warehouseId: '',
    receivedDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [receiveTarget, setReceiveTarget] = useState<GoodsReceiptRow | null>(null);
  const [receiving, setReceiving] = useState(false);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, grRows, poRows, supRows, whRows] = await Promise.all([
        getShellContext(),
        listGoodsReceipts(),
        listPurchaseOrders().catch(() => []),
        listSuppliers().catch(() => []),
        listWarehouses().catch(() => []),
      ]);
      setShell(ctx);
      setReceipts(grRows as GoodsReceiptRow[]);
      setPos(poRows as PoOption[]);
      setSuppliers(supRows as SupplierOption[]);
      setWarehouses(whRows as WarehouseOption[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load goods receipts.');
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

  const poMap = useMemo(() => new Map(pos.map((p) => [p.id, p])), [pos]);
  const supplierMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s.name])), [suppliers]);
  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);

  const handleSelectPo = (poId: string) => {
    const matched = poMap.get(poId);
    if (matched) {
      setForm((prev) => ({
        ...prev,
        purchaseOrderId: poId,
        supplierId: matched.supplierId,
        warehouseId: matched.warehouseId,
      }));
    } else {
      setForm((prev) => ({ ...prev, purchaseOrderId: poId }));
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const created = await createGoodsReceipt({
        purchaseOrderId: form.purchaseOrderId,
        supplierId: form.supplierId,
        warehouseId: form.warehouseId,
        receivedDate: form.receivedDate || undefined,
        notes: form.notes || undefined,
      });
      setModalOpen(false);
      setForm({
        purchaseOrderId: '',
        supplierId: '',
        warehouseId: '',
        receivedDate: new Date().toISOString().slice(0, 10),
        notes: '',
      });
      setToast(`Goods receipt ${created.number} logged as draft.`);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create goods receipt.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmReceive() {
    if (!receiveTarget) return;
    setReceiving(true);
    try {
      await receiveGoodsReceipt({ goodsReceiptId: receiveTarget.id });
      setToast(`Goods receipt ${receiveTarget.number} marked as received.`);
      setReceiveTarget(null);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to confirm goods receipt.');
    } finally {
      setReceiving(false);
    }
  }

  const filteredReceipts = useMemo(() => {
    if (statusFilter === 'all') return receipts;
    return receipts.filter((r) => r.status === statusFilter);
  }, [receipts, statusFilter]);

  const currency = shell?.activeBusiness?.currency ?? 'UGX';
  const draftCount = receipts.filter((r) => r.status === 'draft').length;
  const completedCount = receipts.filter((r) => r.status === 'completed' || r.status === 'received').length;

  const columns: DataColumn<GoodsReceiptRow>[] = [
    {
      id: 'number',
      header: 'Receipt #',
      sortable: true,
      sortValue: (r) => r.number,
      csvValue: (r) => r.number,
      cell: (r) => <span className="font-mono text-xs font-semibold text-foreground">{r.number}</span>,
    },
    {
      id: 'po',
      header: 'Purchase Order',
      sortable: true,
      sortValue: (r) => poMap.get(r.purchaseOrderId)?.number ?? r.purchaseOrderId,
      csvValue: (r) => poMap.get(r.purchaseOrderId)?.number ?? r.purchaseOrderId,
      cell: (r) => (
        <span className="font-mono text-xs text-foreground">
          {poMap.get(r.purchaseOrderId)?.number ?? `${r.purchaseOrderId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'supplier',
      header: 'Supplier',
      sortable: true,
      sortValue: (r) => supplierMap.get(r.supplierId) ?? r.supplierId,
      csvValue: (r) => supplierMap.get(r.supplierId) ?? r.supplierId,
      cell: (r) => (
        <span className="font-medium text-foreground">
          {supplierMap.get(r.supplierId) ?? `${r.supplierId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      sortable: true,
      sortValue: (r) => warehouseMap.get(r.warehouseId) ?? r.warehouseId,
      csvValue: (r) => warehouseMap.get(r.warehouseId) ?? r.warehouseId,
      cell: (r) => (
        <span className="text-xs text-muted-foreground">
          {warehouseMap.get(r.warehouseId) ?? `${r.warehouseId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'receivedDate',
      header: 'Received Date',
      sortable: true,
      sortValue: (r) => r.receivedDate,
      csvValue: (r) => r.receivedDate,
      cell: (r) => <span className="tabular-nums text-xs text-muted-foreground">{r.receivedDate}</span>,
    },
    {
      id: 'total',
      header: 'Receipt Value',
      align: 'right',
      sortable: true,
      sortValue: (r) => Number(r.total || 0),
      csvValue: (r) => Number(r.total || 0),
      cell: (r) => (
        <span className="tabular-nums font-medium text-foreground">
          {currency} {Number(r.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      csvValue: (r) => r.status,
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (r) => (
        <div className="flex justify-end">
          {r.status === 'draft' ? (
            <button
              type="button"
              className="row-action"
              onClick={() => setReceiveTarget(r)}
            >
              Confirm Receipt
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
      activeKey="goods-receipts"
      breadcrumbs={[{ label: 'Procurement' }, { label: 'Goods Receipts' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Inbound Receiving"
        title="Goods Receipts"
        description="Verify incoming supplier shipments against purchase orders and confirm warehouse intake."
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
            New Goods Receipt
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
          label="Total Receipts"
          value={receipts.length}
          note="Logged inbound deliveries"
          icon={<PackageCheck className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Pending Inspection"
          value={draftCount}
          note="Draft receipts awaiting confirmation"
          icon={<Clock className="h-4 w-4" />}
          tone={draftCount > 0 ? 'warning' : 'neutral'}
        />
        <MetricCard
          label="Completed"
          value={completedCount}
          note="Confirmed warehouse intake"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
        />
      </div>

      <DataTable
        data={filteredReceipts}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search receipts by number, PO, supplier..."
        searchPredicate={(r, q) =>
          [
            r.number,
            poMap.get(r.purchaseOrderId)?.number,
            supplierMap.get(r.supplierId),
            warehouseMap.get(r.warehouseId),
            r.status,
          ]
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
              { label: 'Completed', value: 'completed' },
            ],
          },
        ]}
        exportFilename="goods-receipts"
        emptyTitle="No goods receipts logged"
        emptyDescription="Create a goods receipt linked to an approved purchase order when stock arrives at a warehouse."
        emptyAction={
          <button type="button" className="primary-button" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Log Goods Receipt
          </button>
        }
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => !saving && setModalOpen(false)}>
          <div
            className="modal-card max-w-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gr-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 id="gr-modal-title" className="text-base font-semibold text-foreground">
                  Create Goods Receipt
                </h2>
                <p className="text-xs text-muted-foreground">
                  Select a purchase order to auto-fill vendor and warehouse details.
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close goods receipt modal"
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
              <FormSection title="Receiving Reference">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="gr-po" className="mb-1 block text-xs font-medium text-foreground">
                      Purchase Order *
                    </label>
                    {pos.length > 0 ? (
                      <select
                        id="gr-po"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.purchaseOrderId}
                        onChange={(e) => handleSelectPo(e.target.value)}
                        required
                      >
                        <option value="">Select purchase order...</option>
                        {pos.map((po) => (
                          <option key={po.id} value={po.id}>
                            {po.number} · {supplierMap.get(po.supplierId) ?? 'Supplier'} ({po.status})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="gr-po"
                        placeholder="Purchase Order ID"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.purchaseOrderId}
                        onChange={(e) => setForm({ ...form, purchaseOrderId: e.target.value })}
                        required
                      />
                    )}
                  </div>

                  <div>
                    <label htmlFor="gr-sup" className="mb-1 block text-xs font-medium text-foreground">
                      Supplier *
                    </label>
                    {suppliers.length > 0 ? (
                      <select
                        id="gr-sup"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.supplierId}
                        onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                        required
                      >
                        <option value="">Select supplier...</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="gr-sup"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.supplierId}
                        onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                        required
                      />
                    )}
                  </div>

                  <div>
                    <label htmlFor="gr-wh" className="mb-1 block text-xs font-medium text-foreground">
                      Warehouse *
                    </label>
                    {warehouses.length > 0 ? (
                      <select
                        id="gr-wh"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.warehouseId}
                        onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                        required
                      >
                        <option value="">Select warehouse...</option>
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="gr-wh"
                        className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                        value={form.warehouseId}
                        onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                        required
                      />
                    )}
                  </div>

                  <div>
                    <label htmlFor="gr-date" className="mb-1 block text-xs font-medium text-foreground">
                      Received Date
                    </label>
                    <input
                      id="gr-date"
                      type="date"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={form.receivedDate}
                      onChange={(e) => setForm({ ...form, receivedDate: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="gr-notes" className="mb-1 block text-xs font-medium text-foreground">
                    Inspection Notes
                  </label>
                  <textarea
                    id="gr-notes"
                    rows={2}
                    placeholder="Waybill number, condition notes, or discrepancy details..."
                    className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </FormSection>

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
                  {saving ? 'Logging...' : 'Create Goods Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(receiveTarget)}
        title="Confirm Goods Receipt"
        description={`Mark goods receipt ${receiveTarget?.number} as completed? This finalizes warehouse intake confirmation.`}
        confirmLabel="Confirm Receipt"
        busy={receiving}
        onConfirm={handleConfirmReceive}
        onClose={() => setReceiveTarget(null)}
      />
    </StandaloneShell>
  );
}
