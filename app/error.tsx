'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <div
        role="alert"
        className="w-full max-w-md rounded-[var(--jt-radius-lg)] border border-border bg-card p-7 text-center shadow-[var(--jt-shadow-md)]"
      >
        <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-lg bg-[var(--jt-danger-bg)] text-[var(--jt-danger-fg)]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-foreground">Something didn&apos;t load</h1>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          We couldn&apos;t load this workspace view right now. Your accounting and transaction
          records remain safe. Please retry or sign in again.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button type="button" className="primary-button" onClick={() => reset()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={() => window.location.assign('/sign-in')}
          >
            Go to sign in
          </button>
        </div>
      </div>
    </div>
  );
}
