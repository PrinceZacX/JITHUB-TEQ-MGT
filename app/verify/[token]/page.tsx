import Link from 'next/link';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { verifyReceipt } from '@/app/actions/finance';

export const dynamic = 'force-dynamic';

export default async function VerifyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await verifyReceipt({ token: token || '' });

  if (!result || !result.valid) {
    return <InvalidReceipt />;
  }

  return <ValidReceipt receipt={result} />;
}

function ValidReceipt({ receipt }: { receipt: any }) {
  const isVoided = receipt.status === 'voided';
  return (
    <main className="verify-page">
      <div className="verify-card">
        <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--jt-forest)] font-heading text-sm font-bold text-[#5EEAD4]">
              J
            </span>
            <div>
              <div className="font-heading text-xs font-bold tracking-wider text-foreground">
                JITHUB<span className="text-[var(--jt-teal)]">-</span>TEQ
              </div>
              <div className="text-[10px] text-muted-foreground">Digital Receipt Registry</div>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
              isVoided
                ? 'border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] text-[var(--jt-danger-fg)]'
                : 'border-[var(--jt-success-border)] bg-[var(--jt-success-bg)] text-[var(--jt-success-fg)]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isVoided ? 'Voided Receipt' : 'Verified Authentic'}
          </span>
        </div>

        <h1 className="text-lg font-semibold text-foreground">Receipt Verification</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Cryptographic verification against the issuing entity ledger.
        </p>

        <dl className="mt-5 divide-y divide-border/70 rounded-lg border border-border bg-muted/20 text-xs">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <dt className="text-muted-foreground">Receipt Number</dt>
            <dd className="font-mono font-semibold text-foreground">{receipt.number}</dd>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <dt className="text-muted-foreground">Issuing Organisation</dt>
            <dd className="font-medium text-foreground">{receipt.businessName}</dd>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <dt className="text-muted-foreground">Payment Date</dt>
            <dd className="tabular-nums text-foreground">
              {new Date(receipt.paidAt).toLocaleDateString('en-GB')}
            </dd>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="tabular-nums font-semibold text-foreground">
              UGX {Number(receipt.amount).toLocaleString()}
            </dd>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="capitalize font-semibold text-foreground">{receipt.status}</dd>
          </div>
          {receipt.reference && (
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="font-mono text-foreground">{receipt.reference}</dd>
            </div>
          )}
        </dl>

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          Issued by {receipt.businessName}. Voided receipts are no longer valid payment
          confirmations.
        </p>
      </div>
    </main>
  );
}

function InvalidReceipt() {
  return (
    <main className="verify-page">
      <div className="verify-card text-center">
        <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-lg bg-[var(--jt-danger-bg)] text-[var(--jt-danger-fg)]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <span className="inline-flex items-center rounded-md border border-[var(--jt-danger-border)] bg-[var(--jt-danger-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--jt-danger-fg)]">
          Invalid Verification Token
        </span>
        <h1 className="mt-3 text-lg font-semibold text-foreground">Receipt Not Found</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          We could not match this verification link to an active receipt. The link may be expired,
          altered, or invalid.
        </p>
        <div className="mt-5">
          <Link href="/sign-in" className="button-secondary">
            Return to JITHUB-TEQ
          </Link>
        </div>
      </div>
    </main>
  );
}
