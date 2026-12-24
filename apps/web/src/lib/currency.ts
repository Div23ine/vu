/** Display currencies backed by the public FX endpoint. Settlement remains USD. */
export const CURRENCY_OPTIONS = ['USD', 'KES', 'NGN', 'GHS', 'ZAR'] as const;
export type CurrencyOption = (typeof CURRENCY_OPTIONS)[number];
