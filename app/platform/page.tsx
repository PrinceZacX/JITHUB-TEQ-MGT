import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getPlatformDashboardData, getShellContext } from '@/app/actions/finance';
import type { ErpShellContext } from '@/components/erp/ErpShell';
import { PlatformWorkspace } from '@/components/erp/PlatformWorkspace';

export const dynamic = 'force-dynamic';

export default async function PlatformPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/sign-in');

  const data = await getPlatformDashboardData();
  const shellContext: ErpShellContext = await getShellContext().catch(() => ({
    user: {
      id: session.user.id,
      name: session.user.name || session.user.email,
      email: session.user.email,
    },
    role: 'platform_owner',
    isPlatformOwner: true,
    activeBusiness: data.businesses[0]
      ? {
          id: data.businesses[0].id,
          name: data.businesses[0].name,
          currency: data.businesses[0].currency,
          city: data.businesses[0].city,
          country: data.businesses[0].country,
        }
      : null,
    businesses: data.businesses.map((b) => ({
      id: b.id,
      name: b.name,
      currency: b.currency,
      status: b.status,
    })),
  }));

  return <PlatformWorkspace shellContext={shellContext} data={data} />;
}
