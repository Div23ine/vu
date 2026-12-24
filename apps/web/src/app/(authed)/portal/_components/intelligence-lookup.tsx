'use client';

import { useState, type FormEvent } from 'react';
import { apiPost, isApiError } from '../../../../lib/api';
import {
  downloadInvestigationPdf,
  type InvestigationResult,
  type InvestigationType,
} from './intelligence-report-pdf';

const TYPE_LABELS: Record<InvestigationType, string> = {
  ip: 'IP address',
  domain: 'Domain',
  bitcoin: 'Bitcoin wallet',
  evm: 'EVM wallet / contract',
};

export function IntelligenceLookup() {
  const [type, setType] = useState<InvestigationType>('ip');
  const [target, setTarget] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [result, setResult] = useState<InvestigationResult | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [pdfPending, setPdfPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setResult(null);
    setPending(true);
    try {
      const response = await apiPost<{ data: InvestigationResult }>(
        '/api/v1/intelligence/investigations',
        {
          type,
          target: target.trim(),
          policyAccepted: accepted,
          policyVersion: 'intelligence-v1',
        },
      );
      setResult(response.data);
    } catch (cause) {
      setError(
        isApiError(cause) ? cause.message : 'The lookup could not be completed. Please try again.',
      );
    } finally {
      setPending(false);
    }
  }

  async function downloadPdf() {
    if (result === null || pdfPending) return;
    setError('');
    setPdfPending(true);
    try {
      await downloadInvestigationPdf(result);
    } catch {
      setError('The PDF could not be generated in this browser. Please try again or use another browser.');
    } finally {
      setPdfPending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-strong">
          Intelligence workspace
        </span>
        <h2 className="mt-2 text-xl font-extrabold tracking-tight text-neutral-950">
          Investigate an identifier
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-600">
          Enrich public IP, domain and blockchain identifiers. Results show source availability
          and distinguish public labels from verified ownership.
        </p>
      </div>

      <form onSubmit={submit} className="grid gap-4 md:grid-cols-[190px_minmax(0,1fr)_auto] md:items-end">
        <label className="grid gap-2 text-sm font-semibold text-neutral-800">
          Investigation type
          <select
            value={type}
            onChange={(event) => setType(event.target.value as InvestigationType)}
            className="h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm"
          >
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm font-semibold text-neutral-800">
          Target identifier
          <input
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            required
            maxLength={256}
            autoComplete="off"
            placeholder={
              type === 'ip' ? '1.1.1.1' :
              type === 'domain' ? 'example.com' :
              type === 'bitcoin' ? 'Bitcoin mainnet address' :
              '0x...'
            }
            className="h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={pending || !accepted || target.trim().length === 0}
          className="h-11 rounded-lg bg-neutral-950 px-5 text-sm font-bold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? 'Investigating…' : 'Investigate'}
        </button>

        <label className="flex gap-3 text-xs leading-5 text-neutral-600 md:col-span-3">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            className="mt-1 size-4 shrink-0 accent-neutral-900"
          />
          <span>
            I have read and accept the VUNVAULT Intelligence Policy. I understand this lookup
            uses publicly accessible registration, DNS and blockchain information, and that
            attribution may be incomplete or uncertain.
          </span>
        </label>
      </form>

      {error ? (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="mt-6 grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-neutral-950">Investigation result</h3>
              <span className="text-xs text-neutral-500">{new Date(result.observedAt).toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={downloadPdf}
              disabled={pdfPending}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-bold text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
            >
              {pdfPending ? 'Preparing PDF…' : 'Download PDF'}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ResultCard title="Summary" value={result.summary} />
            <ResultCard title="Attribution" value={result.attribution} />
          </div>
          <div className="rounded-xl border border-neutral-200 p-4">
            <h4 className="text-sm font-bold text-neutral-900">Data sources</h4>
            <ul className="mt-2 flex flex-wrap gap-2">
              {result.sources.map((source) => (
                <li key={source.name} className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-700">
                  {source.name}: {source.status}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-5 text-neutral-500">{result.disclaimer}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ResultCard({ title, value }: { title: string; value: Record<string, unknown> }) {
  return (
    <div className="min-w-0 rounded-xl border border-neutral-200 p-4">
      <h4 className="mb-2 text-sm font-bold text-neutral-900">{title}</h4>
      <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs leading-5 text-neutral-700">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
