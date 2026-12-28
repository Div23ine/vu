import { requireSession } from '../../../lib/server-session';
import { can } from '../../../lib/permissions';
import { PortalFooter } from './_components/portal-footer';
import { PortalHeader } from './_components/portal-header';

/**
 * `(authed)/portal` — the client portal: `/portal`, `/portal/billing`,
 * `/portal/security` (Password Manager), `/portal/profile`, `/portal/advisories`,
 * `/portal/studio`, `/portal/academy`, `/portal/scanner`.
 *
 * an earlier iteration chrome: the server-side session guard runs first (`requireSession`
 * redirects anonymous visitors to `/login`), then the sticky header and the footer.
 *
 * Staff sessions are allowed through — they may preview the portal; no
 * redirect.
 */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession({});

  return (
    <div className="min-h-screen bg-paper text-neutral-900 flex flex-col">
      <PortalHeader showUamp={can(session, 'uamp:read')} />
      <main className="flex-1">{children}</main>
      <PortalFooter />
    </div>
  );
}
