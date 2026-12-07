'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isStaffRole } from '../../../lib/permissions';
import { useSession } from '../../../lib/session';
import { openScanner } from './scanner/open-scanner';

export interface NavItem {
  label: string;
  href: string;
}

/**
 * Mobile navigation sheet — the second-generation hamburger.
 *
 * The button toggles a full-screen dark glass sheet: primary routes as a
 * numbered display list, the session link and the free-scan action docked at
 * the foot. `aria-expanded` stays in sync, Escape closes, the sheet closes on
 * route change, and `<body>` parks `nav-open` while open (the same body-class
 * contract the design system's dialogs use).
 */
export function MobileMenu({ items }: { items: readonly NavItem[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, isLoading } = useSession();

  // A navigation always closes the sheet.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: Escape closes, and <body> carries `nav-open`.
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('nav-open');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('nav-open');
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const showChip = !isLoading && user !== null;
  const profileHref =
    user !== null && isStaffRole(user.role) ? '/admin/profile' : '/portal/profile';
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className="gx-menu-btn"
        aria-expanded={open}
        aria-controls="gx-mobile-sheet"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M1.5 4h13M1.5 8h13M1.5 12h13"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>

      {open ? (
        <div className="gx-sheet" id="gx-mobile-sheet" role="dialog" aria-modal="true" aria-label="Site menu">
          <div className="gx-sheet-top">
            <span className="gx-mono">VUNVAULT</span>
            <button
              type="button"
              className="gx-menu-btn"
              aria-label="Close menu"
              onClick={close}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>

          <nav className="gx-sheet-nav" aria-label="Mobile">
            {items.map((item, index) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="gx-sheet-link"
                  aria-current={active ? 'page' : undefined}
                  onClick={close}
                >
                  <span>{item.label}</span>
                  <span className="gx-mono">{String(index + 1).padStart(2, '0')}</span>
                </Link>
              );
            })}
          </nav>

          <div className="gx-sheet-actions">
            <button
              type="button"
              className="gx-btn gx-btn--solid gx-btn--lg"
              data-vv-open-scanner
              onClick={() => {
                close();
                openScanner();
              }}
            >
              Run a free scan
            </button>
            {showChip ? (
              <Link href={profileHref} className="gx-btn gx-btn--ghost gx-btn--lg">
                Your profile
              </Link>
            ) : (
              <Link href="/login" className="gx-btn gx-btn--ghost gx-btn--lg">
                Client login
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
