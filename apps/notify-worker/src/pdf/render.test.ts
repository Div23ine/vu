import { describe, expect, it } from 'vitest';
import { renderToBuffer } from '@react-pdf/renderer';
import { ReactPdfRenderer } from '../adapters/renderer';
import { InvoiceDocument } from './invoice';
import type { InvoiceView } from '../ports';

/**
 * The real renderer runs here — a broken layout must fail CI, not the first
 * customer invoice. Helvetica is one of the PDF standard fonts, so no font
 * files are fetched and the render is fully offline.
 */

const INVOICE: InvoiceView = {
  id: '11111111-1111-4111-8111-111111111111',
  number: 'VV-INV-2026-0841',
  orgName: 'Horizon SACCO',
  orgClientCode: 'VV-HZN-001',
  title: 'Full Scope API PenTest',
  detail: 'Enterprise Retainer · 12 endpoints · retest included',
  status: 'pending',
  issuedAt: new Date('2026-09-24T09:14:00.000Z'),
  dueAt: new Date('2026-10-08T09:14:00.000Z'),
  settlementCurrency: 'USD',
  lines: [
    { description: 'API penetration test', quantity: 1, unitUsdCents: 249900 },
    { description: 'Retest window', quantity: 2, unitUsdCents: 25000 },
  ],
};

describe('real renders', () => {
  it('renders the invoice document to a real PDF', async () => {
    const buffer = await renderToBuffer(
      InvoiceDocument({ invoice: INVOICE, generatedAt: '2026-09-24T15:00:00.000Z' }),
    );
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(buffer.length).toBeGreaterThan(1000);
  }, 30_000);

  it('the renderer adapter returns the same bytes as a Uint8Array', async () => {
    const renderer = new ReactPdfRenderer();
    const bytes = await renderer.render(
      InvoiceDocument({ invoice: INVOICE, generatedAt: '2026-09-24T15:00:00.000Z' }),
    );
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(String.fromCharCode(bytes[0] ?? 0, bytes[1] ?? 0, bytes[2] ?? 0, bytes[3] ?? 0)).toBe(
      '%PDF',
    );
  }, 30_000);
});
