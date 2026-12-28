'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Check, Edit3, PackagePlus, Plus, RefreshCw, Trash2, UploadCloud, X } from 'lucide-react';
import { toast } from '@vunvault/ui';
import { useSession } from '../../../../lib/session';
import { apiDelete, apiGet, apiPatch, apiPost } from '../../../../lib/api';
import { AdminPageHead } from '../_components/admin-page-head';
import './products.css';

type ProductUnit = 'license' | 'year' | 'pack';

interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  priceUsdCents: number;
  unitLabel: ProductUnit;
  active: boolean;
  deliveryObjectKey: string | null;
  sortOrder: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProductInput {
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  priceUsdCents: number;
  unitLabel: ProductUnit;
  sortOrder: number;
}

interface ProductForm {
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string;
  priceUsd: string;
  unitLabel: ProductUnit;
  sortOrder: string;
}

const PRODUCTS_KEY = ['admin-products'] as const;
const EMPTY_FORM: ProductForm = {
  slug: '',
  name: '',
  category: '',
  description: '',
  features: '',
  priceUsd: '',
  unitLabel: 'license',
  sortOrder: '0',
};

function toForm(product: AdminProduct): ProductForm {
  return {
    slug: product.slug,
    name: product.name,
    category: product.category,
    description: product.description,
    features: product.features.join('\n'),
    priceUsd: (product.priceUsdCents / 100).toFixed(2),
    unitLabel: product.unitLabel,
    sortOrder: String(product.sortOrder),
  };
}

function toInput(form: ProductForm): ProductInput {
  return {
    slug: form.slug.trim().toLowerCase(),
    name: form.name.trim(),
    category: form.category.trim(),
    description: form.description.trim(),
    features: form.features.split('\n').map((value) => value.trim()).filter(Boolean),
    priceUsdCents: Math.round(Number(form.priceUsd) * 100),
    unitLabel: form.unitLabel,
    sortOrder: Number(form.sortOrder),
  };
}

function money(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

export default function AdminProductsPage() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const isSuperAdmin = user?.role === 'super_admin';

  const products = useQuery({
    queryKey: PRODUCTS_KEY,
    queryFn: () => apiGet<{ data: AdminProduct[]; total: number }>('/api/v1/admin/products'),
    enabled: isSuperAdmin,
  });

  const save = useMutation({
    mutationFn: (input: ProductInput) =>
      editing
        ? apiPatch<{ data: AdminProduct }>(`/api/v1/admin/products/${editing.id}`, input)
        : apiPost<{ data: AdminProduct }>('/api/v1/admin/products', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      toast({ kind: 'ok', title: editing ? 'Product updated' : 'Product created', message: 'Catalogue changes have been saved.' });
      setEditing(null);
      setEditorOpen(false);
      setForm(EMPTY_FORM);
    },
    onError: (error) => toast({ kind: 'error', title: 'Could not save product', message: errorMessage(error) }),
  });

  const changeState = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'publish' | 'unpublish' | 'archive' }) =>
      apiPost<{ data: AdminProduct }>(`/api/v1/admin/products/${id}/${action}`),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      toast({ kind: 'ok', title: 'Catalogue updated', message: `Product ${variables.action} action completed.` });
    },
    onError: (error) => toast({ kind: 'error', title: 'Could not update product', message: errorMessage(error) }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiDelete<{ data: { id: string; deleted: true } }>(`/api/v1/admin/products/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      toast({ kind: 'ok', title: 'Product deleted', message: 'The unused catalogue entry was deleted.' });
    },
    onError: (error) => toast({ kind: 'error', title: 'Product was not deleted', message: errorMessage(error) }),
  });

  const counts = useMemo(() => {
    const rows = products.data?.data ?? [];
    return {
      total: rows.length,
      published: rows.filter((row) => row.active && row.archivedAt === null).length,
      drafts: rows.filter((row) => !row.active && row.archivedAt === null).length,
      archived: rows.filter((row) => row.archivedAt !== null).length,
    };
  }, [products.data]);

  const beginCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setEditorOpen(true);
  };

  const beginEdit = (product: AdminProduct) => {
    setEditing(product);
    setForm(toForm(product));
    setEditorOpen(true);
  };

  const saveForm = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = toInput(form);
    if (!Number.isFinite(input.priceUsdCents) || input.priceUsdCents <= 0) {
      toast({ kind: 'error', title: 'Invalid price', message: 'Enter a valid price in USD.' });
      return;
    }
    if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0) {
      toast({ kind: 'error', title: 'Invalid sort order', message: 'Sort order must be a whole number.' });
      return;
    }
    save.mutate(input);
  };

  const uploadArchive = async (product: AdminProduct, file: File) => {
    if (!file.name.toLowerCase().endsWith('.zip')) {
      toast({ kind: 'error', title: 'ZIP file required', message: 'Choose a .zip archive.' });
      return;
    }
    setUploadingId(product.id);
    try {
      const { data } = await apiPost<{
        data: { uploadUrl: string; objectKey: string; headers: Record<string, string> };
      }>(`/api/v1/admin/products/${product.id}/upload-url`, {
        contentType: 'application/zip',
        sizeBytes: file.size,
      });
      const upload = await fetch(data.uploadUrl, {
        method: 'PUT',
        headers: { ...data.headers, 'Content-Type': 'application/zip' },
        body: file,
      });
      if (!upload.ok) throw new Error('The file could not be uploaded to storage.');
      await apiPost(`/api/v1/admin/products/${product.id}/confirm-upload`, { objectKey: data.objectKey });
      await queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      toast({ kind: 'ok', title: 'Archive uploaded', message: 'The product download file is verified and attached.' });
    } catch (error) {
      toast({ kind: 'error', title: 'Archive upload failed', message: errorMessage(error) });
    } finally {
      setUploadingId(null);
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="adm-shell">
        <AdminPageHead eyebrow="Restricted Control" title="Product Catalogue" description="This area is restricted to super administrators." />
        <div className="ap-empty" role="alert">You do not have permission to manage products.</div>
      </div>
    );
  }

  return (
    <div className="adm-shell ap-page">
      <AdminPageHead
        eyebrow="Catalogue & Commercial Operations"
        title="Product Management"
        description="Create and maintain products, manage pricing and download archives, and control what customers can see in the public catalogue."
        actions={
          <>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={() => void products.refetch()} disabled={products.isFetching}>
              <RefreshCw size={15} aria-hidden="true" /> Refresh
            </button>
            <button type="button" className="adm-btn adm-btn-primary" onClick={beginCreate}>
              <Plus size={15} aria-hidden="true" /> Add product
            </button>
          </>
        }
      />

      <section className="ap-stats" aria-label="Product catalogue summary">
        <div><span>Total products</span><strong>{counts.total}</strong></div>
        <div><span>Published</span><strong>{counts.published}</strong></div>
        <div><span>Drafts</span><strong>{counts.drafts}</strong></div>
        <div><span>Archived</span><strong>{counts.archived}</strong></div>
      </section>

      {editorOpen ? (
        <section className="ap-editor" aria-labelledby="ap-editor-title">
          <div className="ap-editor-head">
            <div>
              <p className="ap-eyebrow">{editing ? 'Edit catalogue entry' : 'New catalogue entry'}</p>
              <h2 id="ap-editor-title">{editing ? `Edit ${editing.name}` : 'Create a product'}</h2>
            </div>
            <button type="button" className="ap-icon-btn" aria-label="Close editor" onClick={() => { setEditing(null); setEditorOpen(false); setForm(EMPTY_FORM); }}>
              <X size={18} />
            </button>
          </div>
          <form className="ap-form" onSubmit={saveForm}>
            <label>Product name<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label>URL slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="reconvault-pro" /></label>
            <label>Category<input required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Security tools" /></label>
            <label>Price (USD)<input required type="number" min="0.01" step="0.01" value={form.priceUsd} onChange={(event) => setForm({ ...form, priceUsd: event.target.value })} /></label>
            <label>Billing unit<select value={form.unitLabel} onChange={(event) => setForm({ ...form, unitLabel: event.target.value as ProductUnit })}><option value="license">One-off licence</option><option value="year">Per year</option><option value="pack">Per pack</option></select></label>
            <label>Display order<input type="number" min="0" max="32767" step="1" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} /></label>
            <label className="ap-wide">Description<textarea required minLength={10} maxLength={4000} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
            <label className="ap-wide">Features (one per line)<textarea rows={4} value={form.features} onChange={(event) => setForm({ ...form, features: event.target.value })} placeholder="Automated asset discovery&#10;Continuous monitoring&#10;Exportable reports" /></label>
            <div className="ap-form-actions ap-wide">
              <button type="button" className="adm-btn adm-btn-ghost" onClick={() => { setEditing(null); setEditorOpen(false); setForm(EMPTY_FORM); }}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create draft'}</button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="ap-list" aria-labelledby="ap-list-title">
        <div className="ap-list-head">
          <div><p className="ap-eyebrow">Catalogue inventory</p><h2 id="ap-list-title">Products</h2></div>
          <span>{products.data?.total ?? 0} entries</span>
        </div>
        {products.isLoading ? <div className="ap-empty">Loading catalogue…</div> : null}
        {products.isError ? <div className="ap-empty" role="alert">Could not load products. Refresh and try again.</div> : null}
        {products.isSuccess && products.data.data.length === 0 ? (
          <div className="ap-empty"><PackagePlus size={24} /><strong>No products created yet</strong><span>Create your first product to begin building the catalogue.</span></div>
        ) : null}
        <div className="ap-product-list">
          {(products.data?.data ?? []).map((product) => {
            const archived = product.archivedAt !== null;
            return (
              <article className="ap-product" key={product.id}>
                <div className="ap-product-main">
                  <div className="ap-product-title">
                    <h3>{product.name}</h3>
                    <span className={archived ? 'ap-status ap-status-archived' : product.active ? 'ap-status ap-status-live' : 'ap-status ap-status-draft'}>
                      {archived ? 'Archived' : product.active ? 'Published' : 'Draft / unpublished'}
                    </span>
                  </div>
                  <p>{product.category} · /{product.slug}</p>
                  <strong>{money(product.priceUsdCents)} / {product.unitLabel}</strong>
                  <small>{product.deliveryObjectKey ? 'Download archive attached' : 'No download archive attached'}</small>
                </div>
                <div className="ap-product-actions">
                  <button type="button" className="adm-btn adm-btn-ghost" onClick={() => beginEdit(product)} disabled={archived}><Edit3 size={14} /> Edit</button>
                  {!archived ? (
                    product.active ? (
                      <button type="button" className="adm-btn adm-btn-ghost" onClick={() => changeState.mutate({ id: product.id, action: 'unpublish' })} disabled={changeState.isPending}>Unpublish</button>
                    ) : (
                      <button type="button" className="adm-btn adm-btn-primary" onClick={() => changeState.mutate({ id: product.id, action: 'publish' })} disabled={changeState.isPending}><Check size={14} /> Publish</button>
                    )
                  ) : null}
                  {!archived ? (
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => changeState.mutate({ id: product.id, action: 'archive' })} disabled={changeState.isPending}><Archive size={14} /> Archive</button>
                  ) : null}
                  {!archived && (
                    <label className="ap-upload adm-btn adm-btn-ghost">
                      <UploadCloud size={14} /> {uploadingId === product.id ? 'Uploading…' : 'Upload ZIP'}
                      <input type="file" accept=".zip,application/zip" hidden disabled={uploadingId !== null} onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadArchive(product, file);
                        event.currentTarget.value = '';
                      }} />
                    </label>
                  )}
                  <button type="button" className="adm-btn adm-btn-danger" onClick={() => {
                    if (window.confirm(`Permanently delete ${product.name}? Products with invoice or licence history cannot be deleted; archive those instead.`)) remove.mutate(product.id);
                  }} disabled={remove.isPending}><Trash2 size={14} /> Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
