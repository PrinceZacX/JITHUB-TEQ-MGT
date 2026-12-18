'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, TicketPlus } from 'lucide-react';
import { getShellContext } from '@/app/actions/finance';
import {
  createServiceTicket,
  listCustomers,
  listServiceLevelPolicies,
} from '@/app/actions/service-desk';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { FormSection } from '@/components/erp/WorkflowWidgets';

type Priority = 'low' | 'normal' | 'high' | 'critical' | 'urgent';

export default function NewServiceTicketPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [policies, setPolicies] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [createdSuccess, setCreatedSuccess] = useState(false);

  const [form, setForm] = useState<{
    customerId: string;
    title: string;
    description: string;
    priority: Priority;
    slaPolicyId: string;
  }>({
    customerId: '',
    title: '',
    description: '',
    priority: 'normal',
    slaPolicyId: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ctx, customersData, policiesData] = await Promise.all([
        getShellContext(),
        listCustomers(),
        listServiceLevelPolicies(),
      ]);
      setShell(ctx);
      setCustomers(customersData as Array<{ id: string; name: string }>);
      setPolicies(policiesData as Array<{ id: string; name: string }>);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ticket form.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!form.customerId) {
      setFormError('Please select a customer.');
      return;
    }
    if (!form.title.trim()) {
      setFormError('Ticket subject is required.');
      return;
    }
    setSubmitting(true);
    try {
      await createServiceTicket({
        customerId: form.customerId,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        priority: form.priority,
        slaPolicyId: form.slaPolicyId || undefined,
      });
      setCreatedSuccess(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <StandaloneShell
      context={shell}
      activeKey="service-desk-tickets"
      breadcrumbs={[
        { label: 'Service Desk', href: '/service-desk' },
        { label: 'Tickets Queue', href: '/service-desk/tickets' },
        { label: 'New Ticket' },
      ]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Support Intake"
        title="Log New Service Ticket"
        description="Assign a customer, priority level, and SLA policy to begin tracking resolution."
        actions={
          <Link href="/service-desk/tickets" className="button-secondary">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Queue
          </Link>
        }
      />

      {createdSuccess ? (
        <div className="mx-auto max-w-xl rounded-[var(--jt-radius)] border border-border bg-card p-8 text-center shadow-[var(--jt-shadow)]">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[var(--jt-success-bg)] text-[var(--jt-success-fg)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Service Ticket Created</h2>
          <p className="mt-1.5 text-xs text-muted-foreground">
            The ticket has been logged in the queue and assigned the selected SLA policy.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href="/service-desk/tickets" className="primary-button">
              View Tickets Queue
            </Link>
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setCreatedSuccess(false);
                setForm({
                  customerId: '',
                  title: '',
                  description: '',
                  priority: 'normal',
                  slaPolicyId: '',
                });
              }}
            >
              Create Another Ticket
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl rounded-[var(--jt-radius)] border border-border bg-card p-6 shadow-[var(--jt-shadow)]">
          {formError && (
            <div className="mb-4 rounded-md border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-3 py-2 text-xs text-[var(--jt-danger-fg)]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormSection title="Case Classification">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="sd-customer" className="mb-1 block text-xs font-medium text-foreground">
                    Customer *
                  </label>
                  <select
                    id="sd-customer"
                    className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                    value={form.customerId}
                    onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                    required
                  >
                    <option value="">Select customer...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sd-priority" className="mb-1 block text-xs font-medium text-foreground">
                    Priority
                  </label>
                  <select
                    id="sd-priority"
                    className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="sd-sla" className="mb-1 block text-xs font-medium text-foreground">
                    SLA Policy
                  </label>
                  <select
                    id="sd-sla"
                    className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                    value={form.slaPolicyId}
                    onChange={(e) => setForm({ ...form, slaPolicyId: e.target.value })}
                  >
                    <option value="">Default SLA Policy</option>
                    {policies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </FormSection>

            <FormSection title="Issue Details">
              <div>
                <label htmlFor="sd-title" className="mb-1 block text-xs font-medium text-foreground">
                  Subject / Title *
                </label>
                <input
                  id="sd-title"
                  type="text"
                  required
                  placeholder="Brief summary of the support issue"
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="sd-desc" className="mb-1 block text-xs font-medium text-foreground">
                  Detailed Description
                </label>
                <textarea
                  id="sd-desc"
                  rows={5}
                  placeholder="Steps to reproduce, affected invoice/order numbers, or client notes..."
                  className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </FormSection>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Link href="/service-desk/tickets" className="button-secondary">
                Cancel
              </Link>
              <button type="submit" className="primary-button" disabled={submitting}>
                <TicketPlus className="h-4 w-4" />
                {submitting ? 'Creating...' : 'Create Ticket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </StandaloneShell>
  );
}
