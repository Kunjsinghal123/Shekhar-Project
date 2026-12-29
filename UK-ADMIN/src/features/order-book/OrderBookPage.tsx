import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useSales } from '../sales/sale.hooks';
import { usePurchases } from '../purchases/purchase.hooks';
import { Sale } from '../sales/sale.api';
import { Purchase } from '../purchases/purchase.api';

type OrderEntry = {
  id: string;
  type: 'SALE' | 'PURCHASE';
  date: string;
  referenceNo: string;
  partyName: string;
  totalAmount: number;
  status: string;
  paymentMode: string;
  original: Sale | Purchase;
  isGroup: boolean;
  items: any[];
};

const statusStyle = (s: string, type: 'SALE' | 'PURCHASE'): React.CSSProperties => {
  const isSale = type === 'SALE';
  
  if (s === 'completed' || s === 'received') return { background: 'var(--color-success-bg)', color: 'var(--color-success-text)' };
  if (s === 'pending') return { background: 'var(--color-warning-bg)', color: 'var(--color-warning-text)' };
  if (s === 'cancelled' || s === 'returned') return { background: 'var(--color-danger-bg)', color: 'var(--color-danger-text)' };
  if (s === 'partial') return { background: 'var(--color-cyan-bg)', color: 'var(--color-cyan)' };
  
  return { background: 'var(--color-slate-bg)', color: 'var(--color-slate)' };
};

export default function OrderBookPage() {
  const currentYear = new Date().getFullYear();
  const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');
  
  const [filterMonth, setFilterMonth] = useState<string>(`${currentYear}-${currentMonth}`);
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterType, setFilterType] = useState<'ALL' | 'SALE' | 'PURCHASE'>('ALL');
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const toggleRow = (idKey: string) => setExpandedRows(prev => ({ ...prev, [idKey]: !prev[idKey] }));


  const getDates = () => {
    if (filterDate) {
      return { fromDate: filterDate, toDate: filterDate };
    }
    if (filterMonth) {
      const [year, month] = filterMonth.split('-');
      const start = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-CA');
      const end = new Date(Number(year), Number(month), 0).toLocaleDateString('en-CA');
      return { fromDate: start, toDate: end };
    }
    return { fromDate: undefined, toDate: undefined };
  };

  const { fromDate, toDate } = getDates();

  const { data: salesData, isLoading: salesLoading } = useSales({ fromDate, toDate });
  const { data: purchasesData, isLoading: purchasesLoading } = usePurchases({ fromDate, toDate });

  const sales: Sale[] = Array.isArray(salesData) ? salesData : (salesData?.data || []);
  const purchases: Purchase[] = Array.isArray(purchasesData) ? purchasesData : (purchasesData?.data || []);

  const orders: OrderEntry[] = [];

  sales.forEach(s => {
    orders.push({
      id: `S_${s.id}`,
      type: 'SALE' as const,
      date: s.saleDate,
      referenceNo: s.id.toString(),
      partyName: s.customer?.name || 'Walk-in',
      totalAmount: Number(s.grandTotal || 0),
      status: s.status,
      paymentMode: s.paymentMode,
      original: s,
      isGroup: false,
      items: s.saleItems || []
    });
  });

  purchases.forEach(p => {
    if (!p.purchaseItems || p.purchaseItems.length === 0) {
      orders.push({
        id: `P_${p.id}`,
        type: 'PURCHASE' as const,
        date: p.purchaseDate,
        referenceNo: p.invoiceNo || p.id.toString(),
        partyName: p.vendor?.name || '—',
        totalAmount: Number(p.totalAmount || 0),
        status: p.status,
        paymentMode: p.paymentMode,
        original: p,
        isGroup: false,
        items: []
      });
      return;
    }
    
    const groups = new Map();
    p.purchaseItems.forEach(pi => {
      const vId = pi.item?.vendor?.id || p.vendor?.id || 0;
      const vName = pi.item?.vendor?.name || p.vendor?.name || 'Unknown Company';
      if (!groups.has(vId)) groups.set(vId, { vendorId: vId, vendorName: vName, items: [], total: 0 });
      groups.get(vId).items.push(pi);
      groups.get(vId).total += Number(pi.purchasePrice || 0) * (pi.quantity || 1);
    });
    
    if (groups.size === 1) {
      const g = Array.from(groups.values())[0];
      orders.push({
        id: `P_${p.id}`,
        type: 'PURCHASE' as const,
        date: p.purchaseDate,
        referenceNo: p.invoiceNo || p.id.toString(),
        partyName: g.vendorName,
        totalAmount: Number(p.totalAmount || 0), // Use total from purchase instead of group total since there's only 1 group
        status: p.status,
        paymentMode: p.paymentMode,
        original: p,
        isGroup: false,
        items: g.items
      });
    } else {
      groups.forEach((g, vId) => {
        orders.push({
          id: `P_${p.id}_v_${vId}`,
          type: 'PURCHASE' as const,
          date: p.purchaseDate,
          referenceNo: p.invoiceNo || p.id.toString(),
          partyName: g.vendorName,
          totalAmount: g.total, // Use specific group total
          status: p.status,
          paymentMode: p.paymentMode,
          original: p,
          isGroup: true,
          items: g.items
        });
      });
    }
  });

  orders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredOrders = orders.filter(o => filterType === 'ALL' || o.type === filterType);

  const isLoading = salesLoading || purchasesLoading;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Order Book</h1>
          <p className="admin-page-subtitle">Unified view of all sales and purchases</p>
        </div>
        
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
             <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-subtle)', fontWeight: 600 }}>Type</label>
             <select
               className="admin-form-input"
               value={filterType}
               onChange={e => setFilterType(e.target.value as 'ALL' | 'SALE' | 'PURCHASE')}
             >
               <option value="ALL">All</option>
               <option value="SALE">Sale</option>
               <option value="PURCHASE">Purchase</option>
             </select>
          </div>
          <div style={{ width: 1, height: 32, background: 'var(--color-border)', margin: '0 4px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
             <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-subtle)', fontWeight: 600 }}>Filter by Month</label>
             <input
               type="month"
               className="admin-form-input"
               value={filterMonth}
               onChange={e => { setFilterMonth(e.target.value); setFilterDate(''); }}
             />
          </div>
          <span style={{ color: 'var(--color-text-subtle)', alignSelf: 'flex-end', paddingBottom: '8px' }}>or</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
             <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-subtle)', fontWeight: 600 }}>Specific Date</label>
             <input
               type="date"
               className="admin-form-input"
               value={filterDate}
               onChange={e => { setFilterDate(e.target.value); setFilterMonth(''); }}
             />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="admin-loading-wrap"><div className="admin-spinner" /></div>
      ) : (
        <div className="admin-table-card">
          <div className="table-wrap">
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
              <thead>
                <tr>
                  <th className="admin-th">Date</th>
                  <th className="admin-th">Type</th>
                  <th className="admin-th">Ref No</th>
                  <th className="admin-th">Party Name</th>
                  <th className="admin-th">Amount</th>
                  <th className="admin-th">Mode</th>
                  <th className="admin-th">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="admin-empty-cell">
                      <div className="admin-empty-icon">📅</div>
                      <div className="admin-empty-text">No orders found for the selected criteria.</div>
                    </td>
                  </tr>
                ) : filteredOrders.map((order, i) => {
                  const isExpanded = !!expandedRows[order.id];
                  const hasItems = order.items && order.items.length > 0;

                  // Group items by variant to condense duplicate rows for quantity
                  const itemGroups = new Map();
                  if (hasItems) {
                    order.items.forEach((pi: any) => {
                      const v = pi.item?.variant;
                      const vId = v?.id || Math.random(); // fallback
                      const price = Number(order.type === 'SALE' ? pi.salePrice : pi.purchasePrice) || 0;
                      const key = `${vId}-${price}`;
                      
                      if (!itemGroups.has(key)) {
                        itemGroups.set(key, { v, price, qty: 0 });
                      }
                      itemGroups.get(key).qty += (pi.quantity || 1);
                    });
                  }
                  const groupedItems = Array.from(itemGroups.values());

                  return (
                    <React.Fragment key={order.id}>
                      <tr className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`} style={{ cursor: hasItems ? 'pointer' : 'default' }} onClick={() => hasItems && toggleRow(order.id)}>
                        <td className="admin-td" style={{ whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {hasItems && (
                              <ChevronDown size={14} style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s', color: 'var(--color-text-subtle)' }} />
                            )}
                            {order.date.split('T')[0]}
                          </div>
                        </td>
                        <td className="admin-td">
                          <span style={{
                            fontWeight: 700,
                            fontSize: 'var(--text-xs)',
                            color: order.type === 'SALE' ? 'var(--color-primary)' : 'var(--color-warning-text)',
                            background: order.type === 'SALE' ? 'var(--color-primary-bg-soft)' : 'var(--color-warning-bg)',
                            padding: '2px 8px',
                            borderRadius: 4
                          }}>
                            {order.type}
                          </span>
                        </td>
                        <td className="admin-td" style={{ fontWeight: 500 }}>
                          {order.type === 'SALE' ? `#${order.referenceNo}` : order.referenceNo}
                        </td>
                        <td className="admin-td">
                          <span style={{ fontWeight: 600 }}>{order.partyName}</span>
                          {order.isGroup && <span style={{ fontSize: 10, color: 'var(--color-text-muted)', marginLeft: 6 }}>(Split)</span>}
                        </td>
                        <td className="admin-td" style={{ fontWeight: 600 }}>£{order.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className="admin-td">
                          <span style={{ fontSize: 'var(--chip-font-size)', background: 'var(--color-bg-muted)', padding: '2px 8px', borderRadius: 'var(--radius-pill)' }}>
                            {order.paymentMode}
                          </span>
                        </td>
                        <td className="admin-td">
                          <span style={{
                            ...statusStyle(order.status, order.type),
                            fontSize: 'var(--chip-font-size)',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-pill)',
                            display: 'inline-block'
                          }}>
                            {order.status}
                          </span>
                        </td>
                      </tr>

                      {/* Expanded Items Row */}
                      {isExpanded && hasItems && (
                        <tr style={{ background: '#fafafa', borderBottom: '1px solid var(--color-border)' }}>
                          <td colSpan={7} style={{ padding: '16px 24px', position: 'relative' }}>
                            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: order.type === 'SALE' ? 'var(--color-primary)' : 'var(--color-warning-text)' }} />
                            <div style={{ background: '#fff', borderRadius: 8, border: '1px solid var(--color-border)', overflow: 'hidden' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                                <thead style={{ background: 'var(--color-bg-muted)' }}>
                                  <tr>
                                    <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>Product</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>Variant / Code</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>Qty</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>Price</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>Subtotal</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {groupedItems.map((gi: any, pIdx: number) => {
                                    return (
                                      <tr key={pIdx} style={{ borderBottom: pIdx !== groupedItems.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                                        <td style={{ padding: '8px 12px', fontWeight: 500 }}>{gi.v?.product?.name || '—'}</td>
                                        <td style={{ padding: '8px 12px' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{gi.v?.name || '—'}</span>
                                            {gi.v?.sku && (
                                              <span style={{ background: 'var(--color-bg-muted)', padding: '2px 6px', borderRadius: 4, fontSize: '11px', fontWeight: 600 }}>
                                                {gi.v.sku}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>{gi.qty}</td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>£{gi.price.toLocaleString()}</td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>£{(gi.price * gi.qty).toLocaleString()}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
