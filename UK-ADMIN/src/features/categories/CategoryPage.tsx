import React, { useState } from 'react';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from './category.hooks';
import { Category, CreateCategoryDto } from './category.api';

const EMPTY: CreateCategoryDto = { name: '', parentId: undefined, status: 'active' };

export const CategoryPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CreateCategoryDto>(EMPTY);

  const { data: catData, isLoading } = useCategories();
  const createMut = useCreateCategory();
  const updateMut = useUpdateCategory();
  const deleteMut = useDeleteCategory();

  const categories: Category[] = catData?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = { ...form, parentId: form.parentId || undefined };
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: payload });
    else await createMut.mutateAsync({ data: payload });
    closeModal();
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({ name: c.name, parentId: c.parentId ?? undefined, status: c.status });
    setIsModalOpen(true);
  };

  const handleToggle = (c: Category) => {
    updateMut.mutate({ id: c.id, data: { status: c.status === 'active' ? 'inactive' : 'active' } });
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this category?')) await deleteMut.mutateAsync(id);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
    setForm(EMPTY);
  };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Categories</h1>
          <p className="admin-page-subtitle">{categories.length} categor{categories.length !== 1 ? 'ies' : 'y'} registered</p>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>Example: Add broad material types here (e.g., Laminates, Plywood, Adhesives).</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">+ Add Category</button>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 480 }}>
            <thead>
              <tr>
                {['ID', 'Name', 'Parent', 'Status', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr><td colSpan={5} className="admin-empty-cell"><div className="admin-empty-icon">📂</div><div className="admin-empty-text">No categories found. Add your first category!</div></td></tr>
              ) : categories.map((c, i) => (
                <tr key={c.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td" style={{ fontWeight: 600 }}>{c.name}</td>
                  <td className="admin-td">
                    {c.parent
                      ? <span style={{ background: 'var(--color-primary-bg)', color: 'var(--color-primary-text)', padding: '2px 10px', borderRadius: 'var(--radius-pill)', fontSize: 'var(--chip-font-size)', fontWeight: 600 }}>{c.parent.name}</span>
                      : <span style={{ color: 'var(--color-text-subtle)', fontSize: 'var(--text-xs)' }}>Root</span>}
                  </td>
                  <td className="admin-td">
                    <button onClick={() => handleToggle(c)} disabled={updateMut.isPending} className={c.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                      {c.status}
                    </button>
                  </td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(c)} className="admin-edit-btn">Edit</button>
                      <button onClick={() => handleDelete(c.id)} className="admin-delete-btn">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="admin-overlay">
          <div className="admin-modal" style={{ maxWidth: 440 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Category' : 'Add Category'}</h2>
                <p className="admin-modal-sub">{editing ? 'Update category details' : 'Register a new category'}</p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Category Name <span className="admin-required">*</span></label>
                <input type="text" required autoFocus className="admin-form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Laminates" />
              </div>
              <div className="admin-field">
                <label className="admin-label">Parent Category <span style={{ color: 'var(--color-text-subtle)', fontWeight: 400 }}>(Optional)</span></label>
                <select className="admin-form-input" value={form.parentId || ''} onChange={e => setForm({ ...form, parentId: e.target.value ? Number(e.target.value) : undefined })}>
                  <option value="">None (Root)</option>
                  {categories.filter(c => !editing || c.id !== editing.id).map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="admin-field">
                <label className="admin-label">Status</label>
                <select className="admin-form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" disabled={createMut.isPending || updateMut.isPending} className="admin-btn-primary">
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryPage;