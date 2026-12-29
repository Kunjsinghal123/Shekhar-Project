import React, { useState } from 'react';
import { BarChart2, Plus, Pencil, Trash2 } from 'lucide-react';
import { useProfitLoss, useCreateProfitLoss, useUpdateProfitLoss, useDeleteProfitLoss } from './profitLoss.hooks';
import { ProfitLoss, CreateProfitLossDto } from './profitLoss.api';

const EMPTY: CreateProfitLossDto = {
  date: new Date().toISOString().split('T')[0],  // backend: `date`
  totalRevenue:  0,  // backend: `totalRevenue`
  totalCost:     0,  // backend: `totalCost`
  totalExpenses: 0,  // backend: `totalExpenses`
  netProfit:     0,
  notes: '',         // backend: `notes`
};

export const ProfitLossPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProfitLoss | null>(null);
  const [form, setForm] = useState<CreateProfitLossDto>(EMPTY);

  const { data, isLoading } = useProfitLoss();
  const createMut = useCreateProfitLoss();
  const updateMut = useUpdateProfitLoss();
  const deleteMut = useDeleteProfitLoss();

  const items: ProfitLoss[] = Array.isArray(data) ? data : (data?.data || []);

  const fmt = (n: number) =>
    `£${Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const totalNetProfit = items.reduce((a, i) => a + Number(i.netProfit || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data: form });
    } else {
      await createMut.mutateAsync(form);
    }
    closeModal();
  };

  const openEdit = (item: ProfitLoss) => {
    setEditing(item);
    setForm({
      date:          item.date,
      totalRevenue:  item.totalRevenue,
      totalCost:     item.totalCost,
      totalExpenses: item.totalExpenses,
      netProfit:     item.netProfit,
      notes:         item.notes || '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setEditing(null); setForm(EMPTY); };

  const profitStyle = (val: number): React.CSSProperties => ({
    fontWeight: 700,
    color: val >= 0 ? 'var(--color-success-text)' : 'var(--color-danger-text)',
  });

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Profit &amp; Loss</h1>
          <p className="admin-page-subtitle">{items.length} report{items.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Plus size={16} /> Add Report
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        <div style={{ background: totalNetProfit >= 0 ? 'var(--color-success-bg)' : 'var(--color-danger-bg)', borderRadius: 'var(--radius-md)', padding: '1rem 1.25rem', border: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: 'var(--stat-value-size)', fontWeight: 700, color: totalNetProfit >= 0 ? 'var(--color-success-text)' : 'var(--color-danger-text)' }}>{fmt(totalNetProfit)}</div>
          <div style={{ fontSize: 'var(--stat-label-size)', color: 'var(--color-text-muted)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Net Profit (All Time)</div>
        </div>
        <div style={{ background: 'var(--color-primary-bg)', borderRadius: 'var(--radius-md)', padding: '1rem 1.25rem', border: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: 'var(--stat-value-size)', fontWeight: 700, color: 'var(--color-primary-text)' }}>{fmt(items.reduce((a, i) => a + Number(i.totalRevenue || 0), 0))}</div>
          <div style={{ fontSize: 'var(--stat-label-size)', color: 'var(--color-text-muted)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Total Revenue</div>
        </div>
        <div style={{ background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-md)', padding: '1rem 1.25rem', border: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: 'var(--stat-value-size)', fontWeight: 700, color: 'var(--color-danger-text)' }}>{fmt(items.reduce((a, i) => a + Number(i.totalExpenses || 0), 0))}</div>
          <div style={{ fontSize: 'var(--stat-label-size)', color: 'var(--color-text-muted)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Total Expenses</div>
        </div>
      </div>

      {/* Table */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
            <thead>
              <tr>
                {['ID', 'Date', 'Revenue', 'Cost', 'Expenses', 'Net Profit', 'Notes', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="admin-empty-cell">
                    <div className="admin-empty-icon"><BarChart2 size={36} /></div>
                    <div className="admin-empty-text">No profit/loss reports yet.</div>
                  </td>
                </tr>
              ) : items.map((item, i) => (
                <tr key={item.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td" style={{ fontWeight: 600 }}>
                    {new Date(item.date).toLocaleDateString('en-GB')}
                  </td>
                  <td className="admin-td" style={{ color: 'var(--color-primary-text)', fontWeight: 600 }}>{fmt(item.totalRevenue)}</td>
                  <td className="admin-td">{fmt(item.totalCost)}</td>
                  <td className="admin-td" style={{ color: 'var(--color-danger-text)' }}>{fmt(item.totalExpenses)}</td>
                  <td className="admin-td" style={profitStyle(item.netProfit)}>{fmt(item.netProfit)}</td>
                  <td className="admin-td" style={{ color: 'var(--color-text-muted)', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.notes || '—'}
                  </td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(item)} className="admin-edit-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Pencil size={11} /> Edit</button>
                      <button onClick={() => { if (window.confirm('Delete this report?')) deleteMut.mutate(item.id); }} className="admin-delete-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Trash2 size={11} /> Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 480 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Report' : 'Add P&L Report'}</h2>
                <p className="admin-modal-sub">{editing ? 'Update profit & loss record' : 'Create new P&L entry'}</p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Date <span className="admin-required">*</span></label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                  className="admin-form-input"
                  disabled={!!editing}
                />
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Total Revenue (£)</label>
                  <input type="number" step="0.01" min={0} value={form.totalRevenue || ''} onChange={e => setForm({ ...form, totalRevenue: Number(e.target.value) })} className="admin-form-input" placeholder="0.00" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Total Cost (£)</label>
                  <input type="number" step="0.01" min={0} value={form.totalCost || ''} onChange={e => setForm({ ...form, totalCost: Number(e.target.value) })} className="admin-form-input" placeholder="0.00" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Total Expenses (£)</label>
                  <input type="number" step="0.01" min={0} value={form.totalExpenses || ''} onChange={e => setForm({ ...form, totalExpenses: Number(e.target.value) })} className="admin-form-input" placeholder="0.00" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Net Profit (£)</label>
                  <input type="number" step="0.01" value={form.netProfit || ''} onChange={e => setForm({ ...form, netProfit: Number(e.target.value) })} className="admin-form-input" placeholder="Auto-calculated if blank" />
                </div>
              </div>
              <div className="admin-field">
                <label className="admin-label">Notes</label>
                <textarea
                  value={form.notes || ''}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  className="admin-form-input"
                  rows={2}
                  placeholder="Optional notes..."
                  style={{ resize: 'vertical' }}
                />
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

export default ProfitLossPage;