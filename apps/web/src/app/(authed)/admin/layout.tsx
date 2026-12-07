import { requireSession } from '../../../lib/server-session';
import { AdminFooter } from './_components/admin-footer';
import { AdminHeader } from './_components/admin-header';
import './_styles/admin-chrome.css';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireSession({ staff: true });

  return (
    <div className="vv-product-shell min-h-screen bg-paper text-neutral-900 flex flex-col">
      <AdminHeader />
      <main className="adm-main">{children}</main>
      <AdminFooter />
    </div>
  );
}
