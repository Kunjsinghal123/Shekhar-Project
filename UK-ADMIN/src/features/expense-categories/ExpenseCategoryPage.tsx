import React, { useState } from 'react';
import { Tag, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useExpenseCategories,
  useCreateExpenseCategory,
  useUpdateExpenseCategory,
  useDeleteExpenseCategory,
} from './expenseCategory.hooks';
import { ExpenseCategory, CreateExpenseCategoryDto } from './expenseCategory.api';

const EMPTY: CreateExpenseCategoryDto = { name: '', status: 'active' };

export const ExpenseCategoryPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseCategory | null>(null);
  const [form, setForm] = useState<CreateExpenseCategoryDto>(EMPTY);

  const { data, isLoading } = useExpenseCategories();
  const createMut = useCreateExpenseCategory();
  const updateMut = useUpdateExpenseCategory();
  const deleteMut = useDeleteExpenseCategory();

  const items: ExpenseCategory[] = data?.data || data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data: form });
    } else {
      await createMut.mutateAsync(form);
    }
    closeModal();
  };

  const openEdit = (item: ExpenseCategory) => {
    setEditing(item);
    setForm({ name: item.name, status: item.status });
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setEditing(null); setForm(EMPTY); };

  const handleToggle = (item: ExpenseCategory) => {
    updateMut.mutate({ id: item.id, data: { status: item.status === 'active' ? 'inactive' : 'active' } });
  };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Expense Categories</h1>
          <p className="admin-page-subtitle">{items.length} categor{items.length !== 1 ? 'ies' : 'y'}</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">
          <Plus size={16} /> Add Category
        </button>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
            <thead>
              <tr>
                {['ID', 'Name', 'Status', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="admin-empty-cell">
                    <div className="admin-empty-icon"><Tag size={36} /></div>
                    <div className="admin-empty-text">No expense categories found. Add your first one!</div>
                  </td>
                </tr>
              ) : (
                items.map((item, i) => (
                  <tr key={item.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 'var(--radius-xs)',
                          background: `hsl(${(item.name.charCodeAt(0) * 47) % 360}, 55%, 55%)`,
                          color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 700, fontSize: 'var(--text-xs)', flexShrink: 0,
                        }}>
                          {item.name[0].toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{item.name}</span>
                      </div>
                    </td>
                    <td className="admin-td">
                      <button
                        onClick={() => handleToggle(item)}
                        className={item.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}
                      >
                        ● {item.status}
                      </button>
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => openEdit(item)} className="admin-edit-btn"><Pencil size={11} /> Edit</button>
                        <button onClick={() => { if (window.confirm('Delete this category?')) deleteMut.mutate(item.id); }} className="admin-delete-btn"><Trash2 size={11} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 400 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Category' : 'Add Category'}</h2>
                <p className="admin-modal-sub">{editing ? 'Update expense category' : 'Create new expense category'}</p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Name <span className="admin-required">*</span></label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="admin-form-input"
                  placeholder="e.g. Rent, Utilities, Salary"
                  autoFocus
                />
              </div>
              <div className="admin-field">
                <label className="admin-label">Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })} className="admin-form-input">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" disabled={createMut.isPending || updateMut.isPending} className="admin-btn-primary">
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseCategoryPage;