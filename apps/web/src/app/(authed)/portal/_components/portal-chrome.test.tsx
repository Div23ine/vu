// Registers the jest-dom matchers and their Vitest type augmentation.
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@vunvault/lib';
import { PortalHeader } from './portal-header';

/**
 * Portal chrome tests .
 *
 * The header renders the portal's reserved routes, the sign-out action and
 * the mobile drawer. There is no request/booking action in the portal.
 */

const routeState = vi.hoisted(() => ({ pathname: '/portal' }));
vi.mock('next/navigation', () => ({
  usePathname: () => routeState.pathname,
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

function renderHeader() {
  const queryClient = createQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <PortalHeader showUamp={false} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  routeState.pathname = '/portal';
  document.body.className = '';
});

describe('PortalHeader', () => {
  it('renders the four portal nav labels and the sign-out action, and no request action', () => {
    renderHeader();
    const primary = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(primary).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'My Profile',
      'Academy Progress',
      'Billing & Invoices',
      'Password Manager',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/portal/profile',
      '/portal/academy',
      '/portal/billing',
      '/portal/security',
    ]);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request PenTest' })).toBeNull();
  });

  it('marks the active portal route', () => {
    routeState.pathname = '/portal/billing/invoice-42';
    renderHeader();
    const primary = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(primary).getByRole('link', { name: 'Billing & Invoices' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('opens the drawer with the logout item and closes it on Escape', async () => {
    const user = userEvent.setup();
    renderHeader();
    const toggle = screen.getByRole('button', { name: 'Toggle navigation menu' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    const drawer = screen.getByRole('navigation', { name: 'Mobile' });
    expect(within(drawer).getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: '+ Request PenTest' })).toBeNull();

    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
