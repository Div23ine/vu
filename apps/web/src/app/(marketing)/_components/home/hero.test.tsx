import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CveTicker } from '../cve-ticker';
import { HERO_METRICS, TICKER_ITEMS } from './home-data';
import { Hero } from './hero';

describe('Hero', () => {
  it('renders the headline, positioning, CTA and illustrative-map disclosure', () => {
    render(<Hero />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Find the weaknesses before attackers do.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Africa-rooted · Worldwide defense')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Discuss your security needs' }),
    ).toHaveAttribute('href', '#get-started');
    expect(screen.getByText('ILLUSTRATIVE VIEW')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Example Attack-Surface Map' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not a live customer network or monitoring feed/i),
    ).toBeInTheDocument();
  });

  it('renders service principles instead of unsupported operational metrics', () => {
    render(<Hero />);
    for (const metric of HERO_METRICS) {
      expect(screen.getByText(metric.label)).toBeInTheDocument();
      expect(screen.getByText(metric.value)).toBeInTheDocument();
    }
    expect(screen.queryByText('1,284')).not.toBeInTheDocument();
    expect(screen.queryByText('12,904')).not.toBeInTheDocument();
    expect(screen.queryByText('1.2s')).not.toBeInTheDocument();
    expect(screen.queryByText('SYSTEM STATUS: SECURE')).not.toBeInTheDocument();
  });

  it('renders an accessible illustrative network map with example nodes', () => {
    render(<Hero />);
    const map = screen.getByRole('img', {
      name: /Illustrative network topology/i,
    });
    expect(map).toBeInTheDocument();
    for (const node of [
      'API Gateway',
      'Application',
      'Identity',
      'Edge',
      'Database',
      'Backup',
    ]) {
      expect(screen.getByText(node)).toBeInTheDocument();
    }
  });
});

describe('CveTicker', () => {
  it('shows service focus areas duplicated for the marquee loop', () => {
    render(<CveTicker />);
    expect(TICKER_ITEMS).toHaveLength(4);
    for (const item of TICKER_ITEMS) {
      expect(screen.getAllByText(item.label)).toHaveLength(2);
      expect(screen.getAllByText(item.text)).toHaveLength(2);
    }
  });

  it('exposes only one copy of each service focus area to assistive tech', () => {
    render(<CveTicker />);
    for (const item of TICKER_ITEMS) {
      const copies = screen.getAllByText(item.label);
      const exposed = copies.filter(
        (element) => element.closest('[aria-hidden="true"]') === null,
      );
      expect(exposed).toHaveLength(1);
    }
  });

  it('does not present the service strip as a live CVE feed', () => {
    render(<CveTicker />);
    expect(screen.getByLabelText('VUNVAULT security testing focus areas')).toBeInTheDocument();
    expect(screen.queryByText('CRITICAL')).not.toBeInTheDocument();
    expect(screen.queryByText(/CVE-20/)).not.toBeInTheDocument();
  });
});
