import React, { useState } from 'react';
import { Package, RefreshCw } from 'lucide-react';
import { useStockSummary, useRecalculateStock, useRecalculateAllStock } from './stockSummary.hooks';
import { StockSummary, RecalculateDto } from './stockSummary.api';
import { useActiveVariants } from '../variants/variant.hooks';
import { useItems } from '../items/item.hooks';
import { useSales } from '../sales/sale.hooks';
import { usePurchases } from '../purchases/purchase.hooks';
import { useVendors } from '../vendors/vendor.hooks';

export const StockSummaryPage: React.FC = () => {
  const [filterVariantId,  setFilterVariantId]  = useState<number | ''>('');
  const [filterVendorId,   setFilterVendorId]   = useState<number | ''>('');
  const [searchQuery,      setSearchQuery]      = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK'>('ALL');

  const [isRecalcOpen, setIsRecalcOpen]         = useState(false);
  const [recalcForm, setRecalcForm]             = useState<RecalculateDto>({ variantId: 0 });
  const [viewingSalesVariantId, setViewingSalesVariantId] = useState<number | null>(null);
  const [txFilter, setTxFilter] = useState<'ALL' | 'SALE' | 'PURCHASE'>('ALL');

  // ── Remote data ─────────────────────────────────────────────────────────────
  const { data, isLoading, refetch } = useStockSummary(
    filterVariantId  !== '' ? filterVariantId  : undefined,
  );
  const { data: variantsData }  = useActiveVariants();
  const { data: vendorsData }   = useVendors();
  // Live item counts — used to derive real-time quantity per variant
  const { data: itemsData } = useItems({ status: 'IN_STOCK' });
  const { data: recentSalesData, isLoading: isLoadingRecentSales } = useSales(
    viewingSalesVariantId ? { variantId: viewingSalesVariantId, limit: 10 } : undefined
  );
  const { data: recentPurchasesData, isLoading: isLoadingRecentPurchases } = usePurchases(
    viewingSalesVariantId ? { variantId: viewingSalesVariantId, limit: 10 } : undefined
  );

  const recalcMut    = useRecalculateStock();
  const recalcAllMut = useRecalculateAllStock();
  // ────────────────────────────────────────────────────────────────────────────

  const recentSales = Array.isArray(recentSalesData) ? recentSalesData : (recentSalesData as any)?.data || [];
  const recentPurchases = Array.isArray(recentPurchasesData) ? recentPurchasesData : (recentPurchasesData as any)?.data || [];

  const combinedHistory = React.useMemo(() => {
    if (!viewingSalesVariantId) return [];
    const h: any[] = [];
    
    recentSales.forEach((sale: any) => {
      const variantItems = sale.saleItems?.filter((si: any) => si.item?.variant?.id === viewingSalesVariantId || si.variantId === viewingSalesVariantId) || [];
      const qty = variantItems.length;
      if (qty > 0) {
        const vendorNames = new Set<string>();
        variantItems.forEach((si: any) => {
          const vName = si.item?.vendor?.name || si.item?.purchaseItem?.purchase?.vendor?.name || si.item?.variant?.product?.brand?.name;
          if (vName) vendorNames.add(vName);
        });
        const companyStr = Array.from(vendorNames).join(', ') || '—';
        const unitPrice = Number(variantItems[0]?.unitPrice || variantItems[0]?.salePrice || 0);
        const subtotal = Number(sale.subtotal || 0);
        const vatAmount = Number(sale.taxAmount || 0);
        const grandTotal = Number(sale.grandTotal || 0);
        const vatRate = Number(variantItems[0]?.vatRate || variantItems[0]?.variant?.product?.vatRate || 20);

        h.push({
          type: 'SALE',
          id: sale.id,
          date: sale.saleDate,
          partyName: sale.customer?.name || 'Walk-in',
          partyPhone: sale.customer?.phone || '',
          companyName: companyStr,
          qty: qty,
          unitPrice: unitPrice,
          subtotal: subtotal,
          vatAmount: vatAmount,
          vatRate: vatRate,
          total: grandTotal,
          status: sale.status
        });
      }
    });

    recentPurchases.forEach((purchase: any) => {
      const variantItems = purchase.purchaseItems?.filter((pi: any) => 
        pi.variantId === viewingSalesVariantId || pi.item?.variant?.id === viewingSalesVariantId
      ) || [];
      const qty = variantItems.reduce((acc: number, cur: any) => acc + (cur.quantity || 1), 0);
      if (qty > 0) {
        const compName = purchase.vendor?.name || variantItems[0]?.item?.vendor?.name || variantItems[0]?.vendor?.name || '—';
        const unitPrice = Number(variantItems[0]?.unitPrice || variantItems[0]?.purchasePrice || 0);
        const subtotal = Number(purchase.subtotal || 0);
        const vatAmount = Number(purchase.vatAmount || 0);
        const totalAmount = Number(purchase.totalAmount || 0);
        const vatRate = Number(variantItems[0]?.vatRate || 20);

        h.push({
          type: 'PURCHASE',
          id: purchase.id,
          date: purchase.purchaseDate,
          partyName: purchase.vendor?.name || 'Unknown Vendor',
          partyPhone: purchase.vendor?.phone || '',
          companyName: compName,
          forCustomer: purchase.customer?.name || purchase.customerOrder?.customer?.name,
          customerOrderNo: purchase.customerOrder?.orderNo,
          qty: qty,
          unitPrice: unitPrice,
          subtotal: subtotal,
          vatAmount: vatAmount,
          vatRate: vatRate,
          total: totalAmount,
          status: purchase.status
        });
      }
    });

    h.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return h.slice(0, 10);
  }, [recentSales, recentPurchases, viewingSalesVariantId]);

  const summaryItems: StockSummary[] = Array.isArray(data) ? data : (data?.data || []);
  const variants   = Array.isArray(variantsData)  ? variantsData  : (variantsData?.data  ?? []);
  const liveItems  = Array.isArray(itemsData)     ? itemsData     : (itemsData?.data     ?? []);
  const vendorList: any[] = Array.isArray(vendorsData) ? vendorsData : Array.isArray((vendorsData as any)?.data) ? (vendorsData as any).data : [];

  // ── Build a live quantity map: "variantId" → count ───────────────
  const liveQtyMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    liveItems.forEach((item: any) => {
      const key = `${item.variantId}`;
      map[key] = (map[key] ?? 0) + 1;
    });
    return map;
  }, [liveItems]);

  // Merge live qty into summary rows and filter by user search / criteria
  const items = React.useMemo(() => {
    let list = summaryItems.map(s => {
      const key     = `${s.variantId}`;
      const liveQty = liveQtyMap[key];
      return liveQty !== undefined ? { ...s, quantity: liveQty } : s;
    });

    if (stockStatusFilter === 'IN_STOCK') {
      list = list.filter(i => (i.quantity ?? 0) > 0);
    } else if (stockStatusFilter === 'OUT_OF_STOCK') {
      list = list.filter(i => (i.quantity ?? 0) === 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(i => {
        const vName = (i.variant as any)?.name?.toLowerCase() || '';
        const sku = i.variant?.sku?.toLowerCase() || '';
        const pName = i.variant?.product?.name?.toLowerCase() || '';
        const bName = i.variant?.product?.brand?.name?.toLowerCase() || '';
        return vName.includes(q) || sku.includes(q) || pName.includes(q) || bName.includes(q);
      });
    }

    if (filterVendorId !== '') {
      list = list.filter(i => {
        const variantInStockItems = liveItems.filter(
          (li: any) => li.variantId === i.variantId
        );
        return variantInStockItems.some((li: any) => {
          const vId = li.vendorId || li.purchaseItem?.purchase?.vendorId;
          return vId === Number(filterVendorId);
        });
      });
    }

    return list;
  }, [summaryItems, liveQtyMap, stockStatusFilter, searchQuery, filterVendorId, liveItems]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const inStockQty = items.filter(i => (i.quantity ?? 0) > 0).reduce((a, i) => a + i.quantity, 0);
  const outOfStock = items.filter(i => (i.quantity ?? 0) === 0).length;
  // ────────────────────────────────────────────────────────────────────────────

  const quantityBadge = (qty: number): React.CSSProperties => ({
    background: qty > 0 ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
    color:      qty > 0 ? 'var(--color-success-text)' : 'var(--color-danger-text)',
    display: 'inline-block',
    borderRadius: 'var(--radius-pill)',
    padding: '0.22rem 0.7rem',
    fontSize: 'var(--chip-font-size)',
    fontWeight: 700,
  });

  const handleRecalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    await recalcMut.mutateAsync(recalcForm);
    setIsRecalcOpen(false);
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Variant', 'SKU', 'Product Line', 'Quantity', 'UK VAT Rate', 'Last Updated'];
    const rows = items.map((item, i) => [
      i + 1,
      (item.variant as any)?.name || '',
      item.variant?.sku || `Variant #${item.variantId}`,
      item.variant?.product?.name || '',
      item.quantity,
      `${(item.variant?.product as any)?.vatRate || 20}%`,
      new Date(item.updatedAt).toLocaleString('en-GB').replace(',', '')
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.map(cell => `"${cell}"`).join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "stock_summary_vat.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Stock Summary</h1>
          <p className="admin-page-subtitle">{items.length} variant{items.length !== 1 ? 's' : ''} tracked (UK Standard 20% VAT)</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => setIsRecalcOpen(true)}
            className="admin-btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> Recalculate
          </button>
          <button
            onClick={() => {
              if (window.confirm('Recalculate ALL stock? This may take a moment.')) {
                recalcAllMut.mutate(undefined, { onSuccess: () => refetch() });
              }
            }}
            className="admin-btn-primary"
            disabled={recalcAllMut.isPending}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> {recalcAllMut.isPending ? 'Processing...' : 'Recalculate All'}
          </button>
          <button
            onClick={handleExportCsv}
            className="admin-btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#10b981', color: '#fff', borderColor: '#10b981' }}
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--color-border)', marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <input
            type="text"
            placeholder="🔍 Search color, sheet code/SKU, product line, brand..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="admin-form-input"
            style={{ width: '100%', padding: '8px 12px', fontSize: 'var(--text-sm)' }}
          />
        </div>
        <select value={filterVendorId} onChange={e => setFilterVendorId(e.target.value ? Number(e.target.value) : '')} className="admin-form-input" style={{ width: 'auto', minWidth: 170 }}>
          <option value="">All Companies / Vendors</option>
          {vendorList.map((v: any) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <select value={stockStatusFilter} onChange={e => setStockStatusFilter(e.target.value as any)} className="admin-form-input" style={{ width: 'auto', minWidth: 140 }}>
          <option value="ALL">All Stock Levels</option>
          <option value="IN_STOCK">In Stock (&gt; 0)</option>
          <option value="OUT_OF_STOCK">Out of Stock (= 0)</option>
        </select>
        {(searchQuery || filterVendorId !== '' || filterVariantId !== '' || stockStatusFilter !== 'ALL') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterVendorId('');
              setFilterVariantId('');
              setStockStatusFilter('ALL');
            }}
            className="admin-btn-secondary"
            style={{ fontSize: 'var(--text-xs)', padding: '6px 12px', background: 'var(--color-bg-muted)' }}
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Stats — 3 cards only */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Total Variants', value: items.length, color: 'var(--color-primary-text)', bg: 'var(--color-primary-bg)' },
          { label: 'In Stock (Qty)', value: inStockQty,   color: 'var(--color-success-text)', bg: 'var(--color-success-bg)' },
          { label: 'Out of Stock',   value: outOfStock,   color: 'var(--color-danger-text)',  bg: 'var(--color-danger-bg)'  },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 'var(--radius-md)', padding: '1rem 1.25rem', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: 'var(--stat-value-size)', fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 'var(--stat-label-size)', color: 'var(--color-text-muted)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 650 }}>
            <thead>
              <tr>
                {['ID', 'Color / Finish', 'Sheet Code', 'Product Line', 'Total Qty', 'Company Breakdown', 'Last Updated', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="admin-empty-cell">
                    <div className="admin-empty-icon"><Package size={36} /></div>
                    <div className="admin-empty-text">No stock data available. Use Recalculate All to populate.</div>
                  </td>
                </tr>
              ) : items.map((item, i) => {
                const variantInStockItems = liveItems.filter(
                  (li: any) => li.variantId === item.variantId
                );
                const companyCounts: Record<string, number> = {};
                const customerCounts: Record<string, number> = {};
                let reservedQty = 0;
                variantInStockItems.forEach((li: any) => {
                  const cName = li.vendor?.name || li.purchaseItem?.purchase?.vendor?.name || li.variant?.product?.brand?.name || 'Unknown Company';
                  companyCounts[cName] = (companyCounts[cName] || 0) + 1;
                  const cCust = li.customer?.name || li.purchaseItem?.purchase?.customer?.name;
                  if (cCust) {
                    customerCounts[cCust] = (customerCounts[cCust] || 0) + 1;
                    reservedQty++;
                  }
                });
                const companyBadges = Object.entries(companyCounts);
                const customerBadges = Object.entries(customerCounts);

                return (
                  <tr key={item.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td" style={{ fontWeight: 600 }}>
                      <span 
                        style={{ cursor: 'pointer', color: 'var(--color-primary-text)', textDecoration: 'underline' }} 
                        onClick={() => setViewingSalesVariantId(item.variantId)}
                      >
                        {(item.variant as any)?.name || '—'}
                      </span>
                    </td>
                    <td className="admin-td" style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: 'var(--text-xs)' }}>
                      <span style={{ background: 'var(--color-bg-muted)', padding: '2px 6px', borderRadius: 4, fontSize: '12px' }}>
                        {item.variant?.sku || `Variant #${item.variantId}`}
                      </span>
                    </td>
                    <td className="admin-td">
                      <span 
                        style={{ background: 'var(--color-primary-bg)', color: 'var(--color-primary-text)', padding: '2px 8px', borderRadius: 12, fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() => setViewingSalesVariantId(item.variantId)}
                      >
                        {item.variant?.product?.name || '—'}
                        <span style={{ fontSize: '10px', background: 'rgba(79, 70, 229, 0.12)', color: 'var(--color-primary-text)', padding: '1px 5px', borderRadius: 6, fontWeight: 700 }}>
                          20% VAT
                        </span>
                      </span>
                    </td>
                    <td className="admin-td">
                      <span style={quantityBadge(item.quantity)}>{item.quantity}</span>
                      {reservedQty > 0 && (
                        <div style={{ marginTop: 4 }}>
                          <span style={{ fontSize: '10px', background: 'rgba(59, 130, 246, 0.12)', color: '#1d4ed8', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '1px 6px', borderRadius: 10, fontWeight: 600, display: 'inline-block' }}>
                            {reservedQty} reserved
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="admin-td">
                      {companyBadges.length === 0 ? (
                        <span style={{ color: 'var(--color-text-subtle)', fontSize: 'var(--text-xs)' }}>—</span>
                      ) : (
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {companyBadges.map(([compName, count]) => (
                            <span key={compName} style={{ fontSize: '11px', background: 'var(--color-bg-muted)', padding: '2px 8px', borderRadius: 12, fontWeight: 600 }}>
                              {compName}: <strong>{count} pc{count > 1 ? 's' : ''}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                      {customerBadges.length > 0 && (
                        <div style={{ marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {customerBadges.map(([custName, count]) => (
                            <span key={custName} style={{ fontSize: '10px', background: 'rgba(59, 130, 246, 0.08)', color: '#1e40af', border: '1px solid rgba(59, 130, 246, 0.2)', padding: '1px 6px', borderRadius: 10, fontWeight: 600 }}>
                              👤 {custName}: {count} pc{count > 1 ? 's' : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="admin-td" style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>
                      {new Date(item.updatedAt).toLocaleString('en-GB')}
                    </td>
                    <td className="admin-td">
                      <button 
                        className="admin-btn-secondary" 
                        style={{ padding: '4px 8px', fontSize: 'var(--text-xs)' }}
                        onClick={() => setViewingSalesVariantId(item.variantId)}
                      >
                        Last 10 Transactions
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recalculate Modal */}
      {isRecalcOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 380 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">Recalculate Stock</h2>
                <p className="admin-modal-sub">Recount IN_STOCK items for a specific variant</p>
              </div>
              <button onClick={() => setIsRecalcOpen(false)} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleRecalculate}>
              <div className="admin-field">
                <label className="admin-label">Variant <span className="admin-required">*</span></label>
                <select
                  required
                  value={recalcForm.variantId || ''}
                  onChange={e => setRecalcForm({ ...recalcForm, variantId: Number(e.target.value) })}
                  className="admin-form-input"
                >
                  <option value="">Select variant</option>
                  {variants.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.sku ? `${v.sku}${v.product?.name ? ` — ${v.product.name}` : ''}` : `#${v.id}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={() => setIsRecalcOpen(false)} className="admin-btn-cancel">Cancel</button>
                <button type="submit" disabled={recalcMut.isPending} className="admin-btn-primary">
                  {recalcMut.isPending ? 'Recalculating...' : 'Recalculate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recent Transactions Modal with UK 20% VAT Breakdown */}
      {viewingSalesVariantId !== null && (
        <div className="admin-overlay" style={{ zIndex: 9999 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 780, width: '92%' }}>
            <div className="admin-modal-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: 16 }}>
              <div>
                <h2 className="admin-modal-title">Recent Transactions</h2>
                <p className="admin-modal-sub">Showing up to the last 10 sales or purchases containing this variant (with UK 20% VAT)</p>
              </div>
              <button onClick={() => setViewingSalesVariantId(null)} className="admin-close-btn">✕</button>
            </div>
            <div style={{ padding: '16px 0' }}>
              {(isLoadingRecentSales || isLoadingRecentPurchases) ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--color-text-subtle)' }}>Loading transactions...</div>
              ) : combinedHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--color-text-subtle)' }}>No recent transactions found for this variant.</div>
              ) : (
                <div className="table-wrap">
                  <div style={{ marginBottom: 12, display: 'flex', gap: 8, padding: '0 4px' }}>
                    <button className={txFilter === 'ALL' ? 'admin-btn-primary' : 'admin-btn-secondary'} onClick={() => setTxFilter('ALL')} style={{ padding: '4px 12px', fontSize: '12px' }}>All</button>
                    <button className={txFilter === 'PURCHASE' ? 'admin-btn-primary' : 'admin-btn-secondary'} onClick={() => setTxFilter('PURCHASE')} style={{ padding: '4px 12px', fontSize: '12px', background: txFilter === 'PURCHASE' ? 'var(--color-success-bg)' : undefined, color: txFilter === 'PURCHASE' ? 'var(--color-success-text)' : undefined, borderColor: txFilter === 'PURCHASE' ? 'var(--color-success-text)' : undefined }}>Purchases</button>
                    <button className={txFilter === 'SALE' ? 'admin-btn-primary' : 'admin-btn-secondary'} onClick={() => setTxFilter('SALE')} style={{ padding: '4px 12px', fontSize: '12px', background: txFilter === 'SALE' ? 'var(--color-warning-bg)' : undefined, color: txFilter === 'SALE' ? 'var(--color-warning-text)' : undefined, borderColor: txFilter === 'SALE' ? 'var(--color-warning-text)' : undefined }}>Sales</button>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
                    <thead>
                      <tr>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Type</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>ID</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Date</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Party</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Company</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Qty</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Unit Price</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Total (inc. 20% VAT)</th>
                        <th className="admin-th" style={{ padding: '8px 12px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {combinedHistory.filter(tx => txFilter === 'ALL' || tx.type === txFilter).map((tx: any, i: number) => (
                          <tr key={`${tx.type}-${tx.id}`} className={`table-row`} style={{ backgroundColor: tx.type === 'SALE' ? 'rgba(245, 158, 11, 0.08)' : 'rgba(16, 185, 129, 0.08)' }}>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <span style={{
                                fontSize: '10px', fontWeight: 700, padding: '3px 6px', borderRadius: 4,
                                background: tx.type === 'SALE' ? 'var(--color-warning-bg)' : 'var(--color-success-bg)',
                                color: tx.type === 'SALE' ? 'var(--color-warning-text)' : 'var(--color-success-text)'
                              }}>
                                {tx.type}
                              </span>
                            </td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}><span className="admin-id-badge">#{i + 1}</span></td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>{tx.date?.split('T')[0]}</td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <div style={{ fontWeight: 600 }}>{tx.partyName}</div>
                              {tx.partyPhone && <div style={{ fontSize: '10px', color: 'var(--color-text-subtle)' }}>{tx.partyPhone}</div>}
                              {tx.forCustomer && (
                                <div style={{ marginTop: 3 }}>
                                  <span style={{ fontSize: '10px', color: '#1d4ed8', background: 'rgba(59, 130, 246, 0.12)', padding: '2px 6px', borderRadius: 4, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    👤 For: {tx.forCustomer} {tx.customerOrderNo ? `(#${tx.customerOrderNo})` : ''}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '3px 8px', borderRadius: 12, fontSize: '11px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                🏢 {tx.companyName || '—'}
                              </span>
                            </td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <span style={{ fontWeight: 700, color: tx.type === 'SALE' ? 'var(--color-warning-text)' : 'var(--color-success-text)' }}>
                                {tx.qty}
                              </span>
                            </td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <div style={{ fontWeight: 600 }}>£{Number(tx.unitPrice).toFixed(2)}</div>
                              <div style={{ fontSize: '10px', color: 'var(--color-text-subtle)' }}>Net unit</div>
                            </td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <div style={{ fontWeight: 700, color: 'var(--color-text-main)' }}>£{Number(tx.total).toFixed(2)}</div>
                              {(tx.vatAmount > 0 || tx.subtotal > 0) && (
                                <div style={{ fontSize: '10px', color: tx.type === 'SALE' ? 'var(--color-warning-text)' : 'var(--color-success-text)', marginTop: 2, fontWeight: 500 }}>
                                  Net: £{Number(tx.subtotal).toFixed(2)} | VAT: £{Number(tx.vatAmount).toFixed(2)}
                                </div>
                              )}
                            </td>
                            <td className="admin-td" style={{ padding: '8px 12px' }}>
                              <span style={{ fontSize: '10px', fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: (tx.status === 'completed' || tx.status === 'received') ? 'var(--color-success-bg)' : 'var(--color-warning-bg)', color: (tx.status === 'completed' || tx.status === 'received') ? 'var(--color-success-text)' : 'var(--color-warning-text)' }}>
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="admin-modal-footer">
              <button type="button" onClick={() => setViewingSalesVariantId(null)} className="admin-btn-secondary" style={{ width: '100%' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockSummaryPage;
