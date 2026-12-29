import React, { useState, useMemo } from 'react';
import { Search, X, Download, FileText, ArrowUpRight, ArrowDownLeft, CreditCard, RefreshCw } from 'lucide-react';
import { useCustomerBalances, useCustomerLedger } from './balanceSheet.hooks';
import { CustomerBalance, LedgerEntry } from './balanceSheet.api';

const LedgerModal = ({ customerId, onClose }: { customerId: number; onClose: () => void }) => {
  const { data, isLoading, refetch } = useCustomerLedger(customerId);

  // Defensive unwrapping for any backend response shape:
  // 1. Direct object: { customer: {...}, ledger: [...] }
  // 2. Wrapped: { data: { customer: {...}, ledger: [...] } }
  // 3. Nested: { data: { data: { ... } } }
  const customer = (data as any)?.customer || (data as any)?.data?.customer || (data as any)?.data?.data?.customer || null;
  const ledgerRaw = (data as any)?.ledger || (data as any)?.data?.ledger || (data as any)?.data?.data?.ledger || [];
  const ledger: LedgerEntry[] = Array.isArray(ledgerRaw) ? ledgerRaw : [];

  const groupedLedger = useMemo(() => {
    const groups: Record<string, LedgerEntry[]> = {};
    ledger.forEach((e) => {
      const dateObj = new Date(e.date);
      const month = !isNaN(dateObj.getTime())
        ? dateObj.toLocaleString('default', { month: 'long', year: 'numeric' })
        : 'Transactions';
      if (!groups[month]) groups[month] = [];
      groups[month].push(e);
    });
    return groups;
  }, [ledger]);

  const handleExport = () => {
    if (ledger.length === 0) return;
    const headers = ['Date', 'Product Name / Description (with 20% VAT)', 'Purchase Amount (£)', 'Payments (£)', 'Payment Mode', 'Running Balance (£)'];
    const rows = ledger.map((e) => [
      e.date ? e.date.split('T')[0] : '',
      `"${(e.description || '').replace(/"/g, '""')}"`,
      Number(e.debit || 0).toFixed(2),
      Number(e.credit || 0).toFixed(2),
      e.paymentMode || 'cash',
      Number(e.runningBalance || 0).toFixed(2),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${customer?.name || 'Customer'}_Balance_Sheet_VAT.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="admin-overlay" style={{ zIndex: 9999 }}>
      <div
        className="admin-modal modal-box"
        style={{
          maxWidth: 920,
          width: '95%',
          height: '90vh',
          display: 'flex',
          flexDirection: 'column',
          right: 0,
          position: 'absolute',
          top: 0,
          bottom: 0,
          borderRadius: 0,
          backgroundColor: '#ffffff',
          boxShadow: '-4px 0 24px rgba(0,0,0,0.15)',
        }}
      >
        {/* Modal Header */}
        <div
          className="admin-modal-header"
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--color-border, #e2e8f0)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={20} color="var(--color-primary, #4f46e5)" />
              <h2 className="admin-modal-title" style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                {customer?.name || 'Customer'} Balance Details
              </h2>
            </div>
            <p className="admin-modal-sub" style={{ fontSize: '13px', color: '#64748b', margin: '2px 0 0 28px' }}>
              {customer?.phone ? `📞 ${customer.phone}` : 'No contact phone recorded'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              onClick={() => refetch()}
              className="admin-btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                color: '#334155',
              }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <button
              onClick={handleExport}
              disabled={ledger.length === 0}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                background: 'var(--color-primary, #4f46e5)',
                color: '#ffffff',
                border: 'none',
                borderRadius: 6,
                cursor: ledger.length > 0 ? 'pointer' : 'not-allowed',
                fontSize: '12px',
                fontWeight: 600,
                opacity: ledger.length > 0 ? 1 : 0.6,
              }}
            >
              <Download size={14} /> Export to Excel / CSV
            </button>
            <button
              onClick={onClose}
              className="admin-close-btn"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: 6,
                color: '#94a3b8',
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, backgroundColor: '#f9fafb' }}>
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: 48, color: '#64748b', fontSize: '14px' }}>
              Loading ledger statement...
            </div>
          ) : ledger.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, color: '#64748b', fontSize: '14px' }}>
              No transactions found for this customer.
            </div>
          ) : (
            <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fef3c7', borderBottom: '1px solid #fde68a' }}>
                    <th className="admin-th" style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 700, color: '#92400e' }}>Date</th>
                    <th className="admin-th" style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 700, color: '#92400e' }}>Product Name / Description (Net + 20% VAT)</th>
                    <th className="admin-th" style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: '#92400e' }}>Total Amount (£)</th>
                    <th className="admin-th" style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: '#92400e' }}>Payments (£)</th>
                    <th className="admin-th" style={{ padding: '12px 16px', textAlign: 'center', fontWeight: 700, color: '#92400e' }}>Payment Mode</th>
                    <th className="admin-th" style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: '#92400e' }}>Running Balance (£)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(groupedLedger).map(([month, entries]) => (
                    <React.Fragment key={month}>
                      <tr>
                        <td
                          colSpan={6}
                          style={{
                            padding: '8px 16px',
                            backgroundColor: '#f1f5f9',
                            fontWeight: 700,
                            color: '#475569',
                            fontSize: '12px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            borderBottom: '1px solid #e2e8f0',
                          }}
                        >
                          📅 {month}
                        </td>
                      </tr>
                      {entries.map((entry) => (
                        <tr key={entry.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 16px', fontFamily: 'monospace', fontSize: '12px', color: '#475569' }}>
                            {entry.date ? entry.date.split('T')[0] : '-'}
                          </td>
                          <td style={{ padding: '10px 16px', color: '#0f172a', fontWeight: 500 }}>
                            {entry.description}
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                            {Number(entry.debit) > 0 ? `£${Number(entry.debit).toFixed(2)}` : '—'}
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600, color: '#15803d' }}>
                            {Number(entry.credit) > 0 ? `£${Number(entry.credit).toFixed(2)}` : '—'}
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: 12,
                                fontSize: '11px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                background: '#f1f5f9',
                                color: '#475569',
                              }}
                            >
                              {entry.paymentMode || 'cash'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 700, color: 'var(--color-primary, #4f46e5)' }}>
                            £{Number(entry.runningBalance || 0).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const BalanceSheetPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const { data, isLoading, refetch } = useCustomerBalances();

  // Defensively unwrap data for any backend shape (direct array, { data: [...] }, or { success: true, data: [...] })
  const balances: CustomerBalance[] = useMemo(() => {
    if (Array.isArray(data)) return data;
    if (Array.isArray((data as any)?.data)) return (data as any).data;
    if (Array.isArray((data as any)?.data?.data)) return (data as any).data.data;
    return [];
  }, [data]);

  const filteredBalances = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return balances;
    return balances.filter((c) => {
      const nameMatch = c.name?.toLowerCase().includes(term);
      const phoneMatch = c.phone?.toLowerCase().includes(term);
      return nameMatch || phoneMatch;
    });
  }, [balances, search]);

  const totalOutstanding = useMemo(() => {
    return balances.reduce((sum, c) => sum + Number(c.balance || 0), 0);
  }, [balances]);

  const totalReceivables = useMemo(() => {
    return balances.reduce((sum, c) => sum + Number(c.totalPurchases || 0), 0);
  }, [balances]);

  const totalCollected = useMemo(() => {
    return balances.reduce((sum, c) => sum + Number(c.totalPaid || 0), 0);
  }, [balances]);

  return (
    <div style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CreditCard size={28} color="var(--color-primary, #4f46e5)" />
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Customer Balance Sheet
            </h1>
          </div>
          <p style={{ fontSize: '14px', color: '#64748b', marginTop: 4 }}>
            Accounts receivable &amp; customer statement ledger with UK Standard 20% VAT
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => refetch()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              fontSize: '13px',
              fontWeight: 600,
              color: '#334155',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
          >
            <RefreshCw size={14} /> Refresh Balances
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ backgroundColor: '#ffffff', padding: '18px 20px', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>
              Total Invoiced (Gross)
            </span>
            <ArrowUpRight size={16} color="#4f46e5" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', marginTop: 6 }}>
            £{totalReceivables.toFixed(2)}
          </div>
          <span style={{ fontSize: '12px', color: '#64748b', marginTop: 2, display: 'block' }}>
            Includes 20% UK VAT on Sales
          </span>
        </div>

        <div style={{ backgroundColor: '#ffffff', padding: '18px 20px', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>
              Total Paid Receipts
            </span>
            <ArrowDownLeft size={16} color="#16a34a" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#16a34a', marginTop: 6 }}>
            £{totalCollected.toFixed(2)}
          </div>
          <span style={{ fontSize: '12px', color: '#64748b', marginTop: 2, display: 'block' }}>
            Total cleared customer payments
          </span>
        </div>

        <div style={{ backgroundColor: '#ffffff', padding: '18px 20px', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>
              Outstanding Balance
            </span>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: totalOutstanding > 0 ? '#fef3c7' : '#dcfce7', color: totalOutstanding > 0 ? '#b45309' : '#15803d' }}>
              {totalOutstanding > 0 ? 'Receivable' : 'Settled'}
            </span>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: totalOutstanding > 0 ? '#d97706' : '#0f172a', marginTop: 6 }}>
            £{totalOutstanding.toFixed(2)}
          </div>
          <span style={{ fontSize: '12px', color: '#64748b', marginTop: 2, display: 'block' }}>
            Remaining balance due from accounts
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        {/* Search & Filter Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '380px' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by customer name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                fontSize: '13px',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                backgroundColor: '#ffffff',
                outline: 'none',
              }}
            />
          </div>
          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>
            Showing {filteredBalances.length} customer account{filteredBalances.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>Customer</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>Phone</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', textAlign: 'right' }}>Total Purchases (£)</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', textAlign: 'right' }}>Total Paid (£)</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', textAlign: 'right' }}>Balance Due (£)</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: '#64748b', fontSize: '14px' }}>
                    Loading customer balances...
                  </td>
                </tr>
              ) : filteredBalances.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: '#64748b', fontSize: '14px' }}>
                    No customer accounts found matching your search.
                  </td>
                </tr>
              ) : (
                filteredBalances.map((cust, i) => {
                  const hasDebt = Number(cust.balance) > 0;
                  return (
                    <tr
                      key={cust.id}
                      onClick={() => setSelectedCustomerId(cust.id)}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        backgroundColor: i % 2 === 0 ? '#ffffff' : '#fcfcfd',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = i % 2 === 0 ? '#ffffff' : '#fcfcfd')}
                    >
                      <td style={{ padding: '14px 18px', fontWeight: 600, color: '#0f172a' }}>
                        {cust.name}
                      </td>
                      <td style={{ padding: '14px 18px', color: '#64748b', fontSize: '13px', fontFamily: 'monospace' }}>
                        {cust.phone || '—'}
                      </td>
                      <td style={{ padding: '14px 18px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                        £{Number(cust.totalPurchases || 0).toFixed(2)}
                      </td>
                      <td style={{ padding: '14px 18px', textAlign: 'right', fontWeight: 600, color: '#16a34a' }}>
                        £{Number(cust.totalPaid || 0).toFixed(2)}
                      </td>
                      <td style={{ padding: '14px 18px', textAlign: 'right', fontWeight: 700 }}>
                        <span style={{ color: hasDebt ? '#d97706' : '#0f172a' }}>
                          £{Number(cust.balance || 0).toFixed(2)}
                        </span>
                      </td>
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCustomerId(cust.id);
                          }}
                          style={{
                            padding: '6px 12px',
                            background: '#eef2ff',
                            color: '#4f46e5',
                            border: '1px solid #e0e7ff',
                            borderRadius: 6,
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <FileText size={13} /> View Ledger
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ledger Modal Dialog */}
      {selectedCustomerId !== null && (
        <LedgerModal
          customerId={selectedCustomerId}
          onClose={() => setSelectedCustomerId(null)}
        />
      )}
    </div>
  );
};

export default BalanceSheetPage;
