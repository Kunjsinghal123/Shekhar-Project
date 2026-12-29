import React, { useState } from 'react';
import { useBrands, useCreateBrand, useUpdateBrand, useDeleteBrand } from './brand.hooks';
import { Brand, CreateBrandDto } from './brand.api';

const EMPTY: CreateBrandDto = { name: '', status: 'active' };

export const BrandPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState<CreateBrandDto>(EMPTY);

  const { data: brandsData, isLoading } = useBrands();
  const createMut = useCreateBrand();
  const updateMut = useUpdateBrand();
  const deleteMut = useDeleteBrand();

  const brands: Brand[] = brandsData?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: form });
    else await createMut.mutateAsync(form);
    closeModal();
  };

  const openEdit = (b: Brand) => {
    setEditing(b);
    setForm({ name: b.name, status: b.status });
    setIsModalOpen(true);
  };

  const handleToggleStatus = (b: Brand) => {
    updateMut.mutate({ id: b.id, data: { status: b.status === 'active' ? 'inactive' : 'active' } });
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this brand?')) await deleteMut.mutateAsync(id);
  };

  const closeModal = () => { setIsModalOpen(false); setEditing(null); setForm(EMPTY); };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Companies</h1>
          <p className="admin-page-subtitle">{brands.length} compan{brands.length !== 1 ? 'ies' : 'y'} registered</p>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>Example: Add laminate manufacturers or brands here (e.g., Most Preferred, Greenlam).</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">+ Add Company</button>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
            <thead>
              <tr>
                {['ID', 'Company Name', 'Slug', 'Status', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {brands.length === 0 ? (
                <tr><td colSpan={5} className="admin-empty-cell"><div className="admin-empty-icon">🏢</div><div className="admin-empty-text">No companies found. Add your first company!</div></td></tr>
              ) : brands.map((b, i) => (
                <tr key={b.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-xs)', background: `hsl(${(b.name.charCodeAt(0) * 61) % 360},60%,55%)`, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 'var(--text-xs)', flexShrink: 0 }}>
                        {b.name[0].toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{b.name}</span>
                    </div>
                  </td>
                  <td className="admin-td" style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)', fontFamily: 'monospace' }}>{b.slug}</td>
                  <td className="admin-td">
                    <button onClick={() => handleToggleStatus(b)} disabled={updateMut.isPending} className={b.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                      {b.status}
                    </button>
                  </td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(b)} className="admin-edit-btn">Edit</button>
                      <button onClick={() => handleDelete(b.id)} className="admin-delete-btn">Delete</button>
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
          <div className="admin-modal" style={{ maxWidth: 420 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Company' : 'Add Company'}</h2>
                <p className="admin-modal-sub">{editing ? 'Update company details' : 'Register a new company'}</p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Company Name <span className="admin-required">*</span></label>
                <input type="text" required autoFocus className="admin-form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Most Preferred" />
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
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update Company' : 'Create Company'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrandPage;