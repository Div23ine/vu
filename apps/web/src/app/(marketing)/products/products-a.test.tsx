import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import ProductsPage from './page';

describe('ProductsPage', () => {
  it('shows an empty catalogue without advertising products or resources', () => {
    render(<ProductsPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'No products or resources available' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/nothing available in the catalogue/i)).toBeInTheDocument();

    expect(document.querySelector('#catalog')).toBeNull();
    expect(document.querySelector('#paid-products')).toBeNull();
    expect(document.querySelector('#free-resources')).toBeNull();
    expect(document.querySelector('#free-tools')).toBeNull();
    expect(document.querySelectorAll('article.vv-prod-card, article.vv-free-card')).toHaveLength(0);
    expect(screen.queryByRole('link', { name: /explore catalog|free tools|buy now|download/i })).toBeNull();
  });
});
