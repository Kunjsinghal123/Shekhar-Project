import React, { useState } from 'react';
import {
  useVariants,
  useCreateVariant,
  useUpdateVariant,
  useDeleteVariant,
} from './variant.hooks';
import { useActiveProducts } from '../products/product.hooks';
import { Variant, CreateVariantDto } from './variant.api';

const EMPTY_FORM: CreateVariantDto = {
  productId:    0,
  name:         '',
  sku:          '',
  costPrice:    '' as any,
  sellingPrice: '' as any,
  mrp:          '' as any,
  status:       'active',
};

export const VariantPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen]         = useState(false);
  const [editing, setEditing]                 = useState<Variant | null>(null);
  const [form, setForm]                       = useState<CreateVariantDto>(EMPTY_FORM);
  const [filterProductId, setFilterProductId] = useState<number | undefined>();

  const { data: variantsData, isLoading } = useVariants(1, 100, filterProductId);
  const { data: productsData }            = useActiveProducts();

  const createMut = useCreateVariant();
  const updateMut = useUpdateVariant();
  const deleteMut = useDeleteVariant();

  const variants = (variantsData?.data || []) as Variant[];
  const products = productsData?.data  || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productId || !form.name?.trim()) return;
    const payload: CreateVariantDto = {
      ...form,
      mrp: form.mrp || undefined,
    };
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: payload });
    else         await createMut.mutateAsync(payload);
    closeModal();
  };

  const openEdit = (v: Variant) => {
    setEditing(v);
    setForm({
      productId:    v.productId,
      name:         v.name,
      sku:          v.sku ?? '',
      costPrice:    v.costPrice ?? ('' as any),
      sellingPrice: v.sellingPrice ?? ('' as any),
      mrp:          v.mrp ?? ('' as any),
      status:       v.status,
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = (v: Variant) => {
    const next = v.status === 'active' ? 'inactive' : 'active';
    updateMut.mutate({ id: v.id, data: { status: next } });
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this variant?')) await deleteMut.mutateAsync(id);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const formatCurrency = (n?: number | null) =>
    n != null
      ? new Intl.NumberFormat('en-GB', {
          style:                'currency',
          currency:             'GBP',
          maximumFractionDigits: 0,
        }).format(n)
      : '—';

  if (isLoading)
    return (
      <div className="admin-loading-wrap">
        <div className="admin-spinner" />
      </div>
    );

  return (
    <div className="admin-page">
      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1 className="admin-page-title">Sheet Designs</h1>
          <p className="admin-page-subtitle">
            {variants.length} sheet design{variants.length !== 1 ? 's' : ''} registered
          </p>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>Example: Add specific sheet colors or finishes here (e.g., Cashmere, Walnut Wood, High Gloss White).</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={filterProductId || ''}
            onChange={(e) =>
              setFilterProductId(e.target.value ? Number(e.target.value) : undefined)
            }
            className="admin-form-input filter-select"
            style={{ width: 'auto' }}
          >
            <option value="">All Product Lines</option>
            {products.map((p: any) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">
            <span style={{ fontSize: 18, lineHeight: 1 }}>+</span>
            <span className="btn-label"> Add Sheet Design</span>
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {['ID', 'Color / Finish', 'Sheet Code', 'Product Line', 'Cost Price', 'Selling Price', 'MRP', 'Status', 'Actions'].map(
                  (h) => <th key={h} className="admin-th">{h}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {variants.length === 0 ? (
                <tr>
                  <td colSpan={9} className="admin-empty-cell">
                    <div className="admin-empty-icon">🔧</div>
                    <div className="admin-empty-text">No sheet designs found. Add your first sheet design!</div>
                  </td>
                </tr>
              ) : (
                variants.map((v, i) => (
                  <tr key={v.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td">
                      <span className="admin-id-badge">#{i + 1}</span>
                    </td>
                    <td className="admin-td">
                      <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{v.name}</span>
                    </td>
                    <td className="admin-td">
                      <span className="sku-chip">{v.sku ?? '—'}</span>
                    </td>
                    <td className="admin-td">
                      <span className="prod-chip">{v.product?.name || '—'}</span>
                    </td>
                    <td className="admin-td">
                      <span className="price-text cost">{formatCurrency(v.costPrice)}</span>
                    </td>
                    <td className="admin-td">
                      <span className="price-text sell">{formatCurrency(v.sellingPrice)}</span>
                    </td>
                    <td className="admin-td">
                      {v.mrp
                        ? <span className="price-text mrp">{formatCurrency(v.mrp)}</span>
                        : <span className="no-value">—</span>}
                    </td>
                    <td className="admin-td">
                      <button
                        onClick={() => handleToggleStatus(v)}
                        disabled={updateMut.isPending}
                        className={v.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}
                      >
                        <span
                          className={`status-dot ${
                            v.status === 'active' ? 'status-dot--success' : 'status-dot--danger'
                          }`}
                        />
                        {v.status}
                      </button>
                    </td>
                    <td className="admin-td">
                      <div className="action-group">
                        <button onClick={() => openEdit(v)} className="admin-edit-btn">Edit</button>
                        <button onClick={() => handleDelete(v.id)} className="admin-delete-btn">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal ── */}
      {isModalOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 520 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">
                  {editing ? 'Edit Sheet Design' : 'Add New Sheet Design'}
                </h2>
                <p className="admin-modal-sub">
                  {editing ? 'Update sheet design details' : 'Create a new sheet design'}
                </p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">
                  Product Line <span className="admin-required">*</span>
                </label>
                <select
                  required
                  value={form.productId || ''}
                  onChange={(e) => setForm({ ...form, productId: Number(e.target.value) })}
                  className="admin-form-input"
                >
                  <option value="">Select Product Line</option>
                  {products.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label className="admin-label">
                  Color / Finish <span className="admin-required">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="admin-form-input"
                  placeholder="e.g. Cashmere"
                />
              </div>

              <div className="admin-field">
                <label className="admin-label">Sheet Code</label>
                <input
                  type="text"
                  value={form.sku ?? ''}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  className="admin-form-input"
                  placeholder="e.g. 5981 BS"
                />
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Cost Price (£)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.costPrice ?? ''}
                    onChange={(e) => setForm({ ...form, costPrice: e.target.value === '' ? ('' as any) : Number(e.target.value) })}
                    className="admin-form-input"
                    placeholder="0"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Selling Price (£)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.sellingPrice ?? ''}
                    onChange={(e) => setForm({ ...form, sellingPrice: e.target.value === '' ? ('' as any) : Number(e.target.value) })}
                    className="admin-form-input"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">MRP (£) — Optional</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.mrp ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, mrp: e.target.value === '' ? ('' as any) : Number(e.target.value) })
                  }
                  className="admin-form-input"
                  placeholder="0"
                />
              </div>

              <div className="admin-field">
                <label className="admin-label">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  className="admin-form-input"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMut.isPending || updateMut.isPending}
                  className="admin-btn-primary"
                  style={{ opacity: createMut.isPending || updateMut.isPending ? 0.7 : 1 }}
                >
                  {createMut.isPending || updateMut.isPending
                    ? 'Saving...'
                    : editing
                    ? 'Update Sheet Design'
                    : 'Create Sheet Design'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .page-header  { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: var(--space-3); }
        .admin-table  { width: 100%; border-collapse: collapse; min-width: 800px; }
        .sku-chip     { font-size: var(--text-xs); font-weight: 700; color: var(--color-text-primary); background: var(--color-bg-muted); padding: 3px 8px; border-radius: var(--radius-xs); border: 1px solid var(--color-border); font-family: monospace; }
        .prod-chip    { font-size: var(--text-xs); color: var(--color-primary-text); background: var(--color-primary-bg); padding: 3px 10px; border-radius: var(--radius-pill); font-weight: 600; }
        .price-text   { font-size: var(--text-sm); font-weight: 600; }
        .price-text.cost { color: var(--color-danger); }
        .price-text.sell { color: var(--color-success); }
        .price-text.mrp  { color: var(--color-text-muted); text-decoration: line-through; font-weight: 400; }
        .no-value     { color: var(--color-border-strong); font-size: var(--text-sm); }
        .action-group { display: flex; gap: 6px; flex-wrap: wrap; }
        .status-dot   { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
        .status-dot--success { background: var(--color-success); }
        .status-dot--danger  { background: var(--color-danger); }
        .filter-select { padding: 9px 14px; }
      `}</style>
    </div>
  );
};

export default VariantPage;