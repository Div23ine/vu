// Registers the jest-dom matchers and their Vitest type augmentation.
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@vunvault/lib';
import { mockClientSession, mockStaffSession } from '../../../mocks/handlers/auth';
import { server } from '../../../mocks/server';
import { SiteFooter } from './site-footer';
import { NAV_ITEMS, SiteHeader, isActiveRoute } from './site-header';
import { openScanner, SCANNER_EVENT } from './scanner/open-scanner';
import { FOOTER_COLUMNS } from './footer-data';

/**
 * Marketing chrome tests — second generation.
 *
 * `next/navigation` is mocked to a settable pathname so the active-route
 * behaviour can be exercised without a router. Sessions come from the MSW
 * fixture handlers (401 by default = anonymous). The chrome contract under
 * test: the data-driven nav, the session-aware login chip, the mobile
 * sheet's a11y wiring, the footer's single column set with only published
 * destinations, and the scanner event that every "Run a free scan" control
 * dispatches.
 */

const routeState = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({
  usePathname: () => routeState.pathname,
}));

function renderInProviders(element: React.ReactElement) {
  const queryClient = createQueryClient();
  return render(element, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

beforeEach(() => {
  routeState.pathname = '/';
});

describe('SiteHeader', () => {
  it('renders the primary nav links with the verbatim labels and destinations', () => {
    renderInProviders(<SiteHeader />);
    const primary = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(primary).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(NAV_ITEMS.map((item) => item.label));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      NAV_ITEMS.map((item) => item.href),
    );
  });

  it('marks the current route with aria-current="page"', () => {
    routeState.pathname = '/blog/cve-of-the-week';
    renderInProviders(<SiteHeader />);
    const primary = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(primary).getByRole('link', { name: 'Blog' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(primary).getByRole('link', { name: 'About' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('keeps the primary action out of the nav and offers the scanner beside it', async () => {
    const spy = vi.fn();
    window.addEventListener(SCANNER_EVENT, spy);
    renderInProviders(<SiteHeader />);
    // The action is a button (opens the scanner dialog), worded like the
    // hero's and the footer's.
    await userEvent.click(screen.getByRole('button', { name: 'Run a free scan' }));
    expect(spy).toHaveBeenCalledTimes(1);
    window.removeEventListener(SCANNER_EVENT, spy);
  });

  it('replaces Login with the profile chip once a client session resolves', async () => {
    server.use(
      http.get('*/api/v1/auth/session', () => HttpResponse.json({ data: mockClientSession })),
    );
    renderInProviders(<SiteHeader />);

    // While loading, the Login link stays — no layout shift.
    expect(screen.getByRole('link', { name: 'Client login' })).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Client login' })).toBeNull(),
    );
    const chip = screen.getByRole('link', { name: /Signed in as Jane Wanjiru/ });
    expect(chip).toHaveAttribute('href', '/portal/profile');
    expect(chip).toHaveTextContent('J'); // first letter of "Jane Wanjiru"
  });

  it('points the staff chip at the admin profile', async () => {
    server.use(
      http.get('*/api/v1/auth/session', () => HttpResponse.json({ data: mockStaffSession })),
    );
    renderInProviders(<SiteHeader />);
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /Signed in as/ })).toHaveAttribute(
        'href',
        '/admin/profile',
      ),
    );
  });
});

describe('isActiveRoute', () => {
  it('matches the exact route and route prefixes, not loose substrings', () => {
    expect(isActiveRoute('/products', '/products')).toBe(true);
    expect(isActiveRoute('/products/something', '/products')).toBe(true);
    expect(isActiveRoute('/productsx', '/products')).toBe(false);
    expect(isActiveRoute('/', '/products')).toBe(false);
  });
});

describe('MobileMenu (the mobile sheet)', () => {
  it('toggles aria-expanded with the sheet state, and Escape closes it', async () => {
    const user = userEvent.setup();
    renderInProviders(<SiteHeader />);
    const toggle = screen.getByRole('button', { name: 'Open menu' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'gx-mobile-sheet');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const sheet = screen.getByRole('dialog', { name: 'Site menu' });
    expect(sheet).toBeInTheDocument();
    expect(document.body.classList.contains('nav-open')).toBe(true);

    // The sheet mirrors the nav items.
    const sheetNav = within(sheet).getByRole('navigation', { name: 'Mobile' });
    expect(
      within(sheetNav)
        .getAllByRole('link')
        .map((link) => link.textContent?.replace(/\d{2}$/, '')),
    ).toEqual(NAV_ITEMS.map((item) => item.label));

    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog', { name: 'Site menu' })).toBeNull();
    expect(document.body.classList.contains('nav-open')).toBe(false);
  });

  it('offers the scanner action and the session link at the foot of the sheet', async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    window.addEventListener(SCANNER_EVENT, spy);
    renderInProviders(<SiteHeader />);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Site menu' })).getByRole('button', { name: 'Run a free scan' }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Site menu' })).toBeNull();
    window.removeEventListener(SCANNER_EVENT, spy);
  });
});

describe('SiteFooter', () => {
  it('renders the single column set and the copyright', () => {
    render(<SiteFooter />);
    for (const column of FOOTER_COLUMNS) {
      expect(screen.getByRole('heading', { level: 3, name: column.title })).toBeInTheDocument();
    }
    expect(screen.getByText(/© 2026 VUNVAULT\. All rights reserved\./)).toBeInTheDocument();
  });

  it('maps footer labels onto published routes only', () => {
    render(<SiteFooter />);
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/products');
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute('href', '/pricing');
    expect(screen.getByRole('link', { name: 'About us' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: 'Penetration testing' })).toHaveAttribute(
      'href',
      '/services/penetration-testing',
    );
    expect(screen.getByRole('link', { name: 'SACCO & fintech compliance' })).toHaveAttribute(
      'href',
      '/services/sacco-compliance',
    );
    expect(screen.getByRole('link', { name: 'M-Pesa API security' })).toHaveAttribute(
      'href',
      '/services/mpesa-api-security',
    );
    expect(screen.getByRole('link', { name: 'Request a report' })).toHaveAttribute(
      'href',
      '/contact#contact-form',
    );
    expect(screen.getByRole('link', { name: 'Client portal' })).toHaveAttribute(
      'href',
      '/portal',
    );
    // No placeholder destinations: the retired labels are gone.
    for (const retired of ['Careers', 'Templates', 'Breach Watch', 'News']) {
      expect(screen.queryByRole('link', { name: retired })).toBeNull();
    }
  });

  it('links the legal column to the published policy pages', () => {
    render(<SiteFooter />);
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: 'Terms of service' })).toHaveAttribute(
      'href',
      '/terms',
    );
    expect(screen.getByRole('link', { name: 'Cookie policy' })).toHaveAttribute(
      'href',
      '/cookie-policy',
    );
    expect(screen.getByRole('link', { name: 'Responsible disclosure' })).toHaveAttribute(
      'href',
      '/responsible-disclosure',
    );
    expect(screen.getByRole('link', { name: 'Press office' })).toHaveAttribute(
      'href',
      'mailto:press@vunvault.com',
    );
  });

  it(`dispatches ${SCANNER_EVENT} from Free Security Scan`, async () => {
    const spy = vi.fn();
    window.addEventListener(SCANNER_EVENT, spy);
    render(<SiteFooter />);
    await userEvent.click(screen.getByRole('button', { name: 'Free security scan' }));
    expect(spy).toHaveBeenCalledTimes(1);
    window.removeEventListener(SCANNER_EVENT, spy);
  });
});

describe('openScanner helper', () => {
  it('dispatches the scanner event on window', () => {
    const spy = vi.fn();
    window.addEventListener(SCANNER_EVENT, spy);
    openScanner();
    expect(spy).toHaveBeenCalledTimes(1);
    window.removeEventListener(SCANNER_EVENT, spy);
  });
});
