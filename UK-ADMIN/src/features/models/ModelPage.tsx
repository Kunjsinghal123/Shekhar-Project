import React, { useState } from 'react';
import { useModels, useCreateModel, useUpdateModel, useDeleteModel } from './model.hooks';
import { useActiveBrands } from '../brands/brand.hooks';
import { useActiveCategories } from '../categories/category.hooks';
import { Model, CreateModelDto } from './model.api';

const EMPTY_FORM: CreateModelDto = {
  brandId: 0,
  categoryId: undefined,
  name: '',
  launchYear: undefined,
  status: 'active',
};

export const ModelPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [editing, setEditing]           = useState<Model | null>(null);
  const [form, setForm]                 = useState<CreateModelDto>(EMPTY_FORM);
  const [filterBrandId, setFilterBrandId] = useState<number | undefined>();

  const { data: modelsData, isLoading } = useModels(1, 100, filterBrandId);
  const { data: brandsData }            = useActiveBrands();
  const { data: categoriesData }        = useActiveCategories();

  const createMut = useCreateModel();
  const updateMut = useUpdateModel();
  const deleteMut = useDeleteModel();

  const models: Model[]  = modelsData?.data   || [];
  const brands           = brandsData?.data    || [];
  const categories       = categoriesData?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brandId) return;
    const payload = {
      ...form,
      categoryId: form.categoryId || undefined,
      launchYear: form.launchYear || undefined,
    };
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: payload });
    else         await createMut.mutateAsync(payload);
    closeModal();
  };

  const openEdit = (m: Model) => {
    setEditing(m);
    setForm({
      brandId:    m.brandId,
      categoryId: m.categoryId ?? undefined,
      name:       m.name,
      launchYear: m.launchYear ?? undefined,
      status:     m.status,
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = (m: Model) => {
    const next = m.status === 'active' ? 'discontinued' : 'active';
    updateMut.mutate({ id: m.id, data: { status: next } });
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this model?')) await deleteMut.mutateAsync(id);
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
      <div className="page-header">
        <div>
          <h1 className="admin-page-title">Models</h1>
          <p className="admin-page-subtitle">
            {models.length} model{models.length !== 1 ? 's' : ''} registered
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={filterBrandId || ''}
            onChange={(e) =>
              setFilterBrandId(e.target.value ? Number(e.target.value) : undefined)
            }
            className="admin-form-input filter-select"
            style={{ width: 'auto' }}
          >
            <option value="">All Brands</option>
            {brands.map((b: any) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">
            <span style={{ fontSize: 18, lineHeight: 1 }}>+</span>
            <span className="btn-label"> Add Model</span>
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {['ID', 'Brand', 'Model Name', 'Category', 'Launch Year', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {models.length === 0 ? (
                <tr>
                  <td colSpan={7} className="admin-empty-cell">
                    <div className="admin-empty-icon">📱</div>
                    <div className="admin-empty-text">No models found. Add your first model!</div>
                  </td>
                </tr>
              ) : (
                models.map((m, i) => (
                  <tr key={m.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td">
                      <span className="admin-id-badge">#{i + 1}</span>
                    </td>
                    <td className="admin-td">
                      <span className="brand-chip">{m.brand?.name}</span>
                    </td>
                    <td className="admin-td">
                      <div className="name-cell">
                        <div className="model-avatar">{m.name.charAt(0).toUpperCase()}</div>
                        <span className="name-text">{m.name}</span>
                      </div>
                    </td>
                    <td className="admin-td">
                      {m.category?.name
                        ? <span className="cat-chip">{m.category.name}</span>
                        : <span className="no-value">—</span>}
                    </td>
                    <td className="admin-td">
                      {m.launchYear
                        ? <span className="year-chip">{m.launchYear}</span>
                        : <span className="no-value">—</span>}
                    </td>
                    <td className="admin-td">
                      <button
                        onClick={() => handleToggleStatus(m)}
                        disabled={updateMut.isPending}
                        className={m.status === 'active' ? 'admin-toggle-active' : 'toggle-discontinued'}
                        title={`Click to mark ${m.status === 'active' ? 'discontinued' : 'active'}`}
                      >
                        <span
                          className={`status-dot ${
                            m.status === 'active' ? 'status-dot--success' : 'status-dot--warning'
                          }`}
                        />
                        {m.status}
                      </button>
                    </td>
                    <td className="admin-td">
                      <div className="action-group">
                        <button onClick={() => openEdit(m)} className="admin-edit-btn">Edit</button>
                        <button onClick={() => handleDelete(m.id)} className="admin-delete-btn">Delete</button>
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
          <div className="admin-modal modal-box" style={{ maxWidth: 460 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">
                  {editing ? 'Edit Model' : 'Add New Model'}
                </h2>
                <p className="admin-modal-sub">
                  {editing ? 'Update model details' : 'Register a new device model'}
                </p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">
                  Brand <span className="admin-required">*</span>
                </label>
                <select
                  required
                  value={form.brandId || ''}
                  onChange={(e) => setForm({ ...form, brandId: Number(e.target.value) })}
                  className="admin-form-input"
                >
                  <option value="">Select Brand</option>
                  {brands.map((b: any) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label className="admin-label">
                  Category{' '}
                  <span style={{ color: 'var(--color-text-subtle)', fontWeight: 400 }}>(Optional)</span>
                </label>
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
                  Model Name <span className="admin-required">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="admin-form-input"
                  placeholder="e.g. iPhone 15 Pro"
                />
              </div>

              <div className="admin-field">
                <label className="admin-label">Launch Year</label>
                <input
                  type="number"
                  value={form.launchYear || ''}
                  onChange={(e) =>
                    setForm({ ...form, launchYear: e.target.value ? Number(e.target.value) : undefined })
                  }
                  className="admin-form-input"
                  placeholder="e.g. 2024"
                  min="2000"
                  max="2100"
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
                  <option value="discontinued">Discontinued</option>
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
                    ? 'Update Model'
                    : 'Create Model'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .page-header   { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: var(--space-3); }
        .admin-table   { width: 100%; border-collapse: collapse; min-width: 600px; }
        .name-cell     { display: flex; align-items: center; gap: 10px; }
        .model-avatar  { width: 32px; height: 32px; border-radius: var(--radius-xs); background: var(--gradient-brand); color: var(--color-white); display: flex; align-items: center; justify-content: center; font-size: var(--text-xs); font-weight: 700; flex-shrink: 0; }
        .name-text     { font-size: var(--text-sm); font-weight: 600; color: var(--color-text-primary); }
        .brand-chip    { font-size: var(--text-xs); color: var(--color-primary-text); background: var(--color-primary-bg); padding: 3px 10px; border-radius: var(--radius-pill); font-weight: 600; }
        .cat-chip      { font-size: var(--text-xs); color: var(--color-purple-text); background: var(--color-purple-bg); padding: 3px 10px; border-radius: var(--radius-pill); font-weight: 500; }
        .year-chip     { font-size: var(--text-xs); color: var(--color-cyan); background: var(--color-cyan-bg); padding: 3px 10px; border-radius: var(--radius-pill); font-weight: 600; }
        .no-value      { color: var(--color-border-strong); font-size: var(--text-sm); }
        .action-group  { display: flex; gap: 6px; flex-wrap: wrap; }
        .status-dot    { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
        .status-dot--success { background: var(--color-success); }
        .status-dot--warning { background: var(--color-warning); }
        .toggle-discontinued { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: var(--radius-pill); font-size: var(--text-xs); font-weight: 600; color: var(--color-warning-text); background: var(--color-warning-bg); border: 1px solid var(--color-warning-border); cursor: pointer; transition: opacity var(--duration-fast); }
        .filter-select { padding: 9px 14px; }
      `}</style>
    </div>
  );
};

export default ModelPage;