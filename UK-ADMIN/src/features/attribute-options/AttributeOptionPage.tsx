import React, { useState } from 'react';
import { useAttributeOptions, useCreateAttributeOption, useUpdateAttributeOption, useDeleteAttributeOption } from './attributeOption.hooks';
import { useAttributes } from '../attributes/attribute.hooks';
import { AttributeOption, CreateAttributeOptionDto } from './attributeOption.api';

const EMPTY: CreateAttributeOptionDto = { attributeId: 0, value: '', label: '', sortOrder: 0 };

export default function AttributeOptionPage() {
  const [filterAttrId, setFilterAttrId] = useState<number | undefined>();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<AttributeOption | null>(null);
  const [form, setForm] = useState<CreateAttributeOptionDto>(EMPTY);

  const { data: optionsData, isLoading } = useAttributeOptions(filterAttrId);
  const { data: attrsData } = useAttributes();
  const createMut = useCreateAttributeOption();
  const updateMut = useUpdateAttributeOption();
  const deleteMut = useDeleteAttributeOption();

  const options: AttributeOption[] = Array.isArray(optionsData) ? optionsData : (optionsData?.data || []);
  const attrs = Array.isArray(attrsData) ? attrsData : (attrsData?.data || []);

  const openEdit = (o: AttributeOption) => {
    setEditing(o);
    setForm({ attributeId: o.attributeId, value: o.value, label: o.label, sortOrder: o.sortOrder });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.attributeId) return;
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: form });
    else await createMut.mutateAsync(form);
    closeModal();
  };

  const closeModal = () => { setIsOpen(false); setEditing(null); setForm(EMPTY); };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Attribute Options</h1>
          <p className="admin-page-subtitle">{options.length} option{options.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <select value={filterAttrId || ''} onChange={e => setFilterAttrId(e.target.value ? Number(e.target.value) : undefined)} className="admin-form-input" style={{ width: 'auto' }}>
            <option value="">All Attributes</option>
            {attrs.map((a: any) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
          <button onClick={() => setIsOpen(true)} className="admin-btn-primary">+ Add Option</button>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
            <thead>
              <tr>{['ID', 'Attribute', 'Value', 'Label', 'Sort Order', 'Actions'].map(h => <th key={h} className="admin-th">{h}</th>)}</tr>
            </thead>
            <tbody>
              {options.length === 0 ? (
                <tr><td colSpan={6} className="admin-empty-cell">
                  <div className="admin-empty-icon">🏷️</div>
                  <div className="admin-empty-text">No options found.</div>
                </td></tr>
              ) : options.map((o, i) => (
                <tr key={o.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td">
                    <span style={{ fontSize: 'var(--text-xs)', background: 'var(--color-primary-bg)', color: 'var(--color-primary-text)', padding: '2px 8px', borderRadius: 'var(--radius-pill)', fontWeight: 600 }}>
                      {o.attribute?.label || o.attributeId}
                    </span>
                  </td>
                  <td className="admin-td" style={{ fontWeight: 600 }}>{o.value}</td>
                  <td className="admin-td">{o.label}</td>
                  <td className="admin-td">{o.sortOrder}</td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(o)} className="admin-edit-btn">Edit</button>
                      <button onClick={() => { if (window.confirm('Delete?')) deleteMut.mutate(o.id); }} className="admin-delete-btn">Delete</button>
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
          <div className="admin-modal modal-box" style={{ maxWidth: 440 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Option' : 'Add Option'}</h2>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Attribute <span className="admin-required">*</span></label>
                <select required value={form.attributeId || ''} onChange={e => setForm({ ...form, attributeId: Number(e.target.value) })} className="admin-form-input">
                  <option value="">Select Attribute</option>
                  {attrs.map((a: any) => <option key={a.id} value={a.id}>{a.label}</option>)}
                </select>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Value <span className="admin-required">*</span></label>
                  <input required value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} className="admin-form-input" placeholder="e.g. black" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Label <span className="admin-required">*</span></label>
                  <input required value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} className="admin-form-input" placeholder="e.g. Black" />
                </div>
              </div>
              <div className="admin-field">
                <label className="admin-label">Sort Order</label>
                <input type="number" value={form.sortOrder ?? 0} onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) })} className="admin-form-input" />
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