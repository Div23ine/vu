-- The original store seed is demonstration catalogue data, not a live offer.
-- Keep those entries available to super-admins for review, but require an explicit publish action.
UPDATE public.products
SET active = false, archived_at = coalesce(archived_at, now()), updated_at = now()
WHERE slug IN (
  'reconvault-pro',
  'vulnscope-api',
  'phishguard-kit',
  'loghound-siem-pack',
  'payloadforge',
  'compliancemapper'
);
