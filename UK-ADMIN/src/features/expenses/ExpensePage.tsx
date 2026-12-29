import React, { useState } from 'react';
import { Receipt, Plus, Pencil, Trash2 } from 'lucide-react';
import { useExpenses, useCreateExpense, useUpdateExpense, useDeleteExpense } from './expense.hooks';
import { useActiveExpenseCategories } from '../expense-categories/expenseCategory.hooks';
import { Expense, CreateExpenseDto } from './expense.api';

// FIX: form now uses backend field names — `date` and `description`
const EMPTY: CreateExpenseDto = {
  categoryId: 0,
  amount: 0,
  date: new Date().toISOString().split('T')[0],
  description: '',
};

export const ExpensePage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [form, setForm] = useState<CreateExpenseDto>(EMPTY);

  const { data, isLoading } = useExpenses();
  const { data: categoriesData } = useActiveExpenseCategories();
  const createMut = useCreateExpense();
  const updateMut = useUpdateExpense();
  const deleteMut = useDeleteExpense();

  const items: Expense[] = (data as any)?.data ?? data ?? [];
  const categories: { id: number; name: string }[] =
    (categoriesData as any)?.data ?? categoriesData ?? [];

  const totalAmount = items.reduce((a, i) => a + Number(i.amount || 0), 0);

  const fmt = (n: number) =>
    `£${Number(n).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.categoryId || !form.amount || !form.date) return;
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data: form });
    } else {
      await createMut.mutateAsync(form);
    }
    closeModal();
  };

  const openEdit = (item: Expense) => {
    setEditing(item);
    setForm({
      categoryId: item.categoryId,
      amount: item.amount,
      // FIX: use `date` field, strip time component if present
      date: item.date?.split('T')[0] ?? new Date().toISOString().split('T')[0],
      description: item.description ?? '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
    setForm(EMPTY);
  };

  if (isLoading)
    return (
      <div className="admin-loading-wrap">
        <div className="admin-spinner" />
      </div>
    );

  return (
    <div className="admin-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 28,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="admin-page-title">Other Expenses</h1>
          <p className="admin-page-subtitle">
            {items.length} record{items.length !== 1 ? 's' : ''} · Total:{' '}
            {fmt(totalAmount)}
          </p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">
          <Plus size={16} /> Add Expense
        </button>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 750 }}>
            <thead>
              <tr>
                {['ID', 'Date', 'Category', 'Amount', 'Description', 'Actions'].map(
                  (h) => (
                    <th key={h} className="admin-th">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-empty-cell">
                    <div className="admin-empty-icon">
                      <Receipt size={36} />
                    </div>
                    <div className="admin-empty-text">No expenses recorded yet.</div>
                  </td>
                </tr>
              ) : (
                items.map((item, i) => (
                  <tr
                    key={item.id}
                    className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}
                  >
                    <td className="admin-td">
                      <span className="admin-id-badge">#{i + 1}</span>
                    </td>
                    {/* FIX: use item.date */}
                    <td className="admin-td" style={{ fontWeight: 600 }}>
                      {item.date?.split('T')[0] ?? '—'}
                    </td>
                    <td className="admin-td">
                      {item.category ? (
                        <span
                          style={{
                            background: 'var(--color-purple-bg)',
                            color: 'var(--color-purple-text)',
                            borderRadius: 'var(--radius-pill)',
                            padding: '3px 10px',
                            fontSize: 'var(--chip-font-size)',
                            fontWeight: 600,
                          }}
                        >
                          {item.category.name}
                        </span>
                      ) : (
                        `#${item.categoryId}`
                      )}
                    </td>
                    <td
                      className="admin-td"
                      style={{ fontWeight: 700, color: 'var(--color-danger-text)' }}
                    >
                      {fmt(item.amount)}
                    </td>
                    {/* FIX: use item.description */}
                    <td
                      className="admin-td"
                      style={{
                        color: 'var(--color-text-muted)',
                        maxWidth: 180,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.description || '—'}
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => openEdit(item)}
                          className="admin-edit-btn"
                        >
                          <Pencil size={11} /> Edit
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this expense?'))
                              deleteMut.mutate(item.id);
                          }}
                          className="admin-delete-btn"
                        >
                          <Trash2 size={11} /> Delete
                        </button>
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
          <div className="admin-modal modal-box" style={{ maxWidth: 460 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">
                  {editing ? 'Edit Expense' : 'Add Expense'}
                </h2>
                <p className="admin-modal-sub">
                  {editing ? 'Update expense record' : 'Record a new expense'}
                </p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">
                  Category <span className="admin-required">*</span>
                </label>
                <select
                  required
                  value={form.categoryId || ''}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: Number(e.target.value) })
                  }
                  className="admin-form-input"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">
                    Amount (£) <span className="admin-required">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.amount || ''}
                    onChange={(e) =>
                      setForm({ ...form, amount: Number(e.target.value) })
                    }
                    className="admin-form-input"
                    placeholder="0.00"
                  />
                </div>
                {/* FIX: field name is `date`, not `expenseDate` */}
                <div className="admin-field">
                  <label className="admin-label">
                    Date <span className="admin-required">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date ?? ''}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="admin-form-input"
                  />
                </div>
              </div>
              {/* FIX: field name is `description`, not `remarks`. paymentMode removed — not in backend */}
              <div className="admin-field">
                <label className="admin-label">Description</label>
                <textarea
                  value={form.description ?? ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="admin-form-input"
                  rows={2}
                  placeholder="Optional description..."
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="admin-modal-footer">
                <button
                  type="button"
                  onClick={closeModal}
                  className="admin-btn-cancel"
                >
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
                    ? 'Update'
                    : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensePage;