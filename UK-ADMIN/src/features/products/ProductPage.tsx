import React, { useState } from 'react';
import { useProducts, useCreateProduct, useUpdateProduct, useDeleteProduct } from './product.hooks';
import { useActiveCategories } from '../categories/category.hooks';
import { Product, CreateProductDto } from './product.api';

const EMPTY_FORM: CreateProductDto = {
  name: '',
  categoryId: undefined,
  vatRate: 20, // UK Standard VAT Rate 20%
  description: '',
  status: 'active',
};

export const ProductPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing]         = useState<Product | null>(null);
  const [form, setForm]               = useState<CreateProductDto>(EMPTY_FORM);

  const { data: productsData, isLoading } = useProducts(1, 100);
  const { data: categoriesData }          = useActiveCategories();

  const createMut = useCreateProduct();
  const updateMut = useUpdateProduct();
  const deleteMut = useDeleteProduct();

  const products   = (productsData?.data  || []) as Product[];
  const categories = categoriesData?.data || [];

  const filtered = products;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      ...form,
      categoryId:  form.categoryId  || undefined,
      vatRate:     Number(form.vatRate ?? 20),
      description: form.description || undefined,
    };
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: payload });
    else         await createMut.mutateAsync(payload);
    closeModal();
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name:        p.name,
      categoryId:  p.categoryId  ?? undefined,
      vatRate:     p.vatRate     ?? 20,
      description: p.description ?? '',
      status:      p.status,
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = (p: Product) => {
    const next = p.status === 'active' ? 'inactive' : 'active';
    updateMut.mutate({ id: p.id, data: { status: next } });
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this product line?')) await deleteMut.mutateAsync(id);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  if (isLoading)
    return (
      <div className="admin-loading-wrap">
        <div className="admin-spinner" />
      </div>
    );

  return (
    <div className="admin-page">
      {/* ── Header ── */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Product Lines (with VAT Rates)</h1>
          <p className="admin-page-subtitle">
            {filtered.length} product line{filtered.length !== 1 ? 's' : ''} registered · Default UK VAT: 20%
          </p>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>
            Configure product groups and standard UK VAT rates (e.g. 1mm Laminates, 0.8mm Laminates).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => { setForm(EMPTY_FORM); setIsModalOpen(true); }} className="admin-btn-primary">
            <span style={{ fontSize: 18, lineHeight: 1 }}>+</span>
            <span className="btn-label"> Add Product Line</span>
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse', minWidth: 650 }}>
            <thead>
              <tr>
                {['ID', 'Product Line Name', 'Category', 'UK VAT Rate', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-empty-cell">
                    <div className="admin-empty-icon">📦</div>
                    <div className="admin-empty-text">No product lines found. Add your first product line!</div>
                  </td>
                </tr>
              ) : (
                filtered.map((p, i) => (
                  <tr key={p.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td">
                      <span className="admin-id-badge">#{i + 1}</span>
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 6, background: '#4F46E5', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>
                          {p.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          {p.description && (
                            <div style={{ fontSize: 11, color: 'var(--color-text-subtle)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="admin-td">
                      {p.category?.name
                        ? <span style={{ background: '#F3E8FF', color: '#7E22CE', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>{p.category.name}</span>
                        : <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}
                    </td>

                    <td className="admin-td">
                      <span style={{ background: '#FEF3C7', color: '#B45309', padding: '3px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
                        {p.vatRate ?? 20}% VAT
                      </span>
                    </td>

                    <td className="admin-td">
                      <button
                        onClick={() => handleToggleStatus(p)}
                        disabled={updateMut.isPending}
                        className={p.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}
                        title={`Click to mark ${p.status === 'active' ? 'inactive' : 'active'}`}
                      >
                        ● {p.status}
                      </button>
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => openEdit(p)} className="admin-edit-btn">Edit</button>
                        <button onClick={() => handleDelete(p.id)} className="admin-delete-btn">Delete</button>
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
          <div className="admin-modal modal-box" style={{ maxWidth: 480 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">
                  {editing ? 'Edit Product Line' : 'Add New Product Line'}
                </h2>
                <p className="admin-modal-sub">
                  Configure product line name, UK VAT rate, and category
                </p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">
                  Product Line Name <span className="admin-required">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="admin-form-input"
                  placeholder="e.g. 1mm Laminates Premium"
                />
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Category (Optional)</label>
                  <select
                    value={form.categoryId || ''}
                    onChange={(e) =>
                      setForm({ ...form, categoryId: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="admin-form-input"
                  >
                    <option value="">None</option>
                    {categories.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label className="admin-label">
                    UK VAT Rate (%) <span className="admin-required">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    required
                    value={form.vatRate ?? 20}
                    onChange={(e) => setForm({ ...form, vatRate: parseFloat(e.target.value) || 0 })}
                    className="admin-form-input"
                    placeholder="20.00"
                  />
                  <span style={{ fontSize: 10, color: 'var(--color-text-subtle)' }}>Standard UK VAT: 20%</span>
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">Description</label>
                <textarea
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="admin-form-input"
                  placeholder="Optional description..."
                  rows={2}
                  style={{ resize: 'vertical' }}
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
                >
                  {createMut.isPending || updateMut.isPending
                    ? 'Saving...'
                    : editing
                    ? 'Update Product Line'
                    : 'Create Product Line'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductPage;
