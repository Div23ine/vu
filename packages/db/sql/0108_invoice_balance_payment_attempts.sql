-- Payment captures reference payment_attempts.id, not invoices.id.
-- Resolve those captures back to their invoice so invoice_balances reflects
-- settled money and the webhook can mark invoices paid and grant entitlements.
-- Preserve the legacy invoice-reference shape for any older captured entries.
--
-- SECURITY INVOKER ensures the public view respects the underlying table RLS.

create or replace view public.invoice_balances
with (security_invoker = true)
as
with line_totals as (
  select il.invoice_id,
         sum(il.quantity * il.unit_usd_cents)::bigint as total_usd_cents
    from public.invoice_lines il
   group by il.invoice_id
),
paid_totals as (
  select case
           when je.reference_type = 'payment_attempt' then pa.invoice_id
           else je.reference_id
         end as invoice_id,
         sum(ll.amount_usd_cents)::bigint as paid_usd_cents
    from public.journal_entries je
    join public.ledger_lines ll on ll.entry_id = je.id
    join public.ledger_accounts la on la.id = ll.account_id
    left join public.payment_attempts pa
      on je.reference_type = 'payment_attempt'
     and pa.id = je.reference_id
   where je.kind = 'payment_captured'
     and la.code = 'accounts_receivable'
     and ll.direction = 'credit'
     and (
       (je.reference_type = 'invoice' and je.reference_id is not null)
       or (je.reference_type = 'payment_attempt' and pa.invoice_id is not null)
     )
   group by case
              when je.reference_type = 'payment_attempt' then pa.invoice_id
              else je.reference_id
            end
)
select i.id as invoice_id,
       coalesce(lt.total_usd_cents, 0::bigint) as total_usd_cents,
       coalesce(pt.paid_usd_cents, 0::bigint) as paid_usd_cents,
       greatest(
         coalesce(lt.total_usd_cents, 0::bigint) - coalesce(pt.paid_usd_cents, 0::bigint),
         0::bigint
       ) as outstanding_usd_cents
  from public.invoices i
  left join line_totals lt on lt.invoice_id = i.id
  left join paid_totals pt on pt.invoice_id = i.id;
