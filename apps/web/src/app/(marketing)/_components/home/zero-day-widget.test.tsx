import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ZeroDayWidget } from './zero-day-widget';

describe('ZeroDayWidget', () => {
  it('explains the real engagement workflow and scope boundaries', () => {
    render(<ZeroDayWidget />);

    expect(screen.getByText('How an engagement works')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'A clear process. Evidence you can act on.',
      }),
    ).toBeInTheDocument();

    for (const title of ['Agree the scope', 'Test and validate', 'Report what matters']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }

    expect(screen.getByRole('heading', { name: 'Built with your team' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Security is ongoing' })).toBeInTheDocument();
    expect(screen.getByText(/cannot guarantee that every risk has been found/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Exact methods, coverage, deliverables and any retest depend on the written scope/i),
    ).toBeInTheDocument();
  });

  it('does not claim to show live sensors, live CVEs or customer monitoring totals', () => {
    render(<ZeroDayWidget />);

    expect(screen.queryByText('Live')).not.toBeInTheDocument();
    expect(screen.queryByText('Dr. Evelyn Reed')).not.toBeInTheDocument();
    expect(screen.queryByText('412 / 412')).not.toBeInTheDocument();
    expect(screen.queryByText('12,904')).not.toBeInTheDocument();
    expect(screen.queryByText(/CVE-2026-/)).not.toBeInTheDocument();
  });
});
