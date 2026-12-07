// Registers the jest-dom matchers and their Vitest type augmentation.
import '@testing-library/jest-dom/vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@vunvault/lib';
import HomePage from './page';

// The scanner dialog opens from the hero; the assembly renders without it.
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: () => null }),
  usePathname: () => '/',
  useRouter: () => ({ push: () => undefined, replace: () => undefined }),
}));

/**
 * Home route assembly test — second generation.
 *
 * Renders the whole page and pins what the assembly is actually about: the
 * section ORDER (hero → platform → tracks → the engagement moment → who it
 * is for → toolbox → team → pricing → Q&A → contact), the honesty rules
 * (no fixture "live" widgets, no CVE ticker), the single visual effect, and
 * unique element ids across every section.
 */

const EXPECTED_H1_H2_SEQUENCE = [
  'We find the cracks before they do.',
  'One vault for the whole engagement.',
  'Three ways in. One standard of proof.',
  'How an engagement runs',
  'Built for the teams that can’t afford a breach.',
  'The toolbox is free. The training is free.',
  'Eight specialists. Named, not anonymous.',
  'Priced to start, not to surprise.',
  // The buyer Q&A band, mounted after the plan grid it refers to (`#pricing`).
  // The `FAQPage` markup on the page mirrors exactly this section, so its
  // heading belongs in the designed order.
  'Questions buyers actually ask',
  'Reach the team directly.',
];

function renderPage() {
  const queryClient = createQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <HomePage />
    </QueryClientProvider>,
  );
}

describe('home route assembly', () => {
  it('renders every section heading in the design order', () => {
    renderPage();
    const headings = screen
      .getAllByRole('heading')
      .filter((heading) => heading.tagName === 'H1' || heading.tagName === 'H2')
      .map((heading) => heading.textContent ?? '');
    expect(headings).toEqual(EXPECTED_H1_H2_SEQUENCE);
  });

  it('offers the primary action from the hero as a button, worded like the chrome', () => {
    renderPage();
    // At least the hero and the footer-close CTA live on this page; both
    // dispatch the scanner event rather than linking away.
    const ctas = screen.getAllByRole('button', { name: 'Run a free scan' });
    expect(ctas.length).toBeGreaterThanOrEqual(1);
    // The secondary action leads to the platform.
    expect(screen.getByRole('link', { name: 'See the platform' })).toHaveAttribute(
      'href',
      '/products',
    );
  });

  it('mounts the one visual effect and the one scroll moment, nothing else live', () => {
    renderPage();
    // The vault canvas is the page's single effect.
    expect(document.querySelector('.gx-hero-canvas canvas')).not.toBeNull();
    // The engagement moment is the single scroll-driven section.
    expect(document.getElementById('process')).not.toBeNull();
    // The retired fixture widgets are gone for good.
    expect(document.getElementById('get-started')).toBeNull();
    expect(screen.queryByText('Selected Node:')).toBeNull();
    expect(screen.queryByText(/Zero-Day Exploit Tracking/)).toBeNull();
  });

  it('shows the real roster: eight named specialists with photographs', () => {
    renderPage();
    expect(document.querySelectorAll('.gx-team-card')).toHaveLength(8);
    expect(screen.getByText('Esther Haule')).toBeInTheDocument();
    expect(screen.getByText('Inazamam Nizam')).toBeInTheDocument();
  });

  it('renders the three engagement tracks with published destinations', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Penetration testing/ })).toHaveAttribute(
      'href',
      '/services/penetration-testing',
    );
    expect(screen.getByRole('link', { name: /SACCO & fintech compliance/ })).toHaveAttribute(
      'href',
      '/services/sacco-compliance',
    );
    expect(screen.getByRole('link', { name: /M-Pesa API security/ })).toHaveAttribute(
      'href',
      '/services/mpesa-api-security',
    );
  });

  it('has no duplicate element ids across the assembled page', () => {
    renderPage();
    const ids = Array.from(document.querySelectorAll('[id]')).map((element) => element.id);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    expect(duplicates).toEqual([]);
  });

  it('the placeholder route file no longer exists', () => {
    expect(existsSync(resolve(process.cwd(), 'src/app/page.tsx'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/app/(marketing)/page.tsx'))).toBe(true);
  });
});
