import { PUBLIC_FX_CURRENCIES } from '@vunvault/contracts';

/** Display currencies backed by the public FX endpoint. Settlement remains USD. */
export const CURRENCY_OPTIONS = PUBLIC_FX_CURRENCIES;
export type CurrencyOption = (typeof CURRENCY_OPTIONS)[number];
