import type { Metadata } from 'next';
import { ComingSoon } from '../../../components/coming-soon';

/**
 * `/portal` — the client's security reports landing page. The reports
 * feature is not available yet, so the route renders the shared placeholder;
 * the portal layout owns the chrome and the session guard.
 */

export const metadata: Metadata = {
  title: 'Your Security Reports',
  // Authed portal page — never indexable (the an earlier iteration auth-page family rule).
  robots: { index: false },
};

export default function PortalHomePage() {
  return (
    <ComingSoon
      eyebrow="Client Portal"
      title="Your Security Reports"
      body="Penetration test and vulnerability assessment reports released to your organisation will appear here."
    />
  );
}
