'use client';

import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';

export type MetricTone = 'primary' | 'teal' | 'success' | 'warning' | 'danger' | 'neutral';

const ICON_TONES: Record<MetricTone, string> = {
  primary: 'bg-accent text-accent-foreground',
  teal: 'bg-[var(--jt-info-bg)] text-[var(--jt-info-fg)]',
  success: 'bg-[var(--jt-success-bg)] text-[var(--jt-success-fg)]',
  warning: 'bg-[var(--jt-warning-bg)] text-[var(--jt-warning-fg)]',
  danger: 'bg-[var(--jt-danger-bg)] text-[var(--jt-danger-fg)]',
  neutral: 'bg-muted text-muted-foreground',
};

export function MetricCard({
  label,
  value,
  note,
  icon,
  tone = 'primary',
  onClick,
  actionLabel,
}: {
  label: string;
  value: string | number;
  note?: string;
  icon?: ReactNode;
  tone?: MetricTone;
  onClick?: () => void;
  actionLabel?: string;
}) {
  const content = (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {icon && (
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ${ICON_TONES[tone]}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
      <div>
        <div className="tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {value}
        </div>
        {(note || actionLabel) && (
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">{note}</span>
            {actionLabel && (
              <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--jt-teal-dark)] dark:text-[var(--jt-teal)]">
                {actionLabel}
                <ArrowUpRight className="h-3 w-3" />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group w-full rounded-[var(--jt-radius)] border border-border bg-card p-4 text-left shadow-[var(--jt-shadow)] transition-colors hover:border-[var(--jt-teal)]/50 hover:bg-card/90"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="rounded-[var(--jt-radius)] border border-border bg-card p-4 shadow-[var(--jt-shadow)]">
      {content}
    </div>
  );
}
