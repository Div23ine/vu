/**
 * Unauthenticated account flows share a focused, secure visual shell.
 * The existing login, signup, invitation, MFA and verification behaviour
 * remains owned by their respective components.
 */
import type { Metadata } from 'next';
import { AuthBackground } from './_components/auth-background';
import './_styles/auth-refresh.css';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="vv-auth-overlay">
      <AuthBackground />
      {children}
    </div>
  );
}
