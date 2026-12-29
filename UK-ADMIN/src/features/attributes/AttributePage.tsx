import React, { useState } from 'react';
import { useAttributes, useCreateAttribute, useUpdateAttribute, useDeleteAttribute } from './attribute.hooks';
import { Attribute, CreateAttributeDto, AttributeDataType, AttributeScope } from './attribute.api';

const DATA_TYPES: AttributeDataType[] = ['TEXT', 'NUMBER', 'DECIMAL', 'BOOLEAN', 'SELECT', 'MULTISELECT', 'DATE'];
const SCOPES: AttributeScope[] = ['PRODUCT', 'VARIANT', 'ITEM'];

const EMPTY: CreateAttributeDto = {
  code: '',
  label: '',
  dataType: 'TEXT',
  scope: 'PRODUCT',
  isVariant: false,
  status: 'active',
};

export default function AttributePage() {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Attribute | null>(null);
  const [form, setForm] = useState<CreateAttributeDto>(EMPTY);

  const { data, isLoading } = useAttributes();
  const createMut = useCreateAttribute();
  const updateMut = useUpdateAttribute();
  const deleteMut = useDeleteAttribute();

  const attrs: Attribute[] = Array.isArray(data) ? data : (data?.data || []);

  const openEdit = (a: Attribute) => {
    setEditing(a);
    setForm({ code: a.code, label: a.label, dataType: a.dataType, scope: a.scope, isVariant: a.isVariant, status: a.status });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: form });
    else await createMut.mutateAsync(form);
    closeModal();
  };

  const closeModal = () => { setIsOpen(false); setEditing(null); setForm(EMPTY); };

  const scopeColor = (scope: AttributeScope) => {
    const map: Record<AttributeScope, React.CSSProperties> = {
      PRODUCT: { background: 'var(--color-primary-bg)', color: 'var(--color-primary-text)' },
      VARIANT: { background: 'var(--color-purple-bg)', color: 'var(--color-purple-text)' },
      ITEM:    { background: 'var(--color-success-bg)', color: 'var(--color-success-text)' },
    };
    return { ...map[scope], display: 'inline-block', padding: '2px 10px', borderRadius: 'var(--radius-pill)', fontSize: 'var(--chip-font-size)', fontWeight: 700 };
  };

  const dtColor = (dt: AttributeDataType): React.CSSProperties => ({
    background: 'var(--color-bg-muted)', color: 'var(--color-text-subtle)',
    display: 'inline-block', padding: '2px 8px', borderRadius: 'var(--radius-xs)',
    fontSize: 'var(--chip-font-size)', fontWeight: 600, border: '1px solid var(--color-border)',
  });

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Attributes</h1>
          <p className="admin-page-subtitle">{attrs.length} attribute{attrs.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setIsOpen(true)} className="admin-btn-primary">+ Add Attribute</button>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
            <thead>
              <tr>
                {['ID', 'Code', 'Label', 'Data Type', 'Scope', 'Variant?', 'Status', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {attrs.length === 0 ? (
                <tr><td colSpan={8} className="admin-empty-cell">
                  <div className="admin-empty-icon">🏷️</div>
                  <div className="admin-empty-text">No attributes found.</div>
                </td></tr>
              ) : attrs.map((a, i) => (
                <tr key={a.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td" style={{ fontFamily: 'monospace', fontSize: 'var(--text-xs)', fontWeight: 600 }}>{a.code}</td>
                  <td className="admin-td" style={{ fontWeight: 600 }}>{a.label}</td>
                  <td className="admin-td"><span style={dtColor(a.dataType)}>{a.dataType}</span></td>
                  <td className="admin-td"><span style={scopeColor(a.scope)}>{a.scope}</span></td>
                  <td className="admin-td">
                    <span style={{
                      display: 'inline-block', padding: '2px 10px', borderRadius: 'var(--radius-pill)',
                      fontSize: 'var(--chip-font-size)', fontWeight: 700,
                      background: a.isVariant ? 'var(--color-success-bg)' : 'var(--color-bg-muted)',
                      color: a.isVariant ? 'var(--color-success-text)' : 'var(--color-text-subtle)',
                    }}>{a.isVariant ? 'Yes' : 'No'}</span>
                  </td>
                  <td className="admin-td">
                    <button
                      onClick={() => updateMut.mutate({ id: a.id, data: { status: a.status === 'active' ? 'inactive' : 'active' } })}
                      className={a.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}
                    >● {a.status}</button>
                  </td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(a)} className="admin-edit-btn">Edit</button>
                      <button onClick={() => { if (window.confirm('Delete?')) deleteMut.mutate(a.id); }} className="admin-delete-btn">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 480 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Attribute' : 'Add Attribute'}</h2>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Code <span className="admin-required">*</span></label>
                  <input required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="admin-form-input" placeholder="e.g. color" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Label <span className="admin-required">*</span></label>
                  <input required value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} className="admin-form-input" placeholder="e.g. Color" />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Data Type <span className="admin-required">*</span></label>
                  <select value={form.dataType} onChange={e => setForm({ ...form, dataType: e.target.value as AttributeDataType })} className="admin-form-input">
                    {DATA_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="admin-field">
                  <label className="admin-label">Scope <span className="admin-required">*</span></label>
                  <select value={form.scope} onChange={e => setForm({ ...form, scope: e.target.value as AttributeScope })} className="admin-form-input">
                    {SCOPES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })} className="admin-form-input">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="admin-field" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                  <label className="admin-label" style={{ marginBottom: 10 }}>
                    <input type="checkbox" checked={!!form.isVariant} onChange={e => setForm({ ...form, isVariant: e.target.checked })} style={{ marginRight: 8 }} />
                    Is Variant Attribute?
                  </label>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" className="admin-btn-primary" disabled={createMut.isPending || updateMut.isPending}>
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}