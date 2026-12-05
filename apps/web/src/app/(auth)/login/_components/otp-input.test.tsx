import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OtpInput, OTP_LENGTH } from './otp-input';

function ControlledOtp({ onComplete = vi.fn() }: { onComplete?: (code: string) => void }) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  return <OtpInput digits={digits} onChange={setDigits} onComplete={onComplete} />;
}

describe('OtpInput', () => {
  it('exposes one native one-time-code field for iOS AutoFill', () => {
    render(<ControlledOtp />);
    const inputs = screen.getAllByRole('textbox');

    expect(inputs).toHaveLength(OTP_LENGTH);
    expect(inputs[0]).toHaveAttribute('autocomplete', 'one-time-code');
    expect(inputs[0]).toHaveAttribute('maxlength', '6');
    for (const input of inputs.slice(1)) {
      expect(input).toHaveAttribute('autocomplete', 'off');
      expect(input).toHaveAttribute('maxlength', '1');
    }
  });

  it('distributes a full six-digit native AutoFill insertion across the slots', () => {
    const onComplete = vi.fn();
    render(<ControlledOtp onComplete={onComplete} />);
    const inputs = screen.getAllByRole('textbox');

    fireEvent.change(inputs[0] as HTMLInputElement, { target: { value: '381629' } });

    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '3', '8', '1', '6', '2', '9',
    ]);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('381629');
  });

  it('supports partial multi-digit insertion and ignores non-digits', () => {
    render(<ControlledOtp />);
    const inputs = screen.getAllByRole('textbox');

    fireEvent.change(inputs[0] as HTMLInputElement, { target: { value: '4a27' } });

    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '4', '2', '7', '', '', '',
    ]);
  });

  it('continues to support typing one digit at a time', () => {
    const onComplete = vi.fn();
    render(<ControlledOtp onComplete={onComplete} />);
    const inputs = screen.getAllByRole('textbox');

    for (let index = 0; index < OTP_LENGTH; index += 1) {
      fireEvent.change(inputs[index] as HTMLInputElement, {
        target: { value: String(index + 1) },
      });
    }

    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1', '2', '3', '4', '5', '6',
    ]);
    expect(onComplete).toHaveBeenCalledWith('123456');
  });
});
