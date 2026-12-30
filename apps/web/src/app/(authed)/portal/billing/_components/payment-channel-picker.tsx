'use client';

import { cn } from '@vunvault/lib';
import '../_styles/pay-dialog.css';

/**
 * Payment channel picker — real radios inside a native
 * `<fieldset><legend>` group, rendered as the design family's radio cards.
 * USD invoices currently support card payments through Stripe or Paystack.
 * Local-currency rails remain visible but disabled until the settlement model
 * supports KES/NGN payments.
 * The three options are written out statically (like the an earlier iteration signup radio
 * cards): `jsx-a11y/label-has-associated-control` verifies a label's
 * accessible text statically, which dynamic `{expression}` children defeat.
 */

export type PaymentChannelChoice = 'card' | 'paystack_card' | 'mpesa' | 'bank_transfer';

export interface PaymentChannelPickerProps {
  value: PaymentChannelChoice;
  onChange: (channel: PaymentChannelChoice) => void;
  /** False when neither a saved card nor a Stripe key is available. */
  cardAvailable: boolean;
  /** Paystack hosted-card checkout uses the locked NGN quote in this temporary test branch. */
  paystackCardAvailable: boolean;
  disabled?: boolean;
}

export function PaymentChannelPicker({
  value,
  onChange,
  cardAvailable,
  paystackCardAvailable,
  disabled = false,
}: PaymentChannelPickerProps) {
  return (
    <fieldset className="vbb-field vbb-channel-group">
      <legend className="vbb-channel-legend">Pay with</legend>
      <div className="vbb-channel-grid">
        <label className={cn('vbb-channel-card', !cardAvailable && 'is-unavailable')}>
          <input
            type="radio"
            name="vbb-payment-channel"
            value="card"
            aria-label="Card — Visa, Mastercard — processed by Stripe"
            checked={value === 'card'}
            disabled={disabled || !cardAvailable}
            onChange={() => onChange('card')}
          />
          <span className="vbb-channel-body">
            <span className="vbb-channel-dot" aria-hidden="true" />
            <span className="vbb-channel-text">
              <span className="vbb-channel-title">Card</span>
              <span className="vbb-channel-sub">Visa, Mastercard — processed by Stripe</span>
            </span>
          </span>
        </label>

        <label className={cn('vbb-channel-card', !paystackCardAvailable && 'is-unavailable')}>
          <input
            type="radio"
            name="vbb-payment-channel"
            value="paystack_card"
            aria-label="Paystack card — hosted NGN checkout (temporary test)"
            checked={value === 'paystack_card'}
            disabled={disabled || !paystackCardAvailable}
            onChange={() => onChange('paystack_card')}
          />
          <span className="vbb-channel-body">
            <span className="vbb-channel-dot" aria-hidden="true" />
            <span className="vbb-channel-text">
              <span className="vbb-channel-title">Paystack card</span>
              <span className="vbb-channel-sub">Secure hosted checkout — NGN (temporary test)</span>
            </span>
          </span>
        </label>

        <label className="vbb-channel-card is-unavailable">
          <input
            type="radio"
            name="vbb-payment-channel"
            value="mpesa"
            aria-label="M-Pesa — unavailable with USD settlement"
            checked={value === 'mpesa'}
            disabled
            onChange={() => onChange('mpesa')}
          />
          <span className="vbb-channel-body">
            <span className="vbb-channel-dot" aria-hidden="true" />
            <span className="vbb-channel-text">
              <span className="vbb-channel-title">M-Pesa</span>
              <span className="vbb-channel-sub">Unavailable with USD settlement</span>
            </span>
          </span>
        </label>

        <label className="vbb-channel-card is-unavailable">
          <input
            type="radio"
            name="vbb-payment-channel"
            value="bank_transfer"
            aria-label="Bank transfer — unavailable with USD settlement"
            checked={value === 'bank_transfer'}
            disabled
            onChange={() => onChange('bank_transfer')}
          />
          <span className="vbb-channel-body">
            <span className="vbb-channel-dot" aria-hidden="true" />
            <span className="vbb-channel-text">
              <span className="vbb-channel-title">Bank transfer</span>
              <span className="vbb-channel-sub">Unavailable with USD settlement</span>
            </span>
          </span>
        </label>
      </div>
    </fieldset>
  );
}
