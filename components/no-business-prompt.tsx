'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, LogOut, Plus } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { createBusiness } from '@/app/actions/finance';

export function NoBusinessPrompt({ message }: { message: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    city: 'Kampala',
    country: 'Uganda',
    currency: 'UGX',
    email: '',
    phone: '',
    address: '',
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createBusiness({
        name: form.name,
        city: form.city,
        country: form.country,
        currency: form.currency,
        email: form.email || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
      });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create business.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-lg rounded-[var(--jt-radius-lg)] border border-border bg-card p-7 shadow-[var(--jt-shadow-md)]">
        <div className="mb-5 flex items-center gap-3 border-b border-border pb-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--jt-forest)] font-heading text-sm font-bold text-[#5EEAD4]">
            J
          </span>
          <div>
            <div className="font-heading text-xs font-bold tracking-wider text-foreground">
              JITHUB<span className="text-[var(--jt-teal)]">-</span>TEQ
            </div>
            <div className="text-[11px] text-muted-foreground">Intelligent Business Management</div>
          </div>
        </div>

        <div className="mb-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--jt-teal-dark)] dark:text-[var(--jt-teal)]">
            Workspace Setup
          </div>
          <h1 className="mt-1 text-xl font-semibold text-foreground">Create Your Organisation</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            You do not have an active business workspace yet. Register an entity to manage
            invoices, inventory, procurement, and service operations.
          </p>
        </div>

        {message && (
          <p
            role="status"
            className="mb-4 rounded-md border border-[var(--jt-warning-border)] bg-[var(--jt-warning-bg)] px-3 py-2 text-xs text-[var(--jt-warning-fg)]"
          >
            {message}
          </p>
        )}

        {!open ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="primary-button" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Organisation
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={async () => {
                await authClient.signOut();
                router.push('/sign-in');
                router.refresh();
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label htmlFor="nb-name" className="mb-1 block text-xs font-medium text-foreground">
                Organisation Name *
              </label>
              <input
                id="nb-name"
                required
                minLength={2}
                maxLength={160}
                className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="JITHUB-TEQ Ltd"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="nb-city" className="mb-1 block text-xs font-medium text-foreground">
                  City
                </label>
                <input
                  id="nb-city"
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="nb-country" className="mb-1 block text-xs font-medium text-foreground">
                  Country
                </label>
                <input
                  id="nb-country"
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="nb-currency" className="mb-1 block text-xs font-medium text-foreground">
                  Currency
                </label>
                <input
                  id="nb-currency"
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="nb-email" className="mb-1 block text-xs font-medium text-foreground">
                  Business Email
                </label>
                <input
                  id="nb-email"
                  type="email"
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="accounts@company.com"
                />
              </div>
              <div>
                <label htmlFor="nb-phone" className="mb-1 block text-xs font-medium text-foreground">
                  Phone
                </label>
                <input
                  id="nb-phone"
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label htmlFor="nb-address" className="mb-1 block text-xs font-medium text-foreground">
                Address
              </label>
              <input
                id="nb-address"
                className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-3 py-2 text-xs text-[var(--jt-danger-fg)]"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button type="submit" className="primary-button" disabled={busy}>
                <Building2 className="h-4 w-4" />
                {busy ? 'Creating…' : 'Create Organisation'}
              </button>
            </div>
          </form>
        )}

        <p className="mt-5 border-t border-border pt-3 text-[11px] text-muted-foreground">
          Contact your administrator if you expected access to an existing workspace.
        </p>
      </div>
    </main>
  );
}
