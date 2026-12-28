'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from '@vunvault/ui';
import { can } from '../../../../../lib/permissions';
import { useSession } from '../../../../../lib/session';
import { apiPost } from '../../../../../lib/api';

export function ProductPurchaseButton({ productId }: { productId: string }) {
  const { user } = useSession();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  if (user === null) {
    return (
      <Link className="inline-flex items-center justify-center rounded-lg bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800" href="/login?next=%2Fproducts">
        Sign in to purchase
      </Link>
    );
  }

  if (!can(user, 'billing:manage')) {
    return <span className="text-xs text-neutral-500">Purchases are available to client accounts.</span>;
  }

  const purchase = async () => {
    if (pending) return;
    setPending(true);
    try {
      const response = await apiPost<{
        data: { invoiceId: string; invoiceNumber: string; totalUsdCents: number; settlementCurrency: 'USD' };
      }>(`/api/v1/products/${productId}/purchase`, { productId });
      router.push(`/portal/billing?invoice=${encodeURIComponent(response.data.invoiceId)}`);
    } catch (error) {
      toast({
        kind: 'error',
        title: 'Could not start purchase',
        message: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void purchase()}
      disabled={pending}
      className="inline-flex items-center justify-center rounded-lg bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? 'Preparing invoice…' : 'Buy now'}
    </button>
  );
}
