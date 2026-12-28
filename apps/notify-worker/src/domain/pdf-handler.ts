import { UnrecoverableError } from 'bullmq';
import type { PdfJobPayload } from '@vunvault/contracts';
import { InvoiceDocument } from '../pdf/invoice';
import type { Clock, Logger, NotifyRepo, ObjectWriter, PdfRenderer } from '../ports';

/**
 * PDF-queue handling (Task 90).
 *
 * An `invoice` job carries only a reference id: the worker loads the row,
 * renders, uploads to R2 and stores the key on the row. Rendering is idempotent
 * by key — a retry overwrites the same object — and a missing row is PERMANENT
 * (the producer referenced something that does not exist; three retries will
 * not conjure it). An upload failure is transient and rethrows. A job whose
 * `kind` is not `invoice` is rejected as PERMANENT before anything is read.
 *
 * Keys:
 *   invoices/<number>.pdf    — e.g. invoices/VV-INV-2026-0841.pdf
 */

export const PDF_CONTENT_TYPE = 'application/pdf';

export function invoiceKey(invoiceNumber: string): string {
  return `invoices/${invoiceNumber}.pdf`;
}

export interface PdfHandlerDeps {
  repo: NotifyRepo;
  renderer: PdfRenderer;
  storage: ObjectWriter;
  clock: Clock;
  logger: Logger;
}

export interface PdfOutcome {
  kind: PdfJobPayload['kind'];
  key: string;
  bytes: number;
}

export class PdfHandler {
  private readonly deps: PdfHandlerDeps;

  constructor(deps: PdfHandlerDeps) {
    this.deps = deps;
  }

  async handle(payload: PdfJobPayload): Promise<PdfOutcome> {
    // The contract admits only `invoice`, so this is a runtime guard: a body
    // that reaches the handler with any other kind (a legacy producer, a
    // hand-crafted job) must fail PERMANENTLY rather than pass as an invoice.
    if (payload.kind !== 'invoice') {
      this.deps.logger.error('unsupported pdf job kind', { kind: payload.kind });
      throw new UnrecoverableError(`unsupported_pdf_job_kind:${payload.kind}`);
    }
    return this.handleInvoice(payload.refId);
  }

  private async handleInvoice(invoiceId: string): Promise<PdfOutcome> {
    const invoice = await this.deps.repo.getInvoice(invoiceId);
    if (invoice === null) {
      this.deps.logger.error('invoice row is missing for a pdf job', { invoiceId });
      throw new UnrecoverableError('invoice_missing');
    }

    const generatedAt = this.deps.clock.now().toISOString();
    const bytes = await this.deps.renderer.render(InvoiceDocument({ invoice, generatedAt }));
    const key = invoiceKey(invoice.number);
    await this.deps.storage.put(key, bytes, PDF_CONTENT_TYPE);
    await this.deps.repo.setInvoicePdfKey(invoice.id, key);

    this.deps.logger.info('invoice pdf rendered', { invoiceId, key, bytes: bytes.length });
    return { kind: 'invoice', key, bytes: bytes.length };
  }
}
