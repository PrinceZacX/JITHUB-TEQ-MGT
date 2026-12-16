'use client';

import { useCallback, useEffect, useState } from 'react';
import { Clock, Edit3, Plus, Shield, Star, Trash2, X } from 'lucide-react';
import { getShellContext } from '@/app/actions/finance';
import {
  createServiceLevelPolicy,
  deleteServiceLevelPolicy,
  listServiceLevelPolicies,
  updateServiceLevelPolicy,
} from '@/app/actions/service-desk';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';
import { ConfirmDialog } from '@/components/erp/ConfirmDialog';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type Priority = 'low' | 'normal' | 'high' | 'critical' | 'urgent';

const PRIORITY_OPTIONS: Priority[] = ['low', 'normal', 'high', 'critical', 'urgent'];

export default function ServiceDeskSettingsPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState<{
    name: string;
    description: string;
    responseMinutes: number;
    resolutionMinutes: number;
    isDefault: boolean;
    appliesToPriorities: Priority[];
    businessHoursOnly: boolean;
    timezone: string;
  }>({
    name: '',
    description: '',
    responseMinutes: 60,
    resolutionMinutes: 480,
    isDefault: false,
    appliesToPriorities: [...PRIORITY_OPTIONS],
    businessHoursOnly: true,
    timezone: 'Africa/Kampala',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, data] = await Promise.all([
        getShellContext(),
        listServiceLevelPolicies(),
      ]);
      setShell(ctx);
      setPolicies(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SLA policies.');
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

  function openCreate() {
    setEditingPolicy(null);
    setForm({
      name: '',
      description: '',
      responseMinutes: 60,
      resolutionMinutes: 480,
      isDefault: false,
      appliesToPriorities: [...PRIORITY_OPTIONS],
      businessHoursOnly: true,
      timezone: 'Africa/Kampala',
    });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(policy: any) {
    setEditingPolicy(policy);
    setForm({
      name: policy.name,
      description: policy.description || '',
      responseMinutes: policy.responseMinutes,
      resolutionMinutes: policy.resolutionMinutes,
      isDefault: Boolean(policy.isDefault),
      appliesToPriorities: policy.appliesToPriorities || [...PRIORITY_OPTIONS],
      businessHoursOnly: policy.businessHoursOnly !== false,
      timezone: policy.timezone || 'Africa/Kampala',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      if (editingPolicy) {
        await updateServiceLevelPolicy({ id: editingPolicy.id, ...form });
        setToast(`Updated SLA policy "${form.name}".`);
      } else {
        await createServiceLevelPolicy(form);
        setToast(`Created SLA policy "${form.name}".`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save SLA policy.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteServiceLevelPolicy(deleteTarget.id);
      setToast(`Deleted SLA policy "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete policy.');
    } finally {
      setDeleting(false);
    }
  }

  const defaultPolicy = policies.find((p) => p.isDefault);

  const columns: DataColumn<any>[] = [
    {
      id: 'name',
      header: 'Policy Name',
      sortable: true,
      sortValue: (p) => p.name,
      csvValue: (p) => p.name,
      cell: (p) => (
        <div>
          <div className="flex items-center gap-2 font-medium text-foreground">
            <span>{p.name}</span>
            {p.isDefault && <StatusBadge status="active" label="Default" />}
          </div>
          {p.description && (
            <div className="text-[11px] text-muted-foreground">{p.description}</div>
          )}
        </div>
      ),
    },
    {
      id: 'response',
      header: 'First Response',
      align: 'right',
      sortable: true,
      sortValue: (p) => Number(p.responseMinutes),
      csvValue: (p) => `${p.responseMinutes} min`,
      cell: (p) => <span className="tabular-nums font-medium">{p.responseMinutes} min</span>,
    },
    {
      id: 'resolution',
      header: 'Resolution Target',
      align: 'right',
      sortable: true,
      sortValue: (p) => Number(p.resolutionMinutes),
      csvValue: (p) => `${p.resolutionMinutes} min`,
      cell: (p) => <span className="tabular-nums font-medium">{p.resolutionMinutes} min</span>,
    },
    {
      id: 'schedule',
      header: 'Coverage',
      csvValue: (p) => `${p.businessHoursOnly ? 'Business Hours' : '24/7'} (${p.timezone})`,
      cell: (p) => (
        <div className="text-xs">
          <div className="text-foreground">{p.businessHoursOnly ? 'Business Hours' : '24/7'}</div>
          <div className="text-[11px] text-muted-foreground">{p.timezone}</div>
        </div>
      ),
    },
    {
      id: 'priorities',
      header: 'Priorities',
      csvValue: (p) => (p.appliesToPriorities || []).join(', '),
      cell: (p) => (
        <span className="text-xs capitalize text-muted-foreground">
          {(p.appliesToPriorities || []).join(', ') || 'All'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      hideable: false,
      cell: (p) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            className="row-action inline-flex items-center gap-1"
            onClick={() => openEdit(p)}
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>
          {!p.isDefault && (
            <button
              type="button"
              className="row-action danger inline-flex items-center gap-1"
              onClick={() => setDeleteTarget(p)}
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="service-desk-settings"
      breadcrumbs={[{ label: 'Service Desk', href: '/service-desk' }, { label: 'SLA & Policies' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Service Level Governance"
        title="SLA & Escalation Policies"
        description="Define response and resolution targets by ticket priority, working hours, and regional timezone."
        actions={
          <button type="button" className="primary-button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create Policy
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
          label="Active SLA Policies"
          value={policies.length}
          note="Configured support tiers"
          icon={<Shield className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Default Policy"
          value={defaultPolicy?.name || 'None'}
          note="Applied when no SLA is specified"
          icon={<Star className="h-4 w-4" />}
          tone="teal"
        />
        <MetricCard
          label="Default Response SLA"
          value={defaultPolicy ? `${defaultPolicy.responseMinutes} min` : '—'}
          note={defaultPolicy ? `${defaultPolicy.resolutionMinutes} min resolution` : 'Set a default policy'}
          icon={<Clock className="h-4 w-4" />}
          tone="success"
        />
      </div>

      <DataTable
        data={policies}
        columns={columns}
        rowKey={(p) => p.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search SLA policies..."
        exportFilename="sla-policies"
        emptyTitle="No SLA policies configured"
        emptyDescription="Create your first SLA policy to enforce response and resolution timelines."
        emptyAction={
          <button type="button" className="primary-button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create SLA Policy
          </button>
        }
      />

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => !submitting && setModalOpen(false)}>
          <div
            className="modal-card max-w-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sla-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 id="sla-modal-title" className="text-base font-semibold text-foreground">
                  {editingPolicy ? 'Edit SLA Policy' : 'Create SLA Policy'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Configure response targets and priority scope.
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                aria-label="Close SLA modal"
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
              <FormSection title="Policy Targets">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sla-name" className="mb-1 block text-xs font-medium text-foreground">
                      Policy Name *
                    </label>
                    <input
                      id="sla-name"
                      type="text"
                      required
                      placeholder="e.g. Enterprise Priority Support"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sla-tz" className="mb-1 block text-xs font-medium text-foreground">
                      Timezone
                    </label>
                    <input
                      id="sla-tz"
                      type="text"
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                      value={form.timezone}
                      onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="sla-resp" className="mb-1 block text-xs font-medium text-foreground">
                      First Response Target (minutes) *
                    </label>
                    <input
                      id="sla-resp"
                      type="number"
                      min={1}
                      required
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground tabular-nums"
                      value={form.responseMinutes}
                      onChange={(e) =>
                        setForm({ ...form, responseMinutes: parseInt(e.target.value, 10) || 60 })
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="sla-res" className="mb-1 block text-xs font-medium text-foreground">
                      Resolution Target (minutes) *
                    </label>
                    <input
                      id="sla-res"
                      type="number"
                      min={1}
                      required
                      className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground tabular-nums"
                      value={form.resolutionMinutes}
                      onChange={(e) =>
                        setForm({ ...form, resolutionMinutes: parseInt(e.target.value, 10) || 480 })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sla-desc" className="mb-1 block text-xs font-medium text-foreground">
                    Description
                  </label>
                  <textarea
                    id="sla-desc"
                    rows={2}
                    placeholder="Service level scope and escalation rules..."
                    className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </FormSection>

              <FormSection title="Eligibility & Schedule">
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                    <input
                      type="checkbox"
                      checked={form.isDefault}
                      onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                    />
                    Set as default SLA policy for new tickets
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                    <input
                      type="checkbox"
                      checked={form.businessHoursOnly}
                      onChange={(e) => setForm({ ...form, businessHoursOnly: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                    />
                    Count business hours only (exclude nights & weekends)
                  </label>
                </div>

                <div className="pt-1">
                  <div className="mb-1.5 text-xs font-medium text-foreground">
                    Applies to Priorities
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {PRIORITY_OPTIONS.map((p) => (
                      <label key={p} className="flex cursor-pointer items-center gap-1.5 text-xs capitalize text-foreground">
                        <input
                          type="checkbox"
                          checked={form.appliesToPriorities.includes(p)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              appliesToPriorities: e.target.checked
                                ? [...form.appliesToPriorities, p]
                                : form.appliesToPriorities.filter((x) => x !== p),
                            })
                          }
                          className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                        />
                        {p}
                      </label>
                    ))}
                  </div>
                </div>
              </FormSection>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Saving...' : editingPolicy ? 'Save Policy' : 'Create Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete SLA Policy"
        description={`Delete "${deleteTarget?.name}"? Existing tickets already assigned will retain their timestamps, but new tickets cannot use this policy.`}
        confirmLabel="Delete Policy"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </StandaloneShell>
  );
}
