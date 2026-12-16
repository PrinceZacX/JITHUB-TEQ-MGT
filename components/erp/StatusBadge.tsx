'use client';

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  FileEdit,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusStyle {
  tone: StatusTone;
  label?: string;
  Icon: typeof CheckCircle2;
}

const STATUS_MAP: Record<string, StatusStyle> = {
  paid: { tone: 'success', label: 'Paid', Icon: CheckCircle2 },
  active: { tone: 'success', label: 'Active', Icon: CheckCircle2 },
  completed: { tone: 'success', label: 'Completed', Icon: CheckCircle2 },
  approved: { tone: 'success', label: 'Approved', Icon: CheckCircle2 },
  accepted: { tone: 'success', label: 'Accepted', Icon: CheckCircle2 },
  received: { tone: 'success', label: 'Received', Icon: CheckCircle2 },
  fulfilled: { tone: 'success', label: 'Fulfilled', Icon: CheckCircle2 },
  resolved: { tone: 'success', label: 'Resolved', Icon: CheckCircle2 },
  closed: { tone: 'neutral', label: 'Closed', Icon: CheckCircle2 },

  issued: { tone: 'info', label: 'Issued', Icon: Send },
  sent: { tone: 'info', label: 'Sent', Icon: Send },
  confirmed: { tone: 'info', label: 'Confirmed', Icon: CheckCircle2 },
  converted: { tone: 'info', label: 'Converted', Icon: Sparkles },
  in_progress: { tone: 'info', label: 'In Progress', Icon: Clock },
  open: { tone: 'info', label: 'Open', Icon: Clock },

  partially_paid: { tone: 'warning', label: 'Partially Paid', Icon: Clock },
  partial: { tone: 'warning', label: 'Partial', Icon: Clock },
  pending: { tone: 'warning', label: 'Pending', Icon: Clock },
  draft: { tone: 'neutral', label: 'Draft', Icon: FileEdit },
  on_hold: { tone: 'warning', label: 'On Hold', Icon: Clock },
  waiting_customer: { tone: 'warning', label: 'Waiting Customer', Icon: Clock },
  medium: { tone: 'warning', label: 'Medium', Icon: Clock },
  high: { tone: 'warning', label: 'High', Icon: AlertTriangle },
  low: { tone: 'neutral', label: 'Low', Icon: Clock },

  overdue: { tone: 'danger', label: 'Overdue', Icon: AlertTriangle },
  cancelled: { tone: 'danger', label: 'Cancelled', Icon: Ban },
  voided: { tone: 'danger', label: 'Voided', Icon: Ban },
  suspended: { tone: 'danger', label: 'Suspended', Icon: ShieldAlert },
  rejected: { tone: 'danger', label: 'Rejected', Icon: Ban },
  expired: { tone: 'danger', label: 'Expired', Icon: AlertTriangle },
  urgent: { tone: 'danger', label: 'Urgent', Icon: AlertTriangle },
  escalated: { tone: 'danger', label: 'Escalated', Icon: ShieldAlert },
  inactive: { tone: 'neutral', label: 'Inactive', Icon: Ban },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  success:
    'border-[var(--jt-success-border)] bg-[var(--jt-success-bg)] text-[var(--jt-success-fg)]',
  warning:
    'border-[var(--jt-warning-border)] bg-[var(--jt-warning-bg)] text-[var(--jt-warning-fg)]',
  danger:
    'border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] text-[var(--jt-danger-fg)]',
  info: 'border-[var(--jt-info-border)] bg-[var(--jt-info-bg)] text-[var(--jt-info-fg)]',
  neutral: 'border-border bg-muted text-muted-foreground',
};

function humanizeStatus(status: string): string {
  return status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({
  status,
  label,
  tone,
  className = '',
}: {
  status: string;
  label?: string;
  tone?: StatusTone;
  className?: string;
}) {
  const key = status.toLowerCase().trim();
  const mapped = STATUS_MAP[key];
  const resolvedTone = tone ?? mapped?.tone ?? 'neutral';
  const Icon = mapped?.Icon ?? Clock;
  const text = label ?? mapped?.label ?? humanizeStatus(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
