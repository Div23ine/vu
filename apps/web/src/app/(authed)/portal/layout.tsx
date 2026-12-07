import { requireSession } from '../../../lib/server-session';
import { can } from '../../../lib/permissions';
import { PortalFooter } from './_components/portal-footer';
import { PortalHeader } from './_components/portal-header';
import { RequestPenTestDialog } from './_components/request-pentest-dialog';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession({});

  return (
    <div className="vv-product-shell min-h-screen bg-paper text-neutral-900 flex flex-col">
      <PortalHeader showUamp={can(session, 'uamp:read')} />
      <main className="flex-1">
        {children}
      </main>
      <PortalFooter />
      <RequestPenTestDialog />
    </div>
  );
}
