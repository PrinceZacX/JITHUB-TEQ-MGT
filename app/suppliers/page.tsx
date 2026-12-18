'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Edit3,
  Plus,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import {
  createSupplier,
  getShellContext,
  listSuppliers,
  reactivateSupplier,
  suspendSupplier,
  updateSupplier,
} from '@/app/actions/finance';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { ConfirmDialog } from '@/components/erp/ConfirmDialog';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type SupplierRow = {
  id: string;
  name: string;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  category: string | null;
  creditLimit: string | null;
  creditTermsDays: string | null;
  status: string;
  createdAt: string | Date;
};

const EMPTY_FORM = {
  name: '',
  legalName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: 'Uganda',
  category: '',
  creditLimit: '',
  creditTermsDays: '30',
};

export default function SuppliersPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmTarget, setConfirmTarget] = useState<SupplierRow | null>(null);
  const [toggling, setToggling] = useState(false);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, sups] = await Promise.all([getShellContext(), listSuppliers()]);
      setShell(ctx);
      setSuppliers(sups as SupplierRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load supplier register.');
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

  const openCreate = () => {
    setEditingSupplier(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (supplier: SupplierRow) => {
    setEditingSupplier(supplier);
    setForm({
      name: supplier.name || '',
      legalName: supplier.legalName || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: '',
      city: supplier.city || '',
      country: supplier.country || 'Uganda',
      category: supplier.category || '',
      creditLimit: supplier.creditLimit ? String(Number(supplier.creditLimit)) : '',
      creditTermsDays: supplier.creditTermsDays ? String(supplier.creditTermsDays) : '0',
    });
    setFormError('');
    setModalOpen(true);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingSupplier) {
        await updateSupplier({
          id: editingSupplier.id,
          name: form.name,
          legalName: form.legalName,
          email: form.email,
          phone: form.phone,
          address: form.address || undefined,
          city: form.city,
          country: form.country,
          category: form.category,
          creditLimit: form.creditLimit || undefined,
          creditTermsDays: form.creditTermsDays || undefined,
        });
        setToast(`Supplier "${form.name.trim()}" updated.`);
      } else {
        await createSupplier(form);
        setToast(`Supplier "${form.name.trim()}" added.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save supplier.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmToggle() {
    if (!confirmTarget) return;
    setToggling(true);
    try {
      if (confirmTarget.status === 'active') {
        await suspendSupplier({ id: confirmTarget.id });
        setToast(`Suspended "${confirmTarget.name}".`);
      } else {
        await reactivateSupplier({ id: confirmTarget.id });
        setToast(`Reactivated "${confirmTarget.name}".`);
      }
      setConfirmTarget(null);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update supplier status.');
    } finally {
      setToggling(false);
    }
  }

  const filteredSuppliers = useMemo(() => {
    if (statusFilter === 'all') return suppliers;
    return suppliers.filter((s) => s.status === statusFilter);
  }, [suppliers, statusFilter]);

  const activeCount = suppliers.filter((s) => s.status === 'active').length;
  const suspendedCount = suppliers.filter((s) => s.status === 'suspended').length;
  const currency = shell?.activeBusiness?.currency ?? 'UGX';

  const columns: DataColumn<SupplierRow>[] = [
    {
      id: 'name',
      header: 'Supplier',
      sortable: true,
      sortValue: (s) => s.name,
      csvValue: (s) => s.name,
      cell: (s) => (
        <div>
          <div className="font-medium text-foreground">{s.name}</div>
          {(s.legalName || s.category) && (
            <div className="text-[11px] text-muted-foreground">
              {[s.legalName, s.category].filter(Boolean).join(' · ')}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'contact',
      header: 'Contact',
      csvValue: (s) => [s.email, s.phone].filter(Boolean).join(' | '),
      cell: (s) => (
        <div className="text-xs">
          <div className="text-foreground">{s.email || '—'}</div>
          <div className="text-muted-foreground">{s.phone || 'No phone'}</div>
        </div>
      ),
    },
    {
      id: 'location',
      header: 'Location',
      sortable: true,
      sortValue: (s) => [s.city, s.country].filter(Boolean).join(', '),
      csvValue: (s) => [s.city, s.country].filter(Boolean).join(', '),
      cell: (s) => (
        <span className="text-xs text-muted-foreground">
          {[s.city, s.country].filter(Boolean).join(', ') || '—'}
        </span>
      ),
    },
    {
      id: 'terms',
      header: 'Credit Terms',
      align: 'right',
      sortable: true,
      sortValue: (s) => Number(s.creditTermsDays ?? 0),
      csvValue: (s) => `${s.creditTermsDays ?? 0} days`,
      cell: (s) => (
        <div className="text-right">
          <div className="tabular-nums text-xs font-medium text-foreground">
            {Number(s.creditTermsDays ?? 0)} days
          </div>
          {Number(s.creditLimit ?? 0) > 0 && (
            <div className="tabular-nums text-[11px] text-muted-foreground">
              Limit {currency} {Number(s.creditLimit).toLocaleString()}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (s) => s.status,
      csvValue: (s) => s.status,
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (s) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            className="row-action inline-flex items-center gap-1"
            onClick={() => openEdit(s)}
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>
          <button
            type="button"
            className={`row-action ${s.status === 'active' ? 'danger' : ''}`}
            onClick={() => setConfirmTarget(s)}
          >
            {s.status === 'active' ? 'Suspend' : 'Reactivate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="suppliers"
      breadcrumbs={[{ label: 'Procurement' }, { label: 'Suppliers' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Procurement Directory"
        title="Suppliers & Vendors"
        description="Maintain approved vendors, payment terms, credit limits, and procurement eligibility for purchase orders."
        actions={
          <button type="button" className="primary-button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Supplier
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
          label="Total Suppliers"
          value={suppliers.length}
          note="Registered vendor accounts"
          icon={<Truck className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Active Vendors"
          value={activeCount}
          note="Cleared for purchase orders"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
        />
        <MetricCard
          label="Suspended"
          value={suspendedCount}
          note="Blocked from new orders"
          icon={<ShieldAlert className="h-4 w-4" />}
          tone={suspendedCount > 0 ? 'danger' : 'neutral'}
        />
      </div>

      <DataTable
        data={filteredSuppliers}
        columns={columns}
        rowKey={(s) => s.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search suppliers by name, email, city, category..."
        searchPredicate={(s, q) =>
          [s.name, s.legalName, s.email, s.phone, s.city, s.country, s.category]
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
              { label: 'Active', value: 'active' },
              { label: 'Suspended', value: 'suspended' },
              { label: 'Inactive', value: 'inactive' },
            ],
          },
        ]}
        exportFilename="suppliers-register"
        emptyTitle="No suppliers registered"
        emptyDescription="Add your first vendor to start issuing purchase orders and recording goods receipts."
        emptyAction={
          <button type="button" className="primary-button" onClick={openCreate}>
            <Building2 className="h-4 w-4" />
            Register Supplier
          </button>
        }
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => !saving && setModalOpen(false)}>
          <div
            className="modal-card max-w-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="supplier-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 id="supplier-modal-title" className="text-base font-semibold text-foreground">
                  {editingSupplier ? 'Edit Supplier' : 'Register New Supplier'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Vendor contact details and credit policy for {shell?.activeBusiness?.name}
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close supplier modal"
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
              <FormSection title="Vendor Identity">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sup-name" className="mb-1 block text-xs font-medium text-foreground">
                      Trading Name *
                    </label>
                    <input
                      id="sup-name"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-legal" className="mb-1 block text-xs font-medium text-foreground">
                      Legal Name
                    </label>
                    <input
                      id="sup-legal"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.legalName}
                      onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-category" className="mb-1 block text-xs font-medium text-foreground">
                      Category
                    </label>
                    <input
                      id="sup-category"
                      placeholder="e.g. Hardware, Packaging, Logistics"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-email" className="mb-1 block text-xs font-medium text-foreground">
                      Email
                    </label>
                    <input
                      id="sup-email"
                      type="email"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
              </FormSection>

              <FormSection title="Address & Commercial Terms">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sup-phone" className="mb-1 block text-xs font-medium text-foreground">
                      Phone
                    </label>
                    <input
                      id="sup-phone"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-city" className="mb-1 block text-xs font-medium text-foreground">
                      City
                    </label>
                    <input
                      id="sup-city"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-country" className="mb-1 block text-xs font-medium text-foreground">
                      Country
                    </label>
                    <input
                      id="sup-country"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-address" className="mb-1 block text-xs font-medium text-foreground">
                      Street Address
                    </label>
                    <input
                      id="sup-address"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-limit" className="mb-1 block text-xs font-medium text-foreground">
                      Credit Limit ({currency})
                    </label>
                    <input
                      id="sup-limit"
                      type="number"
                      min="0"
                      step="0.01"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground tabular-nums"
                      value={form.creditLimit}
                      onChange={(e) => setForm({ ...form, creditLimit: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-terms" className="mb-1 block text-xs font-medium text-foreground">
                      Credit Terms (days)
                    </label>
                    <input
                      id="sup-terms"
                      type="number"
                      min="0"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground tabular-nums"
                      value={form.creditTermsDays}
                      onChange={(e) => setForm({ ...form, creditTermsDays: e.target.value })}
                    />
                  </div>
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
                  {saving ? 'Saving...' : editingSupplier ? 'Save Changes' : 'Create Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.status === 'active' ? 'Suspend Supplier' : 'Reactivate Supplier'}
        description={
          confirmTarget?.status === 'active'
            ? `Suspending "${confirmTarget?.name}" prevents new purchase orders until reactivated.`
            : `Reactivating "${confirmTarget?.name}" restores procurement eligibility.`
        }
        confirmLabel={confirmTarget?.status === 'active' ? 'Suspend Supplier' : 'Reactivate'}
        destructive={confirmTarget?.status === 'active'}
        busy={toggling}
        onConfirm={handleConfirmToggle}
        onClose={() => setConfirmTarget(null)}
      />
    </StandaloneShell>
  );
}
