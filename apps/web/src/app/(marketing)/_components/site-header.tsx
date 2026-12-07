'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isStaffRole } from '../../../lib/permissions';
import { useSession } from '../../../lib/session';
import { MobileMenu, type NavItem } from './mobile-menu';
import { openScanner } from './scanner/open-scanner';
import '../_styles/design-system.css';

/* The brand block is a static operator SVG from `/public`; `next/image`
 * refuses SVGs without `dangerouslyAllowSVG`, so the markup stays direct.
 * The mark itself is untouched identity: same file, same proportions. */
/* eslint-disable @next/next/no-img-element */

/**
 * Marketing header — fixed, on every `(marketing)` page, on the dark ground.
 *
 * The nav is data-driven: one `NAV_ITEMS` list feeds the desktop row and the
 * mobile sheet (`MobileMenu`). The active item is the current route
 * (`aria-current="page"`). The login link is replaced by the session profile
 * chip when a session exists — and while the session query is still loading,
 * `Login` stays on screen so the row never shifts.
 *
 * The primary action (`Run a free scan`) reads word-for-word wherever it is
 * offered: here, in the hero, and in the footer close. It flips the scanner
 * dialog store through the same `vunvault:open-scanner` event the footer and
 * `data-vv-open-scanner` elements have always used, so the dialog contract is
 * unchanged.
 */

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Products', href: '/products' },
  { label: 'Services', href: '/services' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Academy', href: '/academy' },
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
];

export function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const { user, isLoading } = useSession();
  const [scrolled, setScrolled] = useState(false);

  // The bar firms up after the visitor scrolls: a dark glass ground and a
  // hairline border arrive together. One passive listener on mount.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showChip = !isLoading && user !== null;
  const profileHref =
    user !== null && isStaffRole(user.role) ? '/admin/profile' : '/portal/profile';
  const initial = user?.fullName.charAt(0).toUpperCase() ?? 'U';

  return (
    <header className={`gx-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="gx-header-inner gx-wrap">
        <Link href="/" className="gx-brand" aria-label="VUNVAULT home">
          <img src="/brand/logo.svg" alt="" width={34} height={34} />
          <span className="gx-brand-word">VUNVAULT</span>
        </Link>

        <nav className="gx-nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="gx-nav-link"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="gx-header-actions">
          {showChip ? (
            <Link
              href={profileHref}
              className="gx-login-link"
              aria-label={`Signed in as ${user?.fullName ?? 'client'} — open your profile`}
            >
              {initial}
            </Link>
          ) : (
            <Link href="/login" className="gx-login-link">
              Client login
            </Link>
          )}
          <button
            type="button"
            className="gx-btn gx-btn--solid"
            data-vv-open-scanner
            onClick={openScanner}
          >
            Run a free scan
          </button>
          <MobileMenu items={NAV_ITEMS} />
        </div>
      </div>
    </header>
  );
}
