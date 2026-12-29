import React, { useState, useMemo } from 'react';
import { useSales, useCreateSale, useUpdateSale, useDeleteSale } from './sale.hooks';
import { usePurchases } from '../purchases/purchase.hooks';
import { useCustomers } from '../customers/customer.hooks';
import { useStockSummary } from '../stock-summary/stockSummary.hooks';
import { useItems } from '../items/item.hooks';
import { useVendors } from '../vendors/vendor.hooks';
import { Sale, CreateSaleDto, SalePaymentMode, SaleStatus, InvoiceStatus } from './sale.api';
import { calculateVat, DEFAULT_VAT_RATE, round2 } from '../../lib/vat.util';

const PAYMENT_MODES: SalePaymentMode[] = ['cash', 'upi', 'bank', 'credit'];
const STATUSES: SaleStatus[] = ['pending', 'completed', 'cancelled', 'returned'];

const EMPTY: CreateSaleDto = {
  saleDate:         new Date().toISOString().split('T')[0],
  subtotal:         0,
  taxAmount:        0, // VAT 20%
  discountAmount:   0,
  grandTotal:       0,
  paidAmount:       0,
  pricesIncludeVat: false, // Default: prices are VAT-exclusive (net), + 20% VAT added
  paymentMode:      'cash',
  status:           'completed',
  invoiceStatus:    'pending',
  items:            [],
};

const statusStyle = (s: SaleStatus): React.CSSProperties => {
  const map: Record<SaleStatus, React.CSSProperties> = {
    completed: { background: 'var(--color-success-bg, #DCFCE7)', color: 'var(--color-success-text, #15803D)' },
    pending:   { background: 'var(--color-warning-bg, #FEF3C7)', color: 'var(--color-warning-text, #B45309)' },
    cancelled: { background: 'var(--color-danger-bg, #FEE2E2)',  color: 'var(--color-danger-text, #B91C1C)'  },
    returned:  { background: 'var(--color-slate-bg, #F1F5F9)',   color: 'var(--color-slate, #475569)'        },
  };
  return {
    ...map[s],
    fontSize: 'var(--chip-font-size, 11px)',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: 'var(--radius-pill, 9999px)',
    display: 'inline-block',
  };
};

const invStyle = (s: InvoiceStatus): React.CSSProperties => ({
  background: s === 'generated' ? 'var(--color-primary-bg, #EEF2FF)' : 'var(--color-bg-muted, #F8FAFC)',
  color:      s === 'generated' ? 'var(--color-primary-text, #4F46E5)' : 'var(--color-text-subtle, #94A3B8)',
  fontSize:   'var(--chip-font-size, 11px)',
  fontWeight: 700,
  padding:    '2px 8px',
  borderRadius: 'var(--radius-pill, 9999px)',
  display:    'inline-block',
});

type DateFilterType = 'this_month' | 'this_week' | 'this_year' | 'custom' | 'all';

export default function SalePage() {
  const [filterStatus, setFilterStatus] = useState<SaleStatus | undefined>();
  const [filterCustomerId, setFilterCustomerId] = useState<number | undefined>();
  const [dateFilter, setDateFilter] = useState<DateFilterType>('this_month');
  const [customType, setCustomType] = useState<'month' | 'date'>('month');
  const [customMonth, setCustomMonth] = useState('');
  const [customDate, setCustomDate] = useState('');

  const [isOpen, setIsOpen] = useState(false);
  const [isItemSheetOpen, setIsItemSheetOpen] = useState(false);
  const [sheetSearch, setSheetSearch] = useState('');
  const [sheetCompanyFilter, setSheetCompanyFilter] = useState('');
  const [sheetColorFilter, setSheetColorFilter] = useState('');
  const [sheetProductLineFilter, setSheetProductLineFilter] = useState('');
  const [editing, setEditing] = useState<Sale | null>(null);
  const [form, setForm] = useState<CreateSaleDto>(EMPTY);

  const { fromDate, toDate } = useMemo(() => {
    const now = new Date();
    const formatStr = (d: Date) => d.toISOString().split('T')[0];

    if (dateFilter === 'this_month') {
      return {
        fromDate: formatStr(new Date(now.getFullYear(), now.getMonth(), 1)),
        toDate: formatStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      };
    }
    if (dateFilter === 'this_week') {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      const start = new Date(new Date().setDate(diff));
      const end = new Date(new Date().setDate(diff + 6));
      return { fromDate: formatStr(start), toDate: formatStr(end) };
    }
    if (dateFilter === 'this_year') {
      return {
        fromDate: formatStr(new Date(now.getFullYear(), 0, 1)),
        toDate: formatStr(new Date(now.getFullYear(), 11, 31)),
      };
    }
    if (dateFilter === 'custom') {
      if (customType === 'month' && customMonth) {
        const [y, m] = customMonth.split('-');
        const start = new Date(Number(y), Number(m) - 1, 1);
        const end = new Date(Number(y), Number(m), 0);
        return { fromDate: formatStr(start), toDate: formatStr(end) };
      }
      if (customType === 'date' && customDate) {
        return { fromDate: customDate, toDate: customDate };
      }
    }
    return { fromDate: undefined, toDate: undefined };
  }, [dateFilter, customType, customMonth, customDate]);

  const { data, isLoading } = useSales({ status: filterStatus, fromDate, toDate, customerId: filterCustomerId });
  const { data: customersData } = useCustomers();
  const { data: stockData } = useStockSummary();
  const { data: purchasesData } = usePurchases();
  const { data: itemsData } = useItems({ status: 'IN_STOCK' });
  const { data: vendorsData } = useVendors();

  const createMut = useCreateSale();
  const updateMut = useUpdateSale();
  const deleteMut = useDeleteSale();

  const sales: Sale[] = Array.isArray(data) ? data : ((data as any)?.data ?? []);
  const customers: any[] = Array.isArray(customersData) ? customersData : ((customersData as any)?.data ?? []);
  const stocks: any[] = Array.isArray(stockData) ? stockData : ((stockData as any)?.data ?? []);
  const allPurchases: any[] = Array.isArray(purchasesData) ? purchasesData : ((purchasesData as any)?.data ?? []);
  const items: any[] = Array.isArray(itemsData) ? itemsData : ((itemsData as any)?.data ?? []);
  const vendors: any[] = Array.isArray(vendorsData) ? vendorsData : ((vendorsData as any)?.data ?? []);

  const getInStockCompaniesForVariant = (variantId: number) => {
    const vendorsSet = new Set<string>();
    items.forEach((item: any) => {
      if (item.variantId === variantId || item.variant?.id === variantId) {
        const vName = item.vendor?.name || item.purchaseItem?.purchase?.vendor?.name;
        if (vName) vendorsSet.add(vName);
      }
    });
    if (vendorsSet.size > 0) return Array.from(vendorsSet).join(', ');
    const stockObj = stocks.find((s) => s.variantId === variantId);
    return stockObj?.variant?.product?.brand?.name || '—';
  };

  const companyStockList = useMemo(() => {
    const map = new Map<string, {
      key: string;
      variantId: number;
      vendorId?: number;
      companyName: string;
      variant: any;
      quantity: number;
    }>();

    items.forEach((item: any) => {
      const vId = item.variantId || item.variant?.id;
      if (!vId) return;

      const vendorId = item.vendorId || item.vendor?.id || item.purchaseItem?.purchase?.vendorId || item.purchaseItem?.purchase?.vendor?.id;
      const vendorName = item.vendor?.name || item.purchaseItem?.purchase?.vendor?.name || item.variant?.product?.brand?.name || 'General';

      const key = `${vId}_${vendorId || 0}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          variantId: vId,
          vendorId: vendorId ? Number(vendorId) : undefined,
          companyName: vendorName,
          variant: item.variant,
          quantity: 1,
        });
      } else {
        const existing = map.get(key)!;
        existing.quantity += 1;
      }
    });

    stocks.forEach((s: any) => {
      const hasEntry = Array.from(map.values()).some((m) => m.variantId === s.variantId);
      if (!hasEntry && s.quantity > 0) {
        const vId = s.variantId;
        const vendorName = s.variant?.product?.brand?.name || 'General';
        const key = `${vId}_0`;
        map.set(key, {
          key,
          variantId: vId,
          vendorId: undefined,
          companyName: vendorName,
          variant: s.variant,
          quantity: s.quantity,
        });
      }
    });

    return Array.from(map.values());
  }, [items, stocks]);

  const availableDrawerCompanies = useMemo(() => {
    const set = new Set<string>();
    companyStockList.forEach((item) => {
      if (item.companyName) set.add(item.companyName);
    });
    return Array.from(set).sort();
  }, [companyStockList]);

  const availableDrawerColors = useMemo(() => {
    const set = new Set<string>();
    companyStockList.forEach((item) => {
      if (item.variant?.name) set.add(item.variant.name);
    });
    return Array.from(set).sort();
  }, [companyStockList]);

  const availableDrawerProductLines = useMemo(() => {
    const set = new Set<string>();
    companyStockList.forEach((item) => {
      if (item.variant?.product?.name) set.add(item.variant.product.name);
    });
    return Array.from(set).sort();
  }, [companyStockList]);

  // Recalculate totals including VAT 20%
  const updateVatTotals = (
    currentItems: NonNullable<CreateSaleDto['items']>,
    discountInput: number,
    pricesIncludeVat: boolean,
    manualSubtotal?: number,
  ) => {
    if (currentItems && currentItems.length > 0) {
      // Expand items by quantity for exact line-level VAT math
      const unitInputs: { base: number; rate: number }[] = [];
      currentItems.forEach((it) => {
        const qty = it.quantity || 1;
        const v = stocks.find((s) => s.variantId === it.variantId)?.variant;
        const rate = Number(v?.product?.vatRate || DEFAULT_VAT_RATE);
        for (let q = 0; q < qty; q++) {
          unitInputs.push({ base: Number(it.salePrice || 0), rate });
        }
      });

      const calc = calculateVat(unitInputs, discountInput, pricesIncludeVat);
      setForm((prev) => ({
        ...prev,
        items: currentItems,
        subtotal: calc.subtotal,
        discountAmount: calc.discount,
        taxAmount: calc.vat,
        grandTotal: calc.grandTotal,
        pricesIncludeVat,
      }));
    } else {
      // Manual sale without items: apply standard 20% VAT
      const sub = manualSubtotal !== undefined ? manualSubtotal : (form.subtotal || 0);
      const taxable = Math.max(0, sub - (discountInput || 0));
      let vat: number, grand: number;

      if (pricesIncludeVat) {
        grand = taxable;
        const net = round2(grand / 1.2);
        vat = round2(grand - net);
      } else {
        vat = round2(taxable * 0.2);
        grand = round2(taxable + vat);
      }

      setForm((prev) => ({
        ...prev,
        subtotal: sub,
        discountAmount: discountInput,
        taxAmount: vat,
        grandTotal: grand,
        pricesIncludeVat,
      }));
    }
  };

  const handleTogglePricesIncludeVat = (val: boolean) => {
    updateVatTotals(form.items || [], form.discountAmount || 0, val, form.subtotal);
  };

  const handleManualSubtotalChange = (sub: number) => {
    updateVatTotals(form.items || [], form.discountAmount || 0, form.pricesIncludeVat || false, sub);
  };

  const handleDiscountChange = (discount: number) => {
    updateVatTotals(form.items || [], discount, form.pricesIncludeVat || false, form.subtotal);
  };

  const handleManualTaxChange = (tax: number) => {
    const sub = form.subtotal || 0;
    const disc = form.discountAmount || 0;
    const grand = Math.max(0, sub - disc + tax);
    setForm((prev) => ({ ...prev, taxAmount: tax, grandTotal: grand }));
  };

  const handleItemPriceChange = (variantId: number, vendorId: number | undefined, priceString: string) => {
    const parsed = parseFloat(priceString);
    const salePrice = isNaN(parsed) ? 0 : parsed;
    const updatedItems = (form.items || []).map((it) => {
      if (it.variantId === variantId && (vendorId !== undefined ? it.vendorId === vendorId : true)) {
        return { ...it, salePrice };
      }
      return it;
    });
    updateVatTotals(updatedItems, form.discountAmount || 0, form.pricesIncludeVat || false);
  };

  const handleSheetQuantityChange = (
    variantId: number,
    vendorId: number | undefined,
    qtyString: string,
    stockLimit: number,
    defaultPrice: number,
  ) => {
    let qty = parseInt(qtyString, 10) || 0;
    if (qty > stockLimit) {
      alert('Quantity is not available in stock');
      qty = 0;
    }

    let newItems = [...(form.items || [])];
    const existingIdx = newItems.findIndex((i) => i.variantId === variantId && i.vendorId === vendorId);

    if (qty === 0) {
      if (existingIdx >= 0) newItems.splice(existingIdx, 1);
    } else {
      if (existingIdx >= 0) {
        newItems[existingIdx] = { ...newItems[existingIdx], quantity: qty };
      } else {
        newItems.push({ variantId, vendorId, quantity: qty, salePrice: defaultPrice });
      }
    }

    updateVatTotals(newItems, form.discountAmount || 0, form.pricesIncludeVat || false);
  };

  const openEdit = (s: Sale) => {
    setEditing(s);
    setForm({
      customerId:       s.customerId ?? undefined,
      saleDate:         s.saleDate?.split('T')[0] || '',
      subtotal:         Number(s.subtotal || 0),
      taxAmount:        Number(s.taxAmount || 0),
      discountAmount:   Number(s.discountAmount || 0),
      grandTotal:       Number(s.grandTotal || 0),
      paidAmount:       Number(s.paidAmount || 0),
      pricesIncludeVat: s.pricesIncludeVat ?? false,
      paymentMode:      s.paymentMode,
      status:           s.status,
      invoiceStatus:    s.invoiceStatus,
      remarks:          s.remarks || '',
      items: (() => {
        if (!s.saleItems) return [];
        const variantMap = new Map<string, { variantId: number; vendorId?: number; quantity: number; salePrice: number }>();
        s.saleItems.forEach((si) => {
          const variantId = si.item?.variant?.id;
          if (!variantId) return;
          const vendorId = (si.item as any)?.vendorId || (si.item as any)?.vendor?.id;
          const key = `${variantId}_${vendorId || 0}`;
          if (!variantMap.has(key)) {
            variantMap.set(key, {
              variantId,
              vendorId: vendorId ? Number(vendorId) : undefined,
              quantity: 0,
              salePrice: Number(si.salePrice || 0),
            });
          }
          variantMap.get(key)!.quantity += 1;
        });
        return Array.from(variantMap.values());
      })(),
    });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: form });
    else await createMut.mutateAsync(form);
    closeModal();
  };

  const closeModal = () => {
    setIsOpen(false);
    setIsItemSheetOpen(false);
    setEditing(null);
    setForm(EMPTY);
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDueOnly, setFilterDueOnly] = useState<'ALL' | 'DUE' | 'PAID'>('ALL');

  const filteredSales = useMemo(() => {
    let list = sales;

    if (filterDueOnly === 'DUE') {
      list = list.filter((s) => Number(s.grandTotal) - Number(s.paidAmount) > 0);
    } else if (filterDueOnly === 'PAID') {
      list = list.filter((s) => Number(s.grandTotal) - Number(s.paidAmount) <= 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((s) => {
        const cName = s.customer?.name?.toLowerCase() || '';
        const cPhone = s.customer?.phone?.toLowerCase() || '';
        const notes = s.notes?.toLowerCase() || '';
        const remarks = s.remarks?.toLowerCase() || '';
        const invStatus = s.invoiceStatus?.toLowerCase() || '';
        const hasItemMatch = s.saleItems?.some((si: any) =>
          si.item?.variant?.name?.toLowerCase().includes(q) ||
          si.item?.variant?.sku?.toLowerCase().includes(q) ||
          si.item?.variant?.product?.name?.toLowerCase().includes(q)
        );
        return cName.includes(q) || cPhone.includes(q) || notes.includes(q) || remarks.includes(q) || invStatus.includes(q) || hasItemMatch;
      });
    }

    return list;
  }, [sales, filterDueOnly, searchQuery]);

  // Overall financial summary with VAT
  const totalsSummary = useMemo(() => {
    const totalRev = filteredSales.reduce((acc, s) => acc + Number(s.grandTotal || 0), 0);
    const totalVat = filteredSales.reduce((acc, s) => acc + Number(s.taxAmount || 0), 0);
    const totalNet = filteredSales.reduce((acc, s) => acc + (Number(s.subtotal || 0) - Number(s.discountAmount || 0)), 0);
    const totalPaid = filteredSales.reduce((acc, s) => acc + Number(s.paidAmount || 0), 0);
    const totalDue = totalRev - totalPaid;
    return { totalRev, totalVat, totalNet, totalPaid, totalDue };
  }, [filteredSales]);

  if (isLoading)
    return (
      <div className="admin-loading-wrap">
        <div className="admin-spinner" />
      </div>
    );

  return (
    <div className="admin-page">
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Sales (with UK VAT 20%)</h1>
          <p className="admin-page-subtitle">
            {filteredSales.length} sale{filteredSales.length !== 1 ? 's' : ''} recorded · Standard UK VAT rate: 20%
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => { setForm(EMPTY); setIsOpen(true); }} className="admin-btn-primary">
            + New Sale
          </button>
        </div>
      </div>

      {/* ── VAT & Financial Summary Cards ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #6366F1' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Net Sales (Excl. VAT)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)', marginTop: 4 }}>
            £{totalsSummary.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Output VAT (20%)</span>
            <span style={{ fontSize: 10, background: '#FEF3C7', color: '#B45309', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>20%</span>
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#D97706', marginTop: 4 }}>
            £{totalsSummary.totalVat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Total Revenue (Incl. VAT)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#10B981', marginTop: 4 }}>
            £{totalsSummary.totalRev.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #EF4444' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Total Outstanding Due</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: totalsSummary.totalDue > 0 ? '#EF4444' : '#10B981', marginTop: 4 }}>
            £{totalsSummary.totalDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* ── Filter Bar Card ── */}
      <div style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--color-border)', marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <input
            type="text"
            placeholder="🔍 Search customer, phone, invoice, notes, product finish..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="admin-form-input"
            style={{ width: '100%', padding: '8px 12px', fontSize: 'var(--text-sm)' }}
          />
        </div>

        {/* Date Filter */}
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as DateFilterType)}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 130 }}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="this_week">This Week</option>
          <option value="this_month">This Month</option>
          <option value="this_year">This Year</option>
          <option value="custom">Custom Range</option>
        </select>

        {dateFilter === 'custom' && (
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <select
              value={customType}
              onChange={(e) => setCustomType(e.target.value as 'month' | 'date')}
              className="admin-form-input"
              style={{ width: 'auto' }}
            >
              <option value="month">By Month</option>
              <option value="date">By Date</option>
            </select>
            {customType === 'month' ? (
              <input
                type="month"
                className="admin-form-input"
                value={customMonth}
                onChange={(e) => setCustomMonth(e.target.value)}
                style={{ width: 'auto', padding: '6px 8px', fontSize: 'var(--text-xs)' }}
              />
            ) : (
              <input
                type="date"
                className="admin-form-input"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                style={{ width: 'auto', padding: '6px 8px', fontSize: 'var(--text-xs)' }}
              />
            )}
          </div>
        )}

        <select
          value={filterCustomerId || ''}
          onChange={(e) => setFilterCustomerId(e.target.value ? Number(e.target.value) : undefined)}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 150 }}
        >
          <option value="">All Customers</option>
          {customers.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select
          value={filterDueOnly}
          onChange={(e) => setFilterDueOnly(e.target.value as any)}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 140 }}
        >
          <option value="ALL">All Payment Status</option>
          <option value="DUE">Unpaid / Due Only</option>
          <option value="PAID">Fully Paid</option>
        </select>

        <select
          value={filterStatus || ''}
          onChange={(e) => setFilterStatus((e.target.value as SaleStatus) || undefined)}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 130 }}
        >
          <option value="">All Status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {(searchQuery || filterCustomerId || filterDueOnly !== 'ALL' || filterStatus || dateFilter !== 'all') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterCustomerId(undefined);
              setFilterDueOnly('ALL');
              setFilterStatus(undefined);
              setDateFilter('all');
            }}
            className="admin-btn-secondary"
            style={{ fontSize: 'var(--text-xs)', padding: '6px 12px', background: 'var(--color-bg-muted)' }}
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* ── Sales Table ── */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 920 }}>
            <thead>
              <tr>
                {['ID', 'Date', 'Customer', 'Net Subtotal', 'VAT (20%)', 'Discount', 'Grand Total', 'Paid', 'Due', 'Mode', 'Status', 'Invoice', 'Actions'].map((h) => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={13} className="admin-empty-cell">
                    <div className="admin-empty-icon">💰</div>
                    <div className="admin-empty-text">No sales found. Record your first sale!</div>
                  </td>
                </tr>
              ) : (
                filteredSales.map((s, i) => {
                  const due = Number(s.grandTotal) - Number(s.paidAmount);
                  return (
                    <tr key={s.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                      <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                      <td className="admin-td">{s.saleDate?.split('T')[0]}</td>
                      <td className="admin-td">
                        <div style={{ fontWeight: 600 }}>{s.customer?.name || <span style={{ color: 'var(--color-text-subtle)' }}>Walk-in Customer</span>}</div>
                        {s.pricesIncludeVat && (
                          <span style={{ fontSize: 10, background: '#EFF6FF', color: '#1D4ED8', padding: '1px 5px', borderRadius: 4, fontWeight: 600 }}>
                            VAT Inc.
                          </span>
                        )}
                      </td>
                      <td className="admin-td">£{Number(s.subtotal ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="admin-td" style={{ color: '#D97706', fontWeight: 600 }}>
                        £{Number(s.taxAmount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="admin-td">£{Number(s.discountAmount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="admin-td" style={{ fontWeight: 800, color: 'var(--color-text)' }}>
                        £{Number(s.grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="admin-td" style={{ color: 'var(--color-success-text)' }}>
                        £{Number(s.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="admin-td" style={{ color: due > 0 ? 'var(--color-danger-text)' : 'var(--color-text-subtle)', fontWeight: due > 0 ? 700 : 400 }}>
                        £{due.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="admin-td">
                        <span style={{ fontSize: 'var(--chip-font-size)', background: 'var(--color-bg-muted)', padding: '2px 8px', borderRadius: 'var(--radius-pill)', textTransform: 'capitalize' }}>
                          {s.paymentMode}
                        </span>
                      </td>
                      <td className="admin-td"><span style={statusStyle(s.status)}>{s.status}</span></td>
                      <td className="admin-td"><span style={invStyle(s.invoiceStatus)}>{s.invoiceStatus}</span></td>
                      <td className="admin-td">
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => openEdit(s)} className="admin-edit-btn">Edit</button>
                          <button
                            onClick={() => {
                              if (window.confirm('Delete sale? Stock will be restored to inventory.')) deleteMut.mutate(s.id);
                            }}
                            className="admin-delete-btn"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Create / Edit Sale Modal ── */}
      {isOpen && (
        <div className="admin-overlay" style={{ zIndex: 9999 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 840, width: '92%' }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Sale' : 'New Sale (20% VAT)'}</h2>
                <p className="admin-modal-sub">
                  UK VAT is calculated automatically at 20% on all taxable lines
                </p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                {/* Left side: Sale Form */}
                <div style={{ flex: 1, minWidth: 320, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Customer */}
                  <div className="admin-field">
                    <label className="admin-label">Customer (Optional for Walk-in)</label>
                    <select
                      value={form.customerId || ''}
                      onChange={(e) => setForm({ ...form, customerId: e.target.value ? Number(e.target.value) : undefined })}
                      className="admin-form-input"
                    >
                      <option value="">Walk-in Customer</option>
                      {customers.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* VAT Mode Toggle */}
                  <div
                    style={{
                      background: 'var(--color-bg-muted, #F8FAFC)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 8,
                      padding: '10px 14px',
                    }}
                  >
                    <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text)', display: 'block', marginBottom: 6 }}>
                      VAT Calculation Mode
                    </label>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="vatMode"
                          checked={!form.pricesIncludeVat}
                          onChange={() => handleTogglePricesIncludeVat(false)}
                        />
                        <span><strong>VAT Exclusive</strong> (+20% added)</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="vatMode"
                          checked={!!form.pricesIncludeVat}
                          onChange={() => handleTogglePricesIncludeVat(true)}
                        />
                        <span><strong>VAT Inclusive</strong> (20% included in price)</span>
                      </label>
                    </div>
                  </div>

                  {/* Date + Payment Mode */}
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">Sale Date <span className="admin-required">*</span></label>
                      <input
                        type="date"
                        required
                        value={form.saleDate}
                        onChange={(e) => setForm({ ...form, saleDate: e.target.value })}
                        className="admin-form-input"
                      />
                    </div>
                    <div className="admin-field">
                      <label className="admin-label">Payment Mode</label>
                      <select
                        value={form.paymentMode}
                        onChange={(e) => setForm({ ...form, paymentMode: e.target.value as SalePaymentMode })}
                        className="admin-form-input"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>{m.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Subtotal & Discount */}
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">
                        Net Subtotal (£)
                        {form.items && form.items.length > 0 && (
                          <span style={{ fontSize: 10, color: 'var(--color-text-subtle)', marginLeft: 4 }}>auto</span>
                        )}
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={form.subtotal || ''}
                        readOnly={!!form.items && form.items.length > 0}
                        onChange={(e) => handleManualSubtotalChange(e.target.value ? parseFloat(e.target.value) : 0)}
                        className="admin-form-input"
                        placeholder="0.00"
                        style={form.items && form.items.length > 0 ? { background: 'var(--color-bg-muted)' } : {}}
                      />
                    </div>

                    <div className="admin-field">
                      <label className="admin-label">Trade Discount (£)</label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={form.discountAmount || ''}
                        onChange={(e) => handleDiscountChange(e.target.value ? parseFloat(e.target.value) : 0)}
                        className="admin-form-input"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  {/* VAT Amount & Grand Total */}
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label" style={{ color: '#D97706' }}>
                        VAT Amount (20%)
                        <span style={{ fontSize: 10, color: 'var(--color-text-subtle)', marginLeft: 4 }}>auto</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={form.taxAmount || ''}
                        onChange={(e) => handleManualTaxChange(e.target.value ? parseFloat(e.target.value) : 0)}
                        className="admin-form-input"
                        placeholder="0.00"
                        style={{ borderColor: '#FCD34D', background: '#FFFBEB', fontWeight: 700, color: '#B45309' }}
                      />
                    </div>

                    <div className="admin-field">
                      <label className="admin-label">
                        Grand Total (£) <span className="admin-required">*</span>
                        <span style={{ fontSize: 10, color: 'var(--color-text-subtle)', marginLeft: 4 }}>auto</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        min={0}
                        value={form.grandTotal || ''}
                        onChange={(e) => setForm({ ...form, grandTotal: e.target.value ? parseFloat(e.target.value) : 0 })}
                        className="admin-form-input"
                        placeholder="0.00"
                        style={{ fontWeight: 800, background: 'var(--color-bg-muted)' }}
                      />
                    </div>
                  </div>

                  {/* Paid Amount */}
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">Paid Amount (£)</label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={form.paidAmount || ''}
                        onChange={(e) => setForm({ ...form, paidAmount: e.target.value ? parseFloat(e.target.value) : 0 })}
                        className="admin-form-input"
                        placeholder="0.00"
                      />
                    </div>

                    <div className="admin-field">
                      <label className="admin-label">Status</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as SaleStatus })}
                        className="admin-form-input"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="admin-field">
                    <label className="admin-label">Remarks / Note</label>
                    <input
                      value={form.remarks || ''}
                      onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                      className="admin-form-input"
                      placeholder="e.g. 20% VAT invoice issued, site delivery"
                    />
                  </div>
                </div>

                {/* Right side: Items selection (Drawer Trigger & Items List) */}
                <div style={{ flex: 1, minWidth: 320, borderLeft: '1px solid var(--color-border)', paddingLeft: 20, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, margin: 0 }}>Sale Items ({form.items?.length || 0})</h3>
                      <span style={{ fontSize: 11, color: 'var(--color-text-subtle)' }}>Pick from in-stock laminate variants</span>
                    </div>
                    <button
                      type="button"
                      className="admin-btn-secondary"
                      onClick={() => setIsItemSheetOpen(true)}
                    >
                      + Add from Stock
                    </button>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', background: 'var(--color-bg-muted)', borderRadius: 8, padding: 12, minHeight: 220, maxHeight: 420 }}>
                    {form.items && form.items.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {form.items.map((it, idx) => {
                          const stockItem = stocks.find((s) => s.variantId === it.variantId);
                          const companyItem = companyStockList.find((c) => c.variantId === it.variantId && (it.vendorId ? c.vendorId === it.vendorId : true));
                          const vendorObj = it.vendorId ? vendors.find((v) => v.id === it.vendorId) : null;
                          const compName = vendorObj?.name || companyItem?.companyName || (it.vendorId ? null : getInStockCompaniesForVariant(it.variantId));

                          const targetVar = companyItem?.variant || stockItem?.variant;
                          const variantName = targetVar
                            ? `${targetVar.name || 'Unknown Color'} (${targetVar.sku || 'N/A'})`
                            : `Variant #${it.variantId}`;

                          const unitNet = Number(it.salePrice || 0);
                          const lineNet = unitNet * it.quantity;
                          const lineVat = round2(lineNet * 0.2);
                          const lineGross = round2(lineNet + lineVat);

                          return (
                            <div key={idx} style={{ background: '#fff', padding: 12, borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                              <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)', marginBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>{variantName}</span>
                                <button
                                  type="button"
                                  onClick={() => handleSheetQuantityChange(it.variantId, it.vendorId, '0', 0, 0)}
                                  style={{ background: 'none', border: 'none', color: 'var(--color-danger-text)', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
                                >
                                  Remove
                                </button>
                              </div>

                              {compName && (
                                <div style={{ fontSize: 11, color: 'var(--color-text-subtle)', marginBottom: 6 }}>
                                  🏢 Supplier / Brand: <strong>{compName}</strong>
                                </div>
                              )}

                              <div style={{ display: 'flex', gap: 8, fontSize: 'var(--text-xs)', alignItems: 'center', flexWrap: 'wrap' }}>
                                <div>
                                  <span style={{ color: 'var(--color-text-muted)' }}>Qty: </span>
                                  <strong>{it.quantity}</strong>
                                </div>
                                <span>×</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <span>£</span>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    value={it.salePrice ?? ''}
                                    onChange={(e) => handleItemPriceChange(it.variantId, it.vendorId, e.target.value)}
                                    className="admin-form-input"
                                    style={{ width: 75, padding: '2px 4px', fontSize: 11 }}
                                  />
                                </div>
                                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                                  <div style={{ fontWeight: 700, color: 'var(--color-text)' }}>
                                    Net: £{lineNet.toFixed(2)}
                                  </div>
                                  <div style={{ fontSize: 10, color: '#B45309', fontWeight: 600 }}>
                                    + 20% VAT (£{lineVat.toFixed(2)}) = £{lineGross.toFixed(2)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Summary breakdown box */}
                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--color-border)', display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>Net Subtotal:</span>
                            <strong>£{(form.subtotal || 0).toFixed(2)}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B45309' }}>
                            <span>VAT (20%):</span>
                            <strong>+ £{(form.taxAmount || 0).toFixed(2)}</strong>
                          </div>
                          {Number(form.discountAmount || 0) > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#166534' }}>
                              <span>Discount:</span>
                              <strong>- £{(form.discountAmount || 0).toFixed(2)}</strong>
                            </div>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800, borderTop: '1px solid var(--color-border)', paddingTop: 4 }}>
                            <span>Total Payable:</span>
                            <span style={{ color: 'var(--color-primary-text)' }}>£{(form.grandTotal || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', color: 'var(--color-text-subtle)', fontSize: 'var(--text-sm)', padding: '30px 0' }}>
                        No items added from stock. Click <strong>"+ Add from Stock"</strong>.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer" style={{ marginTop: 20 }}>
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={createMut.isPending || updateMut.isPending}
                >
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update Sale' : 'Complete Sale (with 20% VAT)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Items Sheet (Stock Drawer) ── */}
      {isItemSheetOpen && (
        <div className="admin-overlay" style={{ zIndex: 10000 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 780, width: '100%', right: 0, top: 0, bottom: 0, position: 'absolute', borderRadius: 0, display: 'flex', flexDirection: 'column', height: '100vh', maxHeight: '100vh' }}>
            <div className="admin-modal-header" style={{ padding: '16px 24px', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
              <div>
                <h2 className="admin-modal-title">Select Items from Inventory</h2>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>
                  VAT 20% will be calculated automatically based on selected selling price
                </p>
              </div>
              <button onClick={() => setIsItemSheetOpen(false)} className="admin-close-btn">✕</button>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Search & Filters */}
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <input
                    type="text"
                    placeholder="🔍 Search color, finish, sheet code..."
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    className="admin-form-input"
                    style={{ padding: '8px 12px', fontSize: 'var(--text-sm)' }}
                  />
                </div>
                <select
                  value={sheetCompanyFilter}
                  onChange={(e) => setSheetCompanyFilter(e.target.value)}
                  className="admin-form-input"
                  style={{ width: 'auto', minWidth: 150 }}
                >
                  <option value="">🏢 All Companies</option>
                  {availableDrawerCompanies.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={sheetProductLineFilter}
                  onChange={(e) => setSheetProductLineFilter(e.target.value)}
                  className="admin-form-input"
                  style={{ width: 'auto', minWidth: 150 }}
                >
                  <option value="">📦 All Product Lines</option>
                  {availableDrawerProductLines.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {companyStockList.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--color-text-subtle)', marginTop: 40 }}>
                  No items in stock.
                </div>
              ) : (
                <div className="admin-table-card" style={{ padding: 0, boxShadow: 'none', border: '1px solid var(--color-border)', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                  <div className="table-wrap" style={{ flex: 1, overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
                      <thead>
                        <tr>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Product &amp; Color</th>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Sheet Code</th>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Company</th>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Price (Net)</th>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>With 20% VAT</th>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>In Stock</th>
                          <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)', width: 90 }}>Sale Qty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {companyStockList
                          .filter((stock) => {
                            const matchesSearch =
                              !sheetSearch ||
                              stock.variant?.name?.toLowerCase().includes(sheetSearch.toLowerCase()) ||
                              stock.variant?.sku?.toLowerCase().includes(sheetSearch.toLowerCase()) ||
                              stock.companyName.toLowerCase().includes(sheetSearch.toLowerCase()) ||
                              stock.variant?.product?.name?.toLowerCase().includes(sheetSearch.toLowerCase());

                            const matchesCompany = !sheetCompanyFilter || stock.companyName.toLowerCase() === sheetCompanyFilter.toLowerCase();
                            const matchesColor = !sheetColorFilter || stock.variant?.name?.toLowerCase() === sheetColorFilter.toLowerCase();
                            const matchesProductLine = !sheetProductLineFilter || stock.variant?.product?.name?.toLowerCase() === sheetProductLineFilter.toLowerCase();

                            return matchesSearch && matchesCompany && matchesColor && matchesProductLine;
                          })
                          .map((stock, i) => {
                            const currentQty = form.items?.find((it) => it.variantId === stock.variantId && it.vendorId === stock.vendorId)?.quantity || 0;
                            const defaultPrice = Number(stock.variant?.sellingPrice || stock.variant?.price || 0);
                            const grossPrice = round2(defaultPrice * 1.2);

                            return (
                              <tr key={stock.key} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                                <td className="admin-td" style={{ fontWeight: 600 }}>
                                  <div>{stock.variant?.name || '—'}</div>
                                  <div style={{ fontSize: 11, color: 'var(--color-text-subtle)' }}>{stock.variant?.product?.name}</div>
                                </td>
                                <td className="admin-td">
                                  <span style={{ background: 'var(--color-bg-muted)', padding: '2px 6px', borderRadius: 4, fontSize: '11px', fontWeight: 600 }}>
                                    {stock.variant?.sku || 'N/A'}
                                  </span>
                                </td>
                                <td className="admin-td">
                                  <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 10, fontWeight: 700, fontSize: '11px' }}>
                                    🏢 {stock.companyName}
                                  </span>
                                </td>
                                <td className="admin-td">£{defaultPrice.toFixed(2)}</td>
                                <td className="admin-td" style={{ fontWeight: 700, color: '#D97706' }}>
                                  £{grossPrice.toFixed(2)}
                                </td>
                                <td className="admin-td">
                                  <span
                                    style={{
                                      color: stock.quantity > 0 ? 'var(--color-success-text)' : 'var(--color-danger-text)',
                                      fontWeight: 700,
                                      background: stock.quantity > 0 ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
                                      padding: '2px 8px',
                                      borderRadius: 'var(--radius-pill)',
                                      fontSize: 'var(--text-xs)',
                                    }}
                                  >
                                    {stock.quantity}
                                  </span>
                                </td>
                                <td className="admin-td">
                                  <input
                                    type="number"
                                    min="0"
                                    max={stock.quantity}
                                    className="admin-form-input"
                                    style={{ width: '100%', padding: '6px 8px', margin: 0, textAlign: 'center' }}
                                    value={currentQty || ''}
                                    onChange={(e) =>
                                      handleSheetQuantityChange(stock.variantId, stock.vendorId, e.target.value, stock.quantity, defaultPrice)
                                    }
                                    placeholder="0"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-modal-footer" style={{ borderTop: '1px solid var(--color-border)', padding: '16px 24px', flexShrink: 0 }}>
              <button type="button" onClick={() => setIsItemSheetOpen(false)} className="admin-btn-primary" style={{ width: '100%' }}>
                Done Selecting Items
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
