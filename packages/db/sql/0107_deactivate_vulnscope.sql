-- Deactivate the VulnScope API store product (slug `vulnscope-api`).
--
-- VulnScope API ("headless vulnerability scanner exposed as a REST API",
-- category `Scanning`) was the purchasable product behind the scan feature
-- that has been removed: the scanner it licensed no longer exists, so the
-- product is withdrawn from sale. This UPDATE flips its `active` flag to
-- false, and because the catalogue and purchase queries already filter on
-- `active = true`, that single flag withdraws it everywhere — the public
-- catalogue, the product page and the purchase route.
--
-- An UPDATE is not destructive: no row is deleted and no
-- `-- allow-destructive:` marker is needed. Entitlements already granted,
-- invoices already issued and the purchase history behind them are untouched
-- — buyers keep their licences and their records. The seeded row itself
-- stays in `products`; 0040_products_seed.sql inserts `ON CONFLICT (slug) DO
-- NOTHING`, so re-running it cannot resurrect the product.

UPDATE products SET active = false, updated_at = now() WHERE slug = 'vulnscope-api';
