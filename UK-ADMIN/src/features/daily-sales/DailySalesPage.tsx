import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { useDailySales } from './dailySales.hooks';
import { DailySales } from './dailySales.api';

// IST-safe today date
const getTodayIST = () =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Convert any ISO date string to IST date string (YYYY-MM-DD)
const toIST = (dateStr: string) => {
  const d = new Date(dateStr);
  return new Date(d.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
};

// Timezone-safe display: "2026-06-11" → "11/6/2026"
const fmtDate = (dateStr: string) => {
  const [y, m, d] = dateStr.slice(0, 10).split('-');
  return `${Number(d)}/${Number(m)}/${y}`;
};

export const DailySalesPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState('');

  const { data, isLoading } = useDailySales(
    selectedDate || undefined,
    selectedDate || undefined,
    !!selectedDate,
  );

  const allItems: DailySales[] = Array.isArray(data) ? data : (data?.data || []);
  const items: DailySales[] = selectedDate
    ? allItems.filter(i =>
        toIST(i.date) === selectedDate &&
        (Number(i.totalSales) > 0 || Number(i.totalOrders) > 0 || Number(i.totalPayments) > 0)
      )
    : [];

  const totalSales    = items.reduce((a, i) => a + Number(i.totalSales    || 0), 0);
  const totalPayments = items.reduce((a, i) => a + Number(i.totalPayments || 0), 0);
  const totalOrders   = items.reduce((a, i) => a + Number(i.totalOrders   || 0), 0);

  const fmt = (n: number) =>
    `£${Number(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Daily Sales</h1>
          <p className="admin-page-subtitle">
            {selectedDate ? `${items.length} record${items.length !== 1 ? 's' : ''}` : 'Select a date to view records'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="admin-form-input"
            style={{ width: 'auto' }}
          />
          {selectedDate && (
            <button onClick={() => setSelectedDate('')} className="admin-btn-cancel" style={{ padding: '6px 12px' }}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      {selectedDate && items.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total Sales',    value: fmt(totalSales),    bg: 'var(--color-primary-bg)', color: 'var(--color-primary-text)' },
            { label: 'Total Payments', value: fmt(totalPayments), bg: 'var(--color-success-bg)', color: 'var(--color-success-text)' },
            { label: 'Total Orders',   value: totalOrders,        bg: 'var(--color-warning-bg)', color: 'var(--color-warning-text)' },
          ].map(s => (
            <div key={s.label} style={{ background: s.bg, borderRadius: 'var(--radius-md)', padding: '1rem 1.25rem', border: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: 'var(--stat-value-size)', fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 'var(--stat-label-size)', color: 'var(--color-text-muted)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Empty states */}
      {!selectedDate && (
        <div className="admin-table-card">
          <div className="admin-empty-cell">
            <div className="admin-empty-icon"><TrendingUp size={36} /></div>
            <div className="admin-empty-text">Select a date to view sales data.</div>
          </div>
        </div>
      )}

      {selectedDate && items.length === 0 && (
        <div className="admin-table-card">
          <div className="admin-empty-cell">
            <div className="admin-empty-icon"><TrendingUp size={36} /></div>
            <div className="admin-empty-text">No sales data for {fmtDate(selectedDate)}.</div>
          </div>
        </div>
      )}

      {/* Table */}
      {selectedDate && items.length > 0 && (
        <div className="admin-table-card">
          <div className="table-wrap">
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 650 }}>
              <thead>
                <tr>
                  {['ID', 'Date', 'Total Sales', 'Orders', 'Payments'].map(h => (
                    <th key={h} className="admin-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={item.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td" style={{ fontWeight: 600 }}>{fmtDate(toIST(item.date))}</td>
                    <td className="admin-td" style={{ fontWeight: 600, color: 'var(--color-primary-text)' }}>{fmt(item.totalSales)}</td>
                    <td className="admin-td">{item.totalOrders}</td>
                    <td className="admin-td" style={{ fontWeight: 600, color: 'var(--color-success-text)' }}>{fmt(item.totalPayments)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DailySalesPage;