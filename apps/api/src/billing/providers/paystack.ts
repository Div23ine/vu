import { createHmac, timingSafeEqual } from 'node:crypto';
import { ProviderError } from '../../providers/error.js';

/**
 * Paystack REST client.
 *
 * API calls use the secret API key. Legacy webhooks use that same key to sign the
 * raw body; modern webhooks use the separate dashboard signing secret and sign
 * `<timestamp>.<raw body>`. Amounts are sent in USD cents.
 */

export const PAYSTACK_BASE_URL = 'https://api.paystack.co';
export const PAYSTACK_CURRENCY = 'USD';
export const DEFAULT_TIMEOUT_MS = 8_000;

export interface PaystackClientOptions {
  secretKey: string;
  /** Dashboard webhook signing secret (`whsec_...`); optional during migration. */
  webhookSecret?: string;
  baseUrl?: string;
  timeoutMs?: number;
  /** Test seam. */
  fetchImpl?: typeof fetch;
}

export interface PaystackTransaction {
  reference: string;
  status: string;
  amount: number;
  currency: string;
  channel: string | null;
  authorization?: {
    authorization_code?: string;
    card_type?: string;
    last4?: string;
    exp_month?: string;
    exp_year?: string;
    bank?: string;
    reusable?: boolean;
    channel?: string;
    signature?: string;
  };
  customer?: { customer_code?: string; email?: string };
}

export class PaystackClient {
  private readonly secretKey: string;
  private readonly webhookSecret: string | undefined;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: PaystackClientOptions) {
    this.secretKey = options.secretKey;
    this.webhookSecret = options.webhookSecret;
    this.baseUrl = options.baseUrl ?? PAYSTACK_BASE_URL;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async initializeTransaction(input: {
    email: string;
    amountUsdCents: number;
    /** Temporary local-currency settlement for the isolated NGN payment test. */
    amountMinor?: number;
    currency?: string;
    reference: string;
    callbackUrl: string;
    channels?: string[];
    metadata?: Record<string, unknown>;
  }): Promise<{ authorizationUrl: string; accessCode: string; reference: string }> {
    const result = await this.request<{
      data: { authorization_url: string; access_code: string; reference: string };
    }>('/transaction/initialize', {
      email: input.email,
      // The caller may override the USD default only with a server-validated
      // locked FX quote; never accept an amount or currency from the browser.
      amount: input.amountMinor ?? input.amountUsdCents,
      currency: input.currency ?? PAYSTACK_CURRENCY,
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: input.channels ?? ['card'],
      metadata: input.metadata ?? {},
    });
    return {
      authorizationUrl: result.data.authorization_url,
      accessCode: result.data.access_code,
      reference: result.data.reference,
    };
  }

  async verifyTransaction(reference: string): Promise<PaystackTransaction> {
    const result = await this.request<{ data: PaystackTransaction }>(
      `/transaction/verify/${encodeURIComponent(reference)}`,
      undefined,
      'GET',
    );
    return result.data;
  }

  async refund(input: {
    transaction: string;
    amountUsdCents: number;
    /** Stable 8–64 character reference; Paystack deduplicates retries by this value. */
    reference: string;
  }): Promise<{ id: string; status: string }> {
    try {
      const result = await this.request<{ data: { id: string | number; status: string } }>('/refund', {
        transaction: input.transaction,
        amount: input.amountUsdCents,
        currency: PAYSTACK_CURRENCY,
        reference: input.reference,
      });
      return { id: String(result.data.id), status: result.data.status };
    } catch (error) {
      // A timeout can happen after Paystack created the refund. Reusing the same
      // reference then returns 409; fetch that refund instead of treating it as a
      // failed payout or issuing a second one.
      if ((error as { code?: string }).code !== 'paystack_409') throw error;
      const existing = await this.request<{
        data: Array<{ id: string | number; reference: string; amount: number; currency: string; status: string }>;
      }>(`/refund?reference=${encodeURIComponent(input.reference)}`, undefined, 'GET');
      const match = existing.data.find((refund) =>
        refund.reference === input.reference &&
        refund.amount === input.amountUsdCents &&
        refund.currency.toUpperCase() === PAYSTACK_CURRENCY
      );
      if (match === undefined) {
        throw new ProviderError('refund_reference_conflict', 'Paystack already used this refund reference for a different refund');
      }
      return { id: String(match.id), status: match.status };
    }
  }

  /**
   * Verify either modern `Paystack-Signature` (timestamped, whsec secret) or the
   * deprecated `X-Paystack-Signature` (legacy API secret). Always signs the exact
   * raw bytes and compares digests in constant time.
   */
  verifyWebhook(rawBody: Buffer, signatureHeader: string, now: Date = new Date()): Record<string, unknown> {
    const modern = /(?:^|,)\s*t=/.test(signatureHeader);
    if (modern) {
      if (this.webhookSecret === undefined || this.webhookSecret.trim() === '') {
        throw new ProviderError('missing_webhook_secret', 'Paystack webhook signing secret is not configured');
      }
      const fields = new Map<string, string[]>();
      for (const part of signatureHeader.split(',')) {
        const separator = part.indexOf('=');
        if (separator < 0) continue;
        const key = part.slice(0, separator).trim();
        const value = part.slice(separator + 1).trim();
        fields.set(key, [...(fields.get(key) ?? []), value]);
      }
      const timestamps = fields.get('t') ?? [];
      const signatures = fields.get('v1') ?? [];
      const timestamp = timestamps[0];
      if (timestamps.length !== 1 || timestamp === undefined || !/^[0-9]+$/.test(timestamp) || signatures.length === 0) {
        throw new ProviderError('invalid_signature', 'Paystack webhook signature header is malformed');
      }
      const seconds = Number(timestamp);
      if (!Number.isSafeInteger(seconds) || Math.abs(Math.floor(now.getTime() / 1000) - seconds) > 300) {
        throw new ProviderError('stale_signature', 'Paystack webhook signature timestamp is outside the 300-second tolerance');
      }
      const expected = createHmac('sha512', this.webhookSecret).update(`${timestamp}.`).update(rawBody).digest();
      const valid = signatures.some((entry) => {
        const separator = entry.indexOf(':');
        if (separator < 1) return false;
        const hex = entry.slice(separator + 1);
        if (!/^[0-9a-f]{128}$/.test(hex)) return false;
        const candidate = Buffer.from(hex, 'hex');
        return candidate.length === expected.length && timingSafeEqual(candidate, expected);
      });
      if (!valid) throw new ProviderError('invalid_signature', 'Paystack webhook signature did not match');
    } else {
      const expected = createHmac('sha512', this.secretKey).update(rawBody).digest();
      const hex = signatureHeader.trim();
      if (!/^[0-9a-f]{128}$/i.test(hex)) {
        throw new ProviderError('invalid_signature', 'Paystack webhook signature header is malformed');
      }
      const candidate = Buffer.from(hex, 'hex');
      if (candidate.length !== expected.length || !timingSafeEqual(candidate, expected)) {
        throw new ProviderError('invalid_signature', 'Paystack webhook signature did not match');
      }
    }
    try {
      return JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
    } catch {
      throw new ProviderError('invalid_payload', 'Paystack webhook body was not JSON');
    }
  }

  private async request<T>(
    path: string,
    body: unknown,
    method: 'GET' | 'POST' = 'POST',
  ): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.secretKey}`,
      Accept: 'application/json',
    };
    const init: RequestInit = { method, headers };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      // Paystack uses the transaction/refund `reference` field in the JSON body;
      // refund retries are deduplicated by that provider-side reference.
      init.body = JSON.stringify(body);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
      });
    } catch (error) {
      const aborted = (error as { name?: string }).name === 'AbortError';
      throw new ProviderError(
        aborted ? 'timeout' : 'network_error',
        aborted
          ? `Paystack request timed out after ${this.timeoutMs} ms`
          : 'Paystack request failed',
        { retryable: true },
      );
    } finally {
      clearTimeout(timer);
    }

    const text = await response.text();
    if (!response.ok) {
      throw new ProviderError(
        `paystack_${response.status}`,
        text.slice(0, 500) || `Paystack responded ${response.status}`,
        { retryable: response.status >= 500 || response.status === 429 },
      );
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ProviderError('invalid_response', 'Paystack returned a non-JSON body');
    }
  }
}
