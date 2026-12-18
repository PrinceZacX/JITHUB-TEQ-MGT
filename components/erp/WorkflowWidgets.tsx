'use client';

import type { ReactNode } from 'react';
import { Check, Clock, CircleDot } from 'lucide-react';

export function FormSection({
  title,
  description,
  children,
  className = '',
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[var(--jt-radius)] border border-border bg-card p-5 shadow-[var(--jt-shadow)] ${className}`}
    >
      <div className="mb-4 border-b border-border/70 pb-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function TransactionSummary({
  title = 'Transaction Summary',
  rows,
  totalLabel = 'Total',
  totalValue,
}: {
  title?: string;
  rows: Array<{ label: string; value: string }>;
  totalLabel?: string;
  totalValue: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-4">
      <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      <dl className="space-y-2 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="tabular-nums font-medium text-foreground">{row.value}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-2.5 text-sm font-semibold text-foreground">
          <dt>{totalLabel}</dt>
          <dd className="tabular-nums text-[var(--jt-forest)] dark:text-[var(--jt-teal)]">
            {totalValue}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export interface TimelineStep {
  label: string;
  description?: string;
  state: 'completed' | 'current' | 'upcoming';
  timestamp?: string;
}

export function ApprovalTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((step, idx) => (
        <li key={idx} className="flex items-start gap-3">
          <span
            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs ${
              step.state === 'completed'
                ? 'border-[var(--jt-success-border)] bg-[var(--jt-success-bg)] text-[var(--jt-success-fg)]'
                : step.state === 'current'
                  ? 'border-[var(--jt-info-border)] bg-[var(--jt-info-bg)] text-[var(--jt-info-fg)]'
                  : 'border-border bg-muted text-muted-foreground'
            }`}
          >
            {step.state === 'completed' ? (
              <Check className="h-3.5 w-3.5" />
            ) : step.state === 'current' ? (
              <CircleDot className="h-3.5 w-3.5" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">{step.label}</span>
              {step.timestamp && (
                <span className="tabular-nums text-[11px] text-muted-foreground">
                  {step.timestamp}
                </span>
              )}
            </div>
            {step.description && (
              <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ActivityTimeline({
  events,
}: {
  events: Array<{ id: string; title: string; subtitle?: string; timestamp: string }>;
}) {
  if (events.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-muted-foreground">No recorded activity yet.</p>
    );
  }
  return (
    <ul className="divide-y divide-border/70">
      {events.map((ev) => (
        <li key={ev.id} className="flex items-start justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <div className="truncate text-xs font-medium text-foreground">{ev.title}</div>
            {ev.subtitle && (
              <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{ev.subtitle}</div>
            )}
          </div>
          <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">
            {ev.timestamp}
          </span>
        </li>
      ))}
    </ul>
  );
}
