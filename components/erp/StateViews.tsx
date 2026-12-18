'use client';

import type { ReactNode } from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[var(--jt-radius)] border border-border bg-card px-6 py-12 text-center shadow-[var(--jt-shadow)] ${className}`}
    >
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-lg bg-accent text-accent-foreground">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export function LoadingState({
  rows = 5,
  title = 'Loading workspace data...',
}: {
  rows?: number;
  title?: string;
}) {
  return (
    <div
      className="rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)]"
      aria-busy="true"
      aria-label={title}
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="skeleton-line w-40" />
        <div className="skeleton-line w-24" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center gap-4 border-t border-border/50 pt-3">
            <div className="skeleton-line w-24" />
            <div className="skeleton-line flex-1" />
            <div className="skeleton-line w-28" />
            <div className="skeleton-line w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--jt-radius)] border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-6 py-10 text-center"
    >
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-lg bg-card text-[var(--jt-danger-fg)]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--jt-danger-fg)]">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-foreground/80">{message}</p>
      {onRetry && (
        <button type="button" className="button-secondary mt-4" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
