/**
 * (authed) — session-protected application routes.
 * Shared product styling is scoped to the portal and admin shells; onboarding
 * and authentication flows keep their dedicated presentation.
 */
import type { Metadata } from 'next';
import './_styles/product-refresh.css';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthedLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
