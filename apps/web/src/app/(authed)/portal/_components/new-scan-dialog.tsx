'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send } from 'lucide-react';
import { SCAN_TYPE_LABELS, type ScanType } from '@vunvault/contracts';
import { cn, isApiError } from '@vunvault/lib';
import { Dialog, DialogContent, DialogDescription, DialogTitle, toast } from '@vunvault/ui';
import { useCreateScan } from '../_hooks/use-scans';
import '../_styles/scans.css';

/**
 * Self-service scan request. The customer explicitly attests that they own
 * the target or have permission to test it. The API records the authenticated
 * actor, timestamp and policy version before enqueueing the job.
 */

const TARGET_NOT_ALLOWED =
  'That target cannot be scanned. Internal and private addresses require an engagement lead.';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
] as const;

const ENVIRONMENT_OPTIONS = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
] as const;

const SCAN_TYPE_ORDER = (Object.keys(SCAN_TYPE_LABELS) as ScanType[]).filter(
  (scanType) => scanType === 'external' || scanType === 'api',
);

const newScanSchema = z.object({
  targetHost: z.string().trim().min(3),
  scanType: z.enum(SCAN_TYPE_ORDER as [ScanType, ...ScanType[]]),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  environment: z.enum(['production', 'staging']).optional(),
  scopeNotes: z.string().max(1000).optional(),
  confirmAuthorisation: z.boolean().refine(
    (value) => value,
    'Confirm that you own this target or have permission to test it.',
  ),
});

type NewScanFormValues = z.input<typeof newScanSchema>;

export interface NewScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewScanDialog({ open, onOpenChange }: NewScanDialogProps) {
  const createScan = useCreateScan();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewScanFormValues>({
    resolver: zodResolver(newScanSchema),
    defaultValues: {
      targetHost: '',
      scanType: 'external',
      priority: 'medium',
      environment: 'production',
      scopeNotes: '',
      confirmAuthorisation: false,
    },
  });

  const pending = isSubmitting || createScan.isPending;

  const close = () => {
    onOpenChange(false);
    reset();
    setFormError('');
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError('');
    if (!values.confirmAuthorisation) {
      setFormError('Confirm that you own this target or have permission to test it.');
      return;
    }
    try {
      // The server persists the attestation using the authenticated session.
      const job = await createScan.mutateAsync({
        targetHost: values.targetHost,
        scanType: values.scanType,
        priority: values.priority,
        ...(values.environment !== undefined ? { environment: values.environment } : {}),
        ...(values.scopeNotes !== undefined && values.scopeNotes !== ''
          ? { scopeNotes: values.scopeNotes }
          : {}),
        confirmAuthorisation: true,
      });
      toast({
        kind: 'ok',
        title: 'Scan requested',
        message: `Job ${job.jobCode} is queued. Results will appear here when the scan finishes.`,
      });
      close();
    } catch (submitError) {
      if (isApiError(submitError) && submitError.code === 'authorisation_required') {
        setFormError('Confirm that you own this target or have permission to test it.');
        return;
      }
      if (isApiError(submitError) && submitError.code === 'target_not_allowed') {
        setFormError(TARGET_NOT_ALLOWED);
        return;
      }
      // Authored fallback (the spec pins copy for the two 422s only).
      toast({ kind: 'crit', title: 'Scan request failed', message: 'Please try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="vps-dialog-card" hideClose={false}>
        <span className="vps-eyebrow">New engagement</span>
        <DialogTitle className="mt-3 text-lg font-extrabold tracking-[-0.01em] text-ink">
          New scan request
        </DialogTitle>
        <DialogDescription className="mt-1 text-[0.78rem] leading-relaxed text-ink-muted">
          Only scan systems you own or are authorised to test.
        </DialogDescription>

        <form className="vps-form mt-4" onSubmit={onSubmit} noValidate>
          <div className="vps-field">
            <label htmlFor="vps-target">Target</label>
            <input
              id="vps-target"
              className={cn('vps-input', errors.targetHost !== undefined && 'is-invalid')}
              type="text"
              placeholder="app.example.co.ke"
              autoComplete="off"
              aria-invalid={errors.targetHost !== undefined}
              {...register('targetHost')}
            />
            <span className="vps-error" role="alert">
              {errors.targetHost?.message}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
            <div className="vps-field">
              <label htmlFor="vps-scan-type">Scan type</label>
              <select id="vps-scan-type" className="vps-select" {...register('scanType')}>
                {SCAN_TYPE_ORDER.map((scanType) => (
                  <option key={scanType} value={scanType}>
                    {SCAN_TYPE_LABELS[scanType]}
                  </option>
                ))}
              </select>
            </div>
            <div className="vps-field">
              <label htmlFor="vps-priority">Priority</label>
              <select id="vps-priority" className="vps-select" {...register('priority')}>
                {PRIORITY_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="vps-field">
            <label htmlFor="vps-environment">Environment</label>
            <select id="vps-environment" className="vps-select" {...register('environment')}>
              {ENVIRONMENT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="vps-field">
            <label htmlFor="vps-scope-notes">Scope notes</label>
            <textarea
              id="vps-scope-notes"
              className="vps-textarea"
              rows={3}
              {...register('scopeNotes')}
            />
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-line p-3 text-sm">
            <input type="checkbox" className="mt-1" {...register('confirmAuthorisation')} />
            <span>
              I confirm that I own this target or have explicit permission from its owner to
              conduct the selected security scan. I understand that testing systems without
              permission is prohibited.
            </span>
          </label>
          <span className="vps-error" role="alert">
            {errors.confirmAuthorisation?.message}
          </span>

          {formError !== '' ? (
            <p className="vps-error" role="alert" aria-live="polite">
              {formError}
            </p>
          ) : null}

          <div className="vps-modal-actions">
            <p className="vps-dialog-note">
              Your confirmation is recorded with your account and the scan request.
            </p>
            <button type="button" className="vps-btn vps-btn--ghost" onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              className="vps-btn vps-btn--primary"
              id="vps-scan-submit"
              disabled={pending}
              aria-busy={pending}
            >
              {pending ? (
                <span className="vps-btn-spinner" aria-hidden="true" />
              ) : (
                <Send size={14} aria-hidden="true" />
              )}
              <span>Request scan</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
