'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Percent, Plus, Star, X } from 'lucide-react';
import {
  createTaxRate,
  getShellContext,
  listTaxRates,
  updateTaxRate as updateTaxRateAction,
} from '@/app/actions/finance';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type TaxRate = {
  id: string;
  name: string;
  rate: number | string;
  type: string;
  isDefault?: boolean;
  isActive?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  description?: string | null;
};

export default function TaxRatesPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    name: '',
    rate: '',
    type: 'vat',
    isDefault: false,
    isActive: true,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: '',
    description: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, rows] = await Promise.all([getShellContext(), listTaxRates()]);
      setShell(ctx);
      setTaxRates(rows as TaxRate[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tax configuration.');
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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await createTaxRate({
        name: form.name,
        rate: form.rate,
        type: form.type,
        isDefault: form.isDefault,
        isActive: form.isActive,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || undefined,
        description: form.description || undefined,
      });
      setModalOpen(false);
      setForm({
        name: '',
        rate: '',
        type: 'vat',
        isDefault: false,
        isActive: true,
        effectiveFrom: new Date().toISOString().slice(0, 10),
        effectiveTo: '',
        description: '',
      });
      setToast('Tax rate created.');
      await loadData();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Failed to create tax rate.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleTaxRate(
    id: string,
    updates: { isActive?: boolean; isDefault?: boolean },
  ) {
    setError(null);
    try {
      await updateTaxRateAction({ id, ...updates });
      setToast('Tax configuration updated.');
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update tax rate.');
    }
  }

  const filteredRates = useMemo(() => {
    if (typeFilter === 'all') return taxRates;
    return taxRates.filter((tr) => tr.type === typeFilter);
  }, [taxRates, typeFilter]);

  const activeCount = taxRates.filter((t) => t.isActive !== false).length;
  const defaultRate = taxRates.find((t) => t.isDefault);

  const columns: DataColumn<TaxRate>[] = [
    {
      id: 'name',
      header: 'Tax Name',
      sortable: true,
      sortValue: (t) => t.name,
      csvValue: (t) => t.name,
      cell: (t) => (
        <div>
          <div className="flex items-center gap-2 font-medium text-foreground">
            <span>{t.name}</span>
            {t.isDefault && (
              <span className="inline-flex items-center gap-1 rounded border border-[var(--jt-info-border)] bg-[var(--jt-info-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--jt-info-fg)]">
                <Star className="h-2.5 w-2.5" />
                Default
              </span>
            )}
          </div>
          {t.description && (
            <div className="text-[11px] text-muted-foreground">{t.description}</div>
          )}
        </div>
      ),
    },
    {
      id: 'rate',
      header: 'Rate',
      align: 'right',
      sortable: true,
      sortValue: (t) => Number(t.rate),
      csvValue: (t) => `${Number(t.rate)}%`,
      cell: (t) => <span className="tabular-nums font-semibold text-foreground">{Number(t.rate)}%</span>,
    },
    {
      id: 'type',
      header: 'Category',
      sortable: true,
      sortValue: (t) => t.type,
      csvValue: (t) => t.type.toUpperCase(),
      cell: (t) => <span className="uppercase text-xs font-medium text-muted-foreground">{t.type}</span>,
    },
    {
      id: 'effective',
      header: 'Effective Window',
      csvValue: (t) => `${t.effectiveFrom || '—'} to ${t.effectiveTo || 'Open'}`,
      cell: (t) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {t.effectiveFrom || '—'} {t.effectiveTo ? `→ ${t.effectiveTo}` : '→ Ongoing'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (t) => (t.isActive !== false ? 'active' : 'inactive'),
      csvValue: (t) => (t.isActive !== false ? 'active' : 'inactive'),
      cell: (t) => <StatusBadge status={t.isActive !== false ? 'active' : 'inactive'} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (t) => {
        const active = t.isActive !== false;
        return (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              className="row-action"
              onClick={() => toggleTaxRate(t.id, { isActive: !active })}
            >
              {active ? 'Deactivate' : 'Activate'}
            </button>
            <button
              type="button"
              className="row-action"
              onClick={() => toggleTaxRate(t.id, { isDefault: !t.isDefault })}
            >
              {t.isDefault ? 'Unset Default' : 'Set Default'}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="tax-rates"
      breadcrumbs={[{ label: 'Finance' }, { label: 'Tax Rates' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Finance Configuration"
        title="Tax Rates & Fiscal Rules"
        description="Configure VAT, withholding, and excise rates with effective dates and default invoice assignment."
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
            Add Tax Rate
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
          label="Configured Rules"
          value={taxRates.length}
          note="Across VAT, withholding & excise"
          icon={<Percent className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Active Rates"
          value={activeCount}
          note="Selectable on transactions"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
        />
        <MetricCard
          label="Default Rate"
          value={defaultRate ? `${Number(defaultRate.rate)}%` : 'None'}
          note={defaultRate ? defaultRate.name : 'Assign a default rate'}
          icon={<Star className="h-4 w-4" />}
          tone="teal"
        />
      </div>

      <DataTable
        data={filteredRates}
        columns={columns}
        rowKey={(t) => t.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search tax rates by name, category, or rate..."
        searchPredicate={(t, q) =>
          [t.name, t.type, t.description, String(t.rate)]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        filters={[
          {
            id: 'type',
            label: 'Filter by tax type',
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              { label: 'All tax types', value: 'all' },
              { label: 'VAT', value: 'vat' },
              { label: 'Withholding', value: 'withholding' },
              { label: 'Excise', value: 'excise' },
              { label: 'Other', value: 'other' },
            ],
          },
        ]}
        exportFilename="tax-rates"
        emptyTitle="No tax rates configured"
        emptyDescription="Add statutory VAT, withholding, or excise tax rules for your invoices and purchase orders."
        emptyAction={
          <button type="button" className="primary-button" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Tax Rate
          </button>
        }
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => !saving && setModalOpen(false)}>
          <div
            className="modal-card max-w-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tax-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 id="tax-modal-title" className="text-base font-semibold text-foreground">
                  Create Tax Rate
                </h2>
                <p className="text-xs text-muted-foreground">
                  Define a new fiscal rate and effective period for {shell?.activeBusiness?.name}.
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close tax modal"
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
              <FormSection title="Rate Definition">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tax-name" className="mb-1 block text-xs font-medium text-foreground">
                      Tax Name *
                    </label>
                    <input
                      id="tax-name"
                      type="text"
                      placeholder="e.g. Standard VAT 18%"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                      minLength={2}
                      maxLength={160}
                    />
                  </div>
                  <div>
                    <label htmlFor="tax-rate" className="mb-1 block text-xs font-medium text-foreground">
                      Rate (%) *
                    </label>
                    <input
                      id="tax-rate"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground tabular-nums"
                      value={form.rate}
                      onChange={(e) => setForm({ ...form, rate: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="tax-type" className="mb-1 block text-xs font-medium text-foreground">
                      Tax Type *
                    </label>
                    <select
                      id="tax-type"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      required
                    >
                      <option value="vat">VAT</option>
                      <option value="withholding">Withholding</option>
                      <option value="excise">Excise</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tax-from" className="mb-1 block text-xs font-medium text-foreground">
                      Effective From *
                    </label>
                    <input
                      id="tax-from"
                      type="date"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={form.effectiveFrom}
                      onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="tax-to" className="mb-1 block text-xs font-medium text-foreground">
                      Effective To (optional)
                    </label>
                    <input
                      id="tax-to"
                      type="date"
                      className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                      value={form.effectiveTo}
                      onChange={(e) => setForm({ ...form, effectiveTo: e.target.value })}
                    />
                  </div>
                  <div className="flex items-end pb-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        checked={form.isDefault}
                        onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                        className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                      />
                      Set as default business tax rate
                    </label>
                  </div>
                </div>
                <div>
                  <label htmlFor="tax-desc" className="mb-1 block text-xs font-medium text-foreground">
                    Description
                  </label>
                  <textarea
                    id="tax-desc"
                    rows={2}
                    placeholder="Statutory reference or applicability notes..."
                    className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                  {saving ? 'Creating...' : 'Create Tax Rate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StandaloneShell>
  );
}
