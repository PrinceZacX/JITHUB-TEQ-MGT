'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ErpShell,
  WorkspaceLayout,
  type ErpShellContext,
} from '@/components/erp/ErpShell';
import { ErrorState, LoadingState } from '@/components/erp/StateViews';

export function StandaloneShell({
  context,
  activeKey,
  breadcrumbs,
  loading,
  error,
  onRetry,
  children,
}: {
  context: ErpShellContext | null;
  activeKey: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (!context) {
    if (error) {
      return (
        <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
          <ErrorState title="Workspace access required" message={error} onRetry={onRetry} />
          <div className="mt-4 text-center">
            <Link href="/sign-in" className="primary-button">
              Sign In to JITHUB-TEQ
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingState
            rows={loading === false ? 3 : 6}
            title="Loading JITHUB-TEQ workspace..."
          />
        </div>
      </div>
    );
  }

  return (
    <ErpShell context={context} activeKey={activeKey} breadcrumbs={breadcrumbs}>
      <WorkspaceLayout>{children}</WorkspaceLayout>
    </ErpShell>
  );
}
