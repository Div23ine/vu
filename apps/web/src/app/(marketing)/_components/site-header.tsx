'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isStaffRole } from '../../../lib/permissions';
import { useSession } from '../../../lib/session';
import { MobileMenu, type NavItem } from './mobile-menu';
import '../_styles/chrome.css';

/* The brand block is a static operator SVG from `/public`; `next/image`
 * refuses SVGs without `dangerouslyAllowSVG`, and the markup must stay
 * pixel-identical to the design (tile `w-9 h-9 rounded-xl bg-black`,
 * wordmark `tracking-wider`) — an earlier iteration's `Logo` differs (gradient tile,
 * 0.14em tracking), so the spec's escape hatch applies: markup direct. */
/* eslint-disable @next/next/no-img-element */

/**
 * Marketing header — sticky, on every `(marketing)` page.
 *
 * The nav is data-driven: one `NAV_ITEMS` list feeds both the desktop row and
 * the mobile drawer (rendered by `MobileMenu`). The active item is the current
 * route (`aria-current="page"`). The `Login` link is replaced by the session
 * profile chip when a session exists — and while the session query is still
 * loading, `Login` stays on screen so the row never shifts.
 *
 * Redesign notes: the row is quieter and sharper than the pill nav it
 * replaces — links carry an animated underline that slides in from the left
 * on hover and stays for the current route, the wordmark gains a little
 * breathing room, and the bar itself reacts to scroll (`data-scrolled`)
 * by firming up its border and picking up a hairline shadow. The logo block,
 * labels, destinations and session behaviour are untouched.
 */

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'About Us', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Blog', href: '/blog' },
  { label: 'Products', href: '/products' },
  { label: 'Contact', href: '/contact' },
];

const LINK_BASE = 'nav-link';

export function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const { user, isLoading } = useSession();
  const [scrolled, setScrolled] = useState(false);

  // The bar firms up after the visitor scrolls: hairline border darkens, a
  // soft shadow appears, the row tightens. One listener, passive, bound on
  // mount; `prefers-reduced-motion` visitors get the same state changes — only
  // the CSS transition between them is collapsed by the global fallback.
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
    <header className="vv-site-header" data-scrolled={scrolled}>
      <div className="vv-site-header-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="vv-brand group flex items-center gap-3 shrink-0"
          aria-label="VUNVAULT home"
        >
          <span className="w-9 h-9 rounded-xl bg-black flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform duration-300">
            <img src="/brand/logo.svg" alt="VUNVAULT" className="w-6 h-6 object-contain" />
          </span>
          <span className="font-extrabold text-xl md:text-2xl tracking-wider text-neutral-900 group-hover:opacity-80 transition-opacity">
            VUNVAULT
          </span>
        </Link>

        <nav
          className="hidden md:flex items-center gap-5 lg:gap-7 min-w-0 overflow-x-auto no-scrollbar py-3"
          aria-label="Primary"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={LINK_BASE}
              >
                {item.label}
              </Link>
            );
          })}
          {showChip ? (
            <Link href={profileHref} className="nav-profile">
              <span className="nav-profile-avatar" aria-hidden="true">
                {initial}
              </span>
              <span className="nav-profile-label">Profile</span>
            </Link>
          ) : (
            <Link href="/login" className="nav-link nav-link--login">
              Login
            </Link>
          )}
        </nav>

        <MobileMenu items={NAV_ITEMS} />
      </div>
    </header>
  );
}
