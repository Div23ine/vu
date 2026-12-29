import { asExecutor } from '../audit/repo.js';

/**
 * Per-year invoice counters.
 *
 * The counter lives in the billing schema (see packages/db/sql/0032_invoice_numbers.sql).
 * Allocate it through the schema-qualified database helper inside the caller's
 * transaction. This avoids depending on the connection's search_path and keeps
 * concurrent allocations atomic; a rolled-back invoice does not burn a number.
 */

export const INVOICE_NUMBER_PREFIX = 'VV-INV';
export const INVOICE_NUMBER_PADDING = 4;

export interface InvoiceNumber {
  /** e.g. `VV-INV-2026-0842`. */
  formatted: string;
  year: number;
  counter: number;
}

export async function nextInvoiceNumber(tx: unknown, year: number): Promise<InvoiceNumber> {
  const executor = asExecutor(tx);
  const rows = await executor.unsafe<Array<{ last: number }>>(
    'select billing.next_invoice_counter($1) as last',
    [year],
  );
  const counter = Number(rows[0]?.last ?? 1);
  return { formatted: formatInvoiceNumber(year, counter), year, counter };
}

export function formatInvoiceNumber(year: number, counter: number): string {
  return `${INVOICE_NUMBER_PREFIX}-${year}-${String(counter).padStart(INVOICE_NUMBER_PADDING, '0')}`;
}
