'use client';

import { useRef } from 'react';
import { cn } from '@vunvault/lib';
import '../../_styles/auth.css';

export const OTP_LENGTH = 6;

export interface OtpInputProps {
  digits: string[];
  onChange(digits: string[]): void;
  /** Fired when the sixth digit lands (typing, paste, or native OTP AutoFill). */
  onComplete(code: string): void;
  state?: 'idle' | 'error' | 'ok';
  disabled?: boolean;
}

export function OtpInput({
  digits,
  onChange,
  onComplete,
  state = 'idle',
  disabled = false,
}: OtpInputProps) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const focusBox = (index: number) => {
    boxes.current[index]?.focus();
  };

  const commit = (next: string[]) => {
    onChange(next);
    if (next.length === OTP_LENGTH && next.every((digit) => digit !== '')) {
      onComplete(next.join(''));
    }
  };

  const handleChange = (index: number, raw: string) => {
    const entered = raw.replace(/\D/g, '').slice(0, OTP_LENGTH - index);
    if (entered.length === 0) {
      const next = [...digits];
      next[index] = '';
      commit(next);
      return;
    }

    // iOS Safari's one-time-code AutoFill may insert the entire SMS code into
    // the focused input. Distribute every inserted digit instead of retaining
    // only the last character as the previous segmented implementation did.
    const next = [...digits];
    for (let offset = 0; offset < entered.length; offset += 1) {
      next[index + offset] = entered[offset] as string;
    }
    commit(next);
    focusBox(Math.min(index + entered.length, OTP_LENGTH - 1));
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const next = [...digits];
      if (next[index] !== '') {
        next[index] = '';
        onChange(next);
        return;
      }
      if (index > 0) {
        next[index - 1] = '';
        onChange(next);
        focusBox(index - 1);
      }
      return;
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    }
    if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH - index);
    if (pasted === '') return;
    const next = [...digits];
    for (let offset = 0; offset < pasted.length; offset += 1) {
      next[index + offset] = pasted[offset] as string;
    }
    commit(next);
    focusBox(Math.min(index + pasted.length, OTP_LENGTH - 1));
  };

  return (
    <div
      className="vv-otp-inputs"
      id="vvOtpInputs"
      role="group"
      aria-label="6 digit verification code"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            boxes.current[index] = element;
          }}
          className={cn(
            'vv-otp-digit',
            digit !== '' && state === 'idle' && 'is-filled',
            state === 'error' && digit !== '' && 'is-error',
            state === 'ok' && 'is-ok',
          )}
          type="text"
          inputMode="numeric"
          maxLength={index === 0 ? OTP_LENGTH : 1}
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={index === 0 ? 'Verification code' : `Digit ${index + 1}`}
          value={digit}
          disabled={disabled}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
        />
      ))}
    </div>
  );
}
