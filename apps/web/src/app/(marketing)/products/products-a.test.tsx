import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ProductsPage from './page';

describe('ProductsPage', () => {
  it('shows an empty catalogue without product cards, purchases, or resource downloads', () => {
    render(ProductsPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'No products or resources available' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/our catalogue is currently empty/i)).toBeInTheDocument();
    expect(screen.queryByRole('article')).toBeNull();
    expect(screen.queryByRole('button', { name: /buy now/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /download/i })).toBeNull();
  });
});
