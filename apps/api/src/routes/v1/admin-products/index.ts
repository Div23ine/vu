import { randomUUID } from 'node:crypto';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { audited } from '../../../audit/audited.js';
import { asExecutor, type SqlExecutor } from '../../../audit/repo.js';
import { HttpError } from '../../../lib/http-error.js';

const ProductIdParams = z.object({ id: z.string().uuid() });
const ProductInput = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(4000),
  features: z.array(z.string().trim().min(2).max(180)).max(10),
  priceUsdCents: z.number().int().positive().max(100_000_000),
  unitLabel: z.enum(['license', 'year', 'pack']),
  sortOrder: z.number().int().min(0).max(32767).default(0),
});
const UploadUrlBody = z.object({
  contentType: z.literal('application/zip'),
  sizeBytes: z.number().int().positive().max(100 * 1024 * 1024),
});
const ConfirmUploadBody = z.object({ objectKey: z.string().min(1).max(500) });
const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;

interface ProductAdminRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  price_usd_cents: string | number;
  unit_label: 'license' | 'year' | 'pack';
  active: boolean;
  delivery_object_key: string | null;
  sort_order: number;
  archived_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function productView(row: ProductAdminRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    features: row.features ?? [],
    priceUsdCents: Number(row.price_usd_cents),
    unitLabel: row.unit_label,
    active: row.active,
    deliveryObjectKey: row.delivery_object_key,
    sortOrder: Number(row.sort_order),
    archivedAt: row.archived_at === null ? null : new Date(row.archived_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

const PRODUCT_COLUMNS = `id::text as id, slug, name, category, description, features,
  price_usd_cents::text as price_usd_cents, unit_label, active, delivery_object_key,
  sort_order, archived_at, created_at, updated_at`;

export interface AdminProductsRoutesOptions {
  /** Optional test seam. */
  storage?: {
    presignPut(input: { key: string; contentType: string; maxBytes: number; expiresSec: number }): Promise<{ url: string; headers: Record<string, string> }>;
    head(key: string): Promise<{ size: number; contentType: string } | null>;
  };
}

const adminProductsRoutes: FastifyPluginAsync<AdminProductsRoutesOptions> = async (fastify, options) => {
  const app = fastify.withTypeProvider<ZodTypeProvider>();
  const guard = [app.authenticate, app.requireStaff, app.requirePermission('users:manage'), app.requireRole('super_admin')];

  function executor(tx?: SqlExecutor): SqlExecutor {
    if (tx !== undefined) return tx;
    if (!app.hasDecorator('db')) throw new HttpError(503, 'service_unavailable', 'Product management is unavailable');
    return asExecutor(app.db);
  }

  async function getProduct(db: SqlExecutor, id: string): Promise<ProductAdminRow> {
    const rows = await db.unsafe<ProductAdminRow[]>(
      `select ${PRODUCT_COLUMNS} from products where id = $1::uuid limit 1`,
      [id],
    );
    const row = rows[0];
    if (row === undefined) throw HttpError.notFound();
    return row;
  }

  app.get('/admin/products', { preHandler: guard }, async () => {
    const rows = await executor().unsafe<ProductAdminRow[]>(
      `select ${PRODUCT_COLUMNS} from products order by archived_at nulls first, sort_order asc, name asc`,
    );
    const data = rows.map(productView);
    return { data, total: data.length };
  });

  app.post(
    '/admin/products',
    { preHandler: guard, config: { rateLimitPolicy: 'sensitive' }, schema: { body: ProductInput } },
    audited<FastifyRequest, { data: ReturnType<typeof productView>; audit: { message: string; details: Record<string, unknown> }[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product created',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, reply, ctx) => {
        const body = ProductInput.parse(request.body);
        const rows = await asExecutor(ctx.tx).unsafe<ProductAdminRow[]>(
          `insert into products (id, slug, name, category, description, features, price_usd_cents, unit_label, active, sort_order)
           values ($1::uuid, $2, $3, $4, $5, $6::text[], $7, $8, false, $9)
           returning ${PRODUCT_COLUMNS}`,
          [randomUUID(), body.slug, body.name, body.category, body.description, body.features, body.priceUsdCents, body.unitLabel, body.sortOrder],
        );
        const row = rows[0];
        if (row === undefined) throw new HttpError(500, 'write_failed', 'Product could not be created');
        reply.status(201);
        return { data: productView(row), audit: [{ message: `Created product ${row.slug}`, details: { slug: row.slug, published: false } }] };
      },
    ),
  );

  app.patch(
    '/admin/products/:id',
    { preHandler: guard, config: { rateLimitPolicy: 'sensitive' }, schema: { params: ProductIdParams, body: ProductInput } },
    audited<FastifyRequest, { data: ReturnType<typeof productView>; audit: { message: string; details: Record<string, unknown> }[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product updated',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, _reply, ctx) => {
        const { id } = ProductIdParams.parse(request.params);
        const body = ProductInput.parse(request.body);
        const rows = await asExecutor(ctx.tx).unsafe<ProductAdminRow[]>(
          `update products set slug=$2, name=$3, category=$4, description=$5, features=$6::text[],
             price_usd_cents=$7, unit_label=$8, sort_order=$9, updated_at=now()
           where id=$1::uuid and archived_at is null returning ${PRODUCT_COLUMNS}`,
          [id, body.slug, body.name, body.category, body.description, body.features, body.priceUsdCents, body.unitLabel, body.sortOrder],
        );
        const row = rows[0];
        if (row === undefined) throw HttpError.notFound();
        return { data: productView(row), audit: [{ message: `Updated product ${row.slug}`, details: { slug: row.slug } }] };
      },
    ),
  );

  async function setProductState(request: FastifyRequest, id: string, state: 'publish' | 'unpublish' | 'archive', tx: SqlExecutor) {
    const sql = state === 'publish'
      ? `update products set active=true, updated_at=now() where id=$1::uuid and archived_at is null returning ${PRODUCT_COLUMNS}`
      : state === 'unpublish'
        ? `update products set active=false, updated_at=now() where id=$1::uuid and archived_at is null returning ${PRODUCT_COLUMNS}`
        : `update products set active=false, archived_at=now(), updated_at=now() where id=$1::uuid and archived_at is null returning ${PRODUCT_COLUMNS}`;
    const rows = await tx.unsafe<ProductAdminRow[]>(sql, [id]);
    const row = rows[0];
    if (row === undefined) throw HttpError.notFound();
    const verb = state === 'publish' ? 'Published' : state === 'unpublish' ? 'Unpublished' : 'Archived';
    void request;
    return { data: productView(row), audit: [{ message: `${verb} product ${row.slug}`, details: { slug: row.slug, action: state } }] };
  }

  for (const state of ['publish', 'unpublish', 'archive'] as const) {
    app.post(
      `/admin/products/:id/${state}`,
      { preHandler: guard, config: { rateLimitPolicy: 'sensitive' }, schema: { params: ProductIdParams } },
      audited<FastifyRequest, { data: ReturnType<typeof productView>; audit: { message: string; details: Record<string, unknown> }[] }>(
        {
          eventType: 'PRODUCT_CATALOG_CHANGED',
          subject: (_request, result) => result.data.id,
          message: (_request, result) => result.audit[0]?.message ?? 'Product state changed',
          details: (_request, result) => result.audit[0]?.details ?? {},
        },
        async (request, _reply, ctx) => {
          const { id } = ProductIdParams.parse(request.params);
          return setProductState(request, id, state, asExecutor(ctx.tx));
        },
      ),
    );
  }

  app.delete(
    '/admin/products/:id',
    { preHandler: guard, config: { rateLimitPolicy: 'sensitive' }, schema: { params: ProductIdParams } },
    audited<FastifyRequest, { data: { id: string; deleted: true }; audit: { message: string; details: Record<string, unknown> }[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product deleted',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, _reply, ctx) => {
        const { id } = ProductIdParams.parse(request.params);
        const db = asExecutor(ctx.tx);
        const row = await getProduct(db, id);
        const refs = await db.unsafe<Array<{ entitlements: number; invoice_lines: number }>>(
          `select
             (select count(*)::int from product_entitlements where product_id=$1::uuid) as entitlements,
             (select count(*)::int from invoice_lines where product_id=$1::uuid) as invoice_lines`,
          [id],
        );
        if ((refs[0]?.entitlements ?? 0) > 0 || (refs[0]?.invoice_lines ?? 0) > 0) {
          throw new HttpError(409, 'product_in_use', 'This product has purchase or invoice history. Archive it instead of deleting it.');
        }
        await db.unsafe('delete from products where id=$1::uuid', [id]);
        return { data: { id, deleted: true }, audit: [{ message: `Deleted unused product ${row.slug}`, details: { slug: row.slug } }] };
      },
    ),
  );

  app.post(
    '/admin/products/:id/upload-url',
    { preHandler: guard, config: { rateLimitPolicy: 'sensitive' }, schema: { params: ProductIdParams, body: UploadUrlBody } },
    async (request) => {
      const { id } = ProductIdParams.parse(request.params);
      const body = UploadUrlBody.parse(request.body);
      await getProduct(executor(), id);
      const storage = options.storage ?? (app.hasDecorator('storage') ? app.storage : undefined);
      if (storage === undefined) throw new HttpError(503, 'service_unavailable', 'Product file storage is unavailable');
      const objectKey = `store/products/${id}/${randomUUID()}.zip`;
      const upload = await storage.presignPut({ key: objectKey, contentType: body.contentType, maxBytes: body.sizeBytes, expiresSec: 300 });
      return { data: { uploadUrl: upload.url, objectKey, headers: upload.headers } };
    },
  );

  app.post(
    '/admin/products/:id/confirm-upload',
    { preHandler: guard, config: { rateLimitPolicy: 'sensitive' }, schema: { params: ProductIdParams, body: ConfirmUploadBody } },
    audited<FastifyRequest, { data: ReturnType<typeof productView>; audit: { message: string; details: Record<string, unknown> }[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product archive attached',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, _reply, ctx) => {
        const { id } = ProductIdParams.parse(request.params);
        const { objectKey } = ConfirmUploadBody.parse(request.body);
        if (!objectKey.startsWith(`store/products/${id}/`) || !objectKey.endsWith('.zip')) {
          throw HttpError.badRequest('validation_failed', [{ path: ['objectKey'], message: 'Invalid product archive key' }]);
        }
        const storage = options.storage ?? (app.hasDecorator('storage') ? app.storage : undefined);
        if (storage === undefined) throw new HttpError(503, 'service_unavailable', 'Product file storage is unavailable');
        const metadata = await storage.head(objectKey);
        if (metadata === null || metadata.size <= 0 || metadata.size > MAX_ARCHIVE_BYTES || metadata.contentType !== 'application/zip') {
          throw new HttpError(422, 'invalid_upload', 'The uploaded ZIP archive could not be verified');
        }
        const rows = await asExecutor(ctx.tx).unsafe<ProductAdminRow[]>(
          `update products set delivery_object_key=$2, updated_at=now()
           where id=$1::uuid and archived_at is null returning ${PRODUCT_COLUMNS}`,
          [id, objectKey],
        );
        const row = rows[0];
        if (row === undefined) throw HttpError.notFound();
        return { data: productView(row), audit: [{ message: `Attached download archive to ${row.slug}`, details: { slug: row.slug, sizeBytes: metadata.size } }] };
      },
    ),
  );
};

export default fp(adminProductsRoutes, { name: 'admin-products-routes' });
