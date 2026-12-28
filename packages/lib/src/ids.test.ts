import { describe, expect, it } from 'vitest';
import { formatClientCode, formatInvoiceNumber, parseClientCode, parseInvoiceNumber } from './ids';

describe('invoice numbers', () => {
  it('pads the sequence to four digits', () => {
    expect(formatInvoiceNumber(2026, 841)).toBe('VV-INV-2026-0841');
    expect(formatInvoiceNumber(2026, 1)).toBe('VV-INV-2026-0001');
  });

  it('round-trips and rejects malformed input', () => {
    expect(parseInvoiceNumber('VV-INV-2026-0841')).toEqual({ year: 2026, n: 841 });
    expect(parseInvoiceNumber('VV-INV-26-0841')).toBeNull();
    expect(parseInvoiceNumber('VV-INV-2026-84')).toBeNull();
    expect(parseInvoiceNumber('INV-2026-0841')).toBeNull();
  });
});

describe('client codes', () => {
  it('pads to five digits', () => {
    expect(formatClientCode(48210)).toBe('VV-CL-48210');
    expect(formatClientCode(7)).toBe('VV-CL-00007');
  });

  it('round-trips and rejects malformed input', () => {
    expect(parseClientCode('VV-CL-48210')).toBe(48210);
    expect(parseClientCode('VV-CL-4821')).toBeNull();
    expect(parseClientCode('VV-CL-abcde')).toBeNull();
  });
});
