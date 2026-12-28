-- Separate archival from publication so an unpublished product can be restored.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE INDEX IF NOT EXISTS products_archived_at_idx ON public.products (archived_at);
