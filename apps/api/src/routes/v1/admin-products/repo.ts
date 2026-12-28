import { asExecutor, type SqlExecutor } from '../../../audit/repo.js';

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  priceUsdCents: number;
  unitLabel: 'license' | 'year' | 'pack';
  active: boolean;
  deliveryObjectKey: string | null;
  sortOrder: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductInput {
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  priceUsdCents: number;
  unitLabel: 'license' | 'year' | 'pack';
  sortOrder: number;
}

export type ProductState = 'publish' | 'unpublish' | 'archive' | 'restore';

interface SqlProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[] | null;
  price_usd_cents: string | number;
  unit_label: 'license' | 'year' | 'pack';
  active: boolean;
  delivery_object_key: string | null;
  sort_order: number;
  archived_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const COLUMNS = `id::text as id, slug, name, category, description, features,
  price_usd_cents::text as price_usd_cents, unit_label, active, delivery_object_key,
  sort_order, archived_at, created_at, updated_at`;

function mapProduct(row: SqlProduct): AdminProduct {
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

export interface AdminProductsRepo {
  list(): Promise<AdminProduct[]>;
  findById(id: string): Promise<AdminProduct | null>;
  create(input: AdminProductInput): Promise<AdminProduct>;
  update(id: string, input: AdminProductInput): Promise<AdminProduct | null>;
  setState(id: string, state: ProductState): Promise<AdminProduct | null>;
  isInUse(id: string): Promise<boolean>;
  delete(id: string): Promise<void>;
  setArchive(id: string, objectKey: string): Promise<AdminProduct | null>;
}

export class SqlAdminProductsRepo implements AdminProductsRepo {
  private readonly executor: SqlExecutor;

  constructor(connection: unknown) {
    this.executor = asExecutor(connection);
  }

  async list(): Promise<AdminProduct[]> {
    const rows = await this.executor.unsafe<SqlProduct[]>(
      `select ${COLUMNS} from products
       order by archived_at nulls first, sort_order asc, name asc`,
    );
    return rows.map(mapProduct);
  }

  async findById(id: string): Promise<AdminProduct | null> {
    const rows = await this.executor.unsafe<SqlProduct[]>(
      `select ${COLUMNS} from products where id=$1::uuid limit 1`,
      [id],
    );
    return rows[0] === undefined ? null : mapProduct(rows[0]);
  }

  async create(input: AdminProductInput): Promise<AdminProduct> {
    const rows = await this.executor.unsafe<SqlProduct[]>(
      `insert into products
       (id, slug, name, category, description, features, price_usd_cents, unit_label, active, sort_order)
       values (gen_random_uuid(), $1, $2, $3, $4, $5::text[], $6, $7, false, $8)
       returning ${COLUMNS}`,
      [input.slug, input.name, input.category, input.description, input.features, input.priceUsdCents, input.unitLabel, input.sortOrder],
    );
    const row = rows[0];
    if (row === undefined) throw new Error('Product insert returned no row');
    return mapProduct(row);
  }

  async update(id: string, input: AdminProductInput): Promise<AdminProduct | null> {
    const rows = await this.executor.unsafe<SqlProduct[]>(
      `update products set slug=$2, name=$3, category=$4, description=$5, features=$6::text[],
       price_usd_cents=$7, unit_label=$8, sort_order=$9, updated_at=now()
       where id=$1::uuid and archived_at is null returning ${COLUMNS}`,
      [id, input.slug, input.name, input.category, input.description, input.features, input.priceUsdCents, input.unitLabel, input.sortOrder],
    );
    return rows[0] === undefined ? null : mapProduct(rows[0]);
  }

  async setState(id: string, state: ProductState): Promise<AdminProduct | null> {
    const statement = state === 'publish'
      ? `update products set active=true, updated_at=now() where id=$1::uuid and archived_at is null returning ${COLUMNS}`
      : state === 'unpublish'
        ? `update products set active=false, updated_at=now() where id=$1::uuid and archived_at is null returning ${COLUMNS}`
        : state === 'archive'
          ? `update products set active=false, archived_at=now(), updated_at=now() where id=$1::uuid and archived_at is null returning ${COLUMNS}`
          : `update products set active=false, archived_at=null, updated_at=now() where id=$1::uuid and archived_at is not null returning ${COLUMNS}`;
    const rows = await this.executor.unsafe<SqlProduct[]>(statement, [id]);
    return rows[0] === undefined ? null : mapProduct(rows[0]);
  }

  async isInUse(id: string): Promise<boolean> {
    const rows = await this.executor.unsafe<Array<{ used: boolean }>>(
      `select
       (exists(select 1 from product_entitlements where product_id=$1::uuid)
        or exists(select 1 from invoice_lines where product_id=$1::uuid)) as used`,
      [id],
    );
    return rows[0]?.used ?? false;
  }

  async delete(id: string): Promise<void> {
    await this.executor.unsafe('delete from products where id=$1::uuid', [id]);
  }

  async setArchive(id: string, objectKey: string): Promise<AdminProduct | null> {
    const rows = await this.executor.unsafe<SqlProduct[]>(
      `update products set delivery_object_key=$2, updated_at=now()
       where id=$1::uuid and archived_at is null returning ${COLUMNS}`,
      [id, objectKey],
    );
    return rows[0] === undefined ? null : mapProduct(rows[0]);
  }
}
