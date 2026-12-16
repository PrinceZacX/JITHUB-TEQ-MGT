import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getDashboardData, getShellContext } from '@/app/actions/finance';
import { Dashboard } from '@/components/dashboard';
import { NoBusinessPrompt } from '@/components/no-business-prompt';
import type { DashboardSection } from '@/components/erp/ErpShell';

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<{ section?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/sign-in');

  const resolvedParams = searchParams ? await searchParams : {};

  try {
    const [data, shellContext] = await Promise.all([getDashboardData(), getShellContext()]);
    return (
      <Dashboard
        user={{ name: session.user.name, email: session.user.email }}
        data={data}
        shellContext={shellContext}
        initialSection={resolvedParams.section as DashboardSection | undefined}
      />
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load your workspace.';
    if (
      message.toLowerCase().includes('not a member of an active business') ||
      message.toLowerCase().includes('please select a business')
    ) {
      return <NoBusinessPrompt message={message} />;
    }
    throw error;
  }
}
