import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Trash2, ShoppingCart } from 'lucide-react';
import { usePurchases, useCreatePurchase, useUpdatePurchase, useDeletePurchase } from './purchase.hooks';
import { Purchase, CreatePurchaseDto, PaymentMode, PurchaseStatus } from './purchase.api';
import { useVendors } from '../vendors/vendor.hooks';
import { useInvoices } from '../invoices/invoice.hooks';
import { useActiveVariants } from '../variants/variant.hooks';
import { useCustomers } from '../customers/customer.hooks';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { usePendingDemands } from '../customer-orders/customerOrder.hooks';
import { PendingDemandItem } from '../customer-orders/customerOrder.api';
import { DEFAULT_VAT_RATE, round2, calculateVat } from '../../lib/vat.util';

const PAYMENT_MODES: PaymentMode[] = ['cash', 'upi', 'bank', 'credit'];
const STATUSES: PurchaseStatus[] = ['pending', 'received', 'partial', 'cancelled'];

const EMPTY: CreatePurchaseDto = {
  purchaseDate:     new Date().toISOString().split('T')[0],
  subtotal:         0,
  vatAmount:        0,
  totalAmount:      0,
  paidAmount:       0,
  pricesIncludeVat: false, // Default false (VAT added on top)
  vatApplicable:    true,  // Default true (Standard 20% UK VAT)
  paymentMode:      'cash',
  status:           'pending',
  items:            [],
};

const statusStyle = (s: PurchaseStatus): React.CSSProperties => {
  const map: Record<PurchaseStatus, React.CSSProperties> = {
    pending:   { background: 'var(--color-warning-bg, #FEF3C7)', color: 'var(--color-warning-text, #B45309)' },
    received:  { background: 'var(--color-success-bg, #DCFCE7)', color: 'var(--color-success-text, #15803D)' },
    partial:   { background: 'var(--color-cyan-bg, #E0F2FE)',    color: 'var(--color-cyan, #0369A1)'          },
    cancelled: { background: 'var(--color-danger-bg, #FEE2E2)',  color: 'var(--color-danger-text, #B91C1C)'   },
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

interface DropdownOption {
  value: number | string;
  label: string;
  sub?: string;
  badge?: string;
  badgeColor?: string;
}

interface SearchDropdownProps {
  value: number | string | null | undefined;
  onChange: (val: number | string) => void;
  options: DropdownOption[];
  placeholder?: string;
  isLoading?: boolean;
  searchPlaceholder?: string;
  clearable?: boolean;
  onClear?: () => void;
}

const SearchDropdown: React.FC<SearchDropdownProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  isLoading = false,
  searchPlaceholder = 'Search…',
  clearable = false,
  onClear,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => String(o.value) === String(value));

  const filtered = options.filter(
    (o) =>
      o.label.toLowerCase().includes(search.toLowerCase()) ||
      (o.sub || '').toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="admin-form-input"
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left', gap: 6 }}
      >
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {isLoading ? (
            <span style={{ color: 'var(--color-text-subtle)' }}>Loading…</span>
          ) : selected ? (
            <span style={{ fontWeight: 600 }}>{selected.label}</span>
          ) : (
            <span style={{ color: 'var(--color-text-subtle)' }}>{placeholder}</span>
          )}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {clearable && selected && (
            <span
              onClick={(e) => { e.stopPropagation(); onClear?.(); }}
              style={{ color: 'var(--color-text-muted)', lineHeight: 1, padding: '0 2px', cursor: 'pointer' }}
              title="Clear"
            >
              ✕
            </span>
          )}
          <ChevronDown
            size={14}
            style={{ color: 'var(--color-text-muted)', transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 9999,
            background: 'var(--color-card-bg, #fff)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md, 8px)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-border)' }}>
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              style={{ width: '100%', border: 'none', outline: 'none', fontSize: 'var(--text-sm)', background: 'transparent', color: 'var(--color-text)' }}
            />
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: '4px 0', maxHeight: 220, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <li style={{ padding: '11px 14px', color: 'var(--color-text-subtle)', fontSize: 'var(--text-sm)' }}>
                No results found.
              </li>
            ) : (
              filtered.map((opt) => {
                const isActive = String(opt.value) === String(value);
                return (
                  <li
                    key={opt.value}
                    onClick={() => { onChange(opt.value); setOpen(false); setSearch(''); }}
                    style={{
                      padding: '8px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      background: isActive ? 'var(--color-primary-pale, #EEF2FF)' : 'transparent',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{opt.label}</div>
                      {opt.sub && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 1 }}>{opt.sub}</div>}
                    </div>
                    {opt.badge && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 'var(--radius-pill)', background: opt.badgeColor || 'var(--color-bg-muted)' }}>
                        {opt.badge}
                      </span>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

type DateFilterType = 'all' | 'today' | 'yesterday' | 'this_week' | 'this_month' | 'this_year' | 'custom';

export default function PurchasePage() {
  const [filterStatus, setFilterStatus] = useState<PurchaseStatus | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVendorId, setFilterVendorId] = useState<number | ''>('');
  const [filterCustomerId, setFilterCustomerId] = useState<number | ''>('');
  const [filterDueOnly, setFilterDueOnly] = useState<'ALL' | 'DUE' | 'PAID'>('ALL');

  const [dateFilter, setDateFilter]   = useState<DateFilterType>('all');
  const [customType, setCustomType]   = useState<'month' | 'date'>('month');
  const [customMonth, setCustomMonth] = useState('');
  const [customDate, setCustomDate]   = useState('');

  const [isOpen, setIsOpen] = useState(false);
  const [isItemSheetOpen, setIsItemSheetOpen] = useState(false);
  const [sheetSearch, setSheetSearch] = useState('');
  const [editing, setEditing] = useState<Purchase | null>(null);
  const [form, setForm] = useState<CreatePurchaseDto>(EMPTY);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const [searchParams, setSearchParams] = useSearchParams();
  const paramCustomerOrderId = searchParams.get('customerOrderId');

  // Customer demands suggestions
  const { data: allPendingDemandsData } = usePendingDemands();
  const allPendingDemands: PendingDemandItem[] = Array.isArray(allPendingDemandsData)
    ? allPendingDemandsData
    : allPendingDemandsData?.data || [];

  const relevantDemands = React.useMemo(() => {
    if (form.customerId) {
      return allPendingDemands.filter((d) => d.customerId === Number(form.customerId));
    }
    return allPendingDemands;
  }, [allPendingDemands, form.customerId]);

  const { fromDate, toDate } = React.useMemo(() => {
    const now = new Date();
    const formatStr = (d: Date) => d.toISOString().split('T')[0];

    if (dateFilter === 'today') {
      return { fromDate: formatStr(now), toDate: formatStr(now) };
    }
    if (dateFilter === 'yesterday') {
      const y = new Date();
      y.setDate(now.getDate() - 1);
      return { fromDate: formatStr(y), toDate: formatStr(y) };
    }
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

  const { data, isLoading } = usePurchases({ status: filterStatus, fromDate, toDate });
  const createMut = useCreatePurchase();
  const updateMut = useUpdatePurchase();
  const deleteMut = useDeletePurchase();

  const { data: vendorsData, isLoading: vendorsLoading } = useVendors();
  const { data: invoicesData, isLoading: invoicesLoading } = useInvoices();
  const { data: variantsData } = useActiveVariants();
  const { data: customersData, isLoading: customersLoading } = useCustomers();

  const purchases: Purchase[] = Array.isArray(data) ? data : data?.data || [];

  const vendorList: any[] = Array.isArray(vendorsData) ? vendorsData : (vendorsData as any)?.data || [];
  const vendorOptions: DropdownOption[] = vendorList.map((v: any) => ({
    value: v.id,
    label: v.name,
    sub: `${v.phone || ''} ${v.vatNo ? `· VAT: ${v.vatNo}` : ''}`,
    badge: v.vatNo ? 'VAT Registered' : v.type,
  }));

  const customerList: any[] = Array.isArray(customersData) ? customersData : (customersData as any)?.data || [];
  const customerOptions: DropdownOption[] = customerList.map((c: any) => ({
    value: c.id,
    label: c.name,
    sub: c.phone || '',
  }));

  const invoiceList: any[] = Array.isArray(invoicesData) ? invoicesData : (invoicesData as any)?.data || [];
  const invoiceOptions: DropdownOption[] = invoiceList.map((inv: any) => ({
    value: inv.invoiceNumber,
    label: inv.invoiceNumber,
    sub: `£${Number(inv.grandTotal).toLocaleString()} · ${inv.status}`,
    badge: inv.status,
  }));

  const variants: any[] = Array.isArray(variantsData) ? variantsData : ((variantsData as any)?.data ?? []);

  // Recalculate Purchase totals with UK VAT 20%
  const recalcPurchaseVat = (
    currentItems: CreatePurchaseDto['items'],
    inclusive: boolean,
    vatApplicable: boolean,
    manualTotal?: number,
  ) => {
    if (currentItems && currentItems.length > 0) {
      let netTotal = 0;
      let vatTotal = 0;

      currentItems.forEach((pi) => {
        const qty = pi.quantity || 1;
        const rate = vatApplicable ? (pi.vatRate ?? DEFAULT_VAT_RATE) : 0;
        const factor = 1 + rate / 100;
        const price = Number(pi.purchasePrice || 0);

        let unitNet: number, unitVat: number;
        if (inclusive) {
          unitNet = round2(price / factor);
          unitVat = round2(price - unitNet);
        } else {
          unitNet = round2(price);
          unitVat = round2((unitNet * rate) / 100);
        }

        netTotal += unitNet * qty;
        vatTotal += unitVat * qty;
      });

      netTotal = round2(netTotal);
      vatTotal = round2(vatTotal);
      const total = round2(netTotal + vatTotal);

      setForm((prev) => ({
        ...prev,
        items: currentItems,
        subtotal: netTotal,
        vatAmount: vatTotal,
        totalAmount: total,
        pricesIncludeVat: inclusive,
        vatApplicable,
      }));
    } else {
      const tot = manualTotal !== undefined ? manualTotal : (form.totalAmount || 0);
      let net: number, vat: number;
      if (!vatApplicable) {
        net = tot;
        vat = 0;
      } else if (inclusive) {
        net = round2(tot / 1.2);
        vat = round2(tot - net);
      } else {
        net = tot;
        vat = round2(net * 0.2);
      }
      setForm((prev) => ({
        ...prev,
        subtotal: net,
        vatAmount: vat,
        totalAmount: inclusive ? tot : round2(net + vat),
        pricesIncludeVat: inclusive,
        vatApplicable,
      }));
    }
  };

  const filteredPurchases = React.useMemo(() => {
    let list = purchases;

    if (filterVendorId !== '') {
      list = list.filter((p) => p.vendorId === Number(filterVendorId) || p.purchaseItems?.some((pi) => pi.item?.vendorId === Number(filterVendorId)));
    }

    if (filterCustomerId !== '') {
      list = list.filter((p) => p.customerId === Number(filterCustomerId));
    }

    if (filterDueOnly === 'DUE') {
      list = list.filter((p) => Number(p.totalAmount) - Number(p.paidAmount) > 0);
    } else if (filterDueOnly === 'PAID') {
      list = list.filter((p) => Number(p.totalAmount) - Number(p.paidAmount) <= 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((p) => {
        const inv = p.invoiceNo?.toLowerCase() || '';
        const vName = p.vendor?.name?.toLowerCase() || '';
        const cName = p.customer?.name?.toLowerCase() || '';
        const rem = p.remarks?.toLowerCase() || '';
        const hasItemMatch = p.purchaseItems?.some((pi: any) =>
          pi.item?.variant?.name?.toLowerCase().includes(q) ||
          pi.item?.variant?.sku?.toLowerCase().includes(q) ||
          pi.item?.variant?.product?.name?.toLowerCase().includes(q)
        );
        return inv.includes(q) || vName.includes(q) || cName.includes(q) || rem.includes(q) || hasItemMatch;
      });
    }

    return list;
  }, [purchases, filterVendorId, filterCustomerId, filterDueOnly, searchQuery]);

  const openEdit = (p: Purchase) => {
    setEditing(p);
    setForm({
      vendorId:         p.vendorId ?? undefined,
      customerId:       p.customerId ?? undefined,
      customerOrderId:  p.customerOrderId ?? undefined,
      purchaseDate:     p.purchaseDate?.split('T')[0] || '',
      subtotal:         Number(p.subtotal || 0),
      vatAmount:        Number(p.vatAmount || 0),
      totalAmount:      Number(p.totalAmount || 0),
      paidAmount:       Number(p.paidAmount || 0),
      pricesIncludeVat: p.pricesIncludeVat ?? false,
      vatApplicable:    p.vatApplicable ?? true,
      paymentMode:      p.paymentMode,
      status:           p.status,
      invoiceNo:        p.invoiceNo || '',
      remarks:          p.remarks || '',
      items: (() => {
        if (!p.purchaseItems) return [];
        const variantMap = new Map<number, { variantId: number; quantity: number; purchasePrice: number; sellingPrice: number; vendorId?: number; vatRate?: number }>();
        p.purchaseItems.forEach((pi) => {
          const variantId = pi.item?.variant?.id || pi.variantId;
          if (!variantId) return;
          if (!variantMap.has(variantId)) {
            variantMap.set(variantId, {
              variantId,
              quantity: 0,
              purchasePrice: Number(pi.purchasePrice || 0),
              sellingPrice: Number(pi.sellingPrice || 0),
              vendorId: pi.item?.vendor?.id || undefined,
              vatRate: Number(pi.vatRate || DEFAULT_VAT_RATE),
            });
          }
          variantMap.get(variantId)!.quantity += pi.quantity || 1;
        });
        return Array.from(variantMap.values());
      })(),
    });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validItems = (form.items || []).filter((it) => (it.quantity ?? 0) > 0);
    if (validItems.length === 0) {
      alert('Please add at least one product to the purchase.');
      return;
    }

    const payload = {
      ...form,
      items: validItems,
      vendorId: form.vendorId || validItems[0]?.vendorId,
    };

    if (editing) await updateMut.mutateAsync({ id: editing.id, data: payload });
    else await createMut.mutateAsync(payload);
    closeModal();
  };

  const closeModal = () => {
    setIsOpen(false);
    setIsItemSheetOpen(false);
    setEditing(null);
    setForm(EMPTY);
  };

  // Auto-fill from Customer Order if navigated from Customer Orders page
  useEffect(() => {
    if (paramCustomerOrderId && allPendingDemands.length > 0 && !editing) {
      const orderDemands = allPendingDemands.filter(
        (d) => d.customerOrderId === Number(paramCustomerOrderId)
      );
      if (orderDemands.length > 0) {
        setIsOpen(true);
        const first = orderDemands[0];
        const newItems = orderDemands.map((d) => ({
          variantId: d.variantId,
          quantity: d.quantity,
          purchasePrice: d.targetPrice ?? 0,
          sellingPrice: d.sellingPrice ?? 0,
          vendorId: undefined,
          vatRate: DEFAULT_VAT_RATE,
        }));

        recalcPurchaseVat(newItems, form.pricesIncludeVat ?? false, form.vatApplicable ?? true);
        setForm((prev) => ({
          ...prev,
          customerId: first.customerId,
          customerOrderId: first.customerOrderId,
        }));

        toast.success(`Loaded items for Customer Order #${first.orderNo}`);
        setSearchParams({}, { replace: true });
      }
    }
  }, [paramCustomerOrderId, allPendingDemands]);

  const handleAddDemandToPurchase = (demand: PendingDemandItem) => {
    const newItems = [...(form.items || [])];
    const existingIdx = newItems.findIndex((i) => i.variantId === demand.variantId);
    const pPrice = demand.targetPrice ?? 0;
    const sPrice = demand.sellingPrice ?? 0;

    if (existingIdx >= 0) {
      newItems[existingIdx] = {
        ...newItems[existingIdx],
        quantity: (newItems[existingIdx].quantity || 0) + (demand.quantity || 1),
        purchasePrice: newItems[existingIdx].purchasePrice || pPrice,
        sellingPrice: newItems[existingIdx].sellingPrice || sPrice,
      };
    } else {
      newItems.push({
        variantId: demand.variantId,
        quantity: demand.quantity || 1,
        purchasePrice: pPrice,
        sellingPrice: sPrice,
        vendorId: form.vendorId,
        vatRate: DEFAULT_VAT_RATE,
      });
    }

    recalcPurchaseVat(newItems, form.pricesIncludeVat ?? false, form.vatApplicable ?? true);
    setForm((prev) => ({
      ...prev,
      customerId: prev.customerId || demand.customerId,
      customerOrderId: prev.customerOrderId || demand.customerOrderId,
    }));

    toast.success(`Added ${demand.sku} (×${demand.quantity}) for ${demand.customerName}`);
  };

  const handleSheetQuantityChange = (variantId: number, qtyString: string, pPrice: number, sPrice: number) => {
    const qty = parseInt(qtyString, 10) || 0;
    const newItems = [...(form.items || [])];
    const existingIdx = newItems.findIndex((i) => i.variantId === variantId);

    if (qty === 0) {
      if (existingIdx >= 0) {
        if (newItems[existingIdx].vendorId) {
          newItems[existingIdx] = { ...newItems[existingIdx], quantity: 0 };
        } else {
          newItems.splice(existingIdx, 1);
        }
      }
    } else {
      if (existingIdx >= 0) {
        newItems[existingIdx] = { ...newItems[existingIdx], quantity: qty };
      } else {
        newItems.push({
          variantId,
          quantity: qty,
          purchasePrice: pPrice,
          sellingPrice: sPrice,
          vendorId: form.vendorId,
          vatRate: DEFAULT_VAT_RATE,
        });
      }
    }

    recalcPurchaseVat(newItems, form.pricesIncludeVat ?? false, form.vatApplicable ?? true);
  };

  const handleItemPriceChange = (variantId: number, field: 'purchasePrice' | 'sellingPrice', val: string) => {
    const num = val === '' ? 0 : isNaN(parseFloat(val)) ? 0 : parseFloat(val);
    const newItems = [...(form.items || [])];
    const existingIdx = newItems.findIndex((i) => i.variantId === variantId);
    if (existingIdx >= 0) {
      newItems[existingIdx] = { ...newItems[existingIdx], [field]: num };
      recalcPurchaseVat(newItems, form.pricesIncludeVat ?? false, form.vatApplicable ?? true);
    }
  };

  const handleItemVendorChange = (variantId: number, vendorId: number | undefined) => {
    const newItems = [...(form.items || [])];
    const existingIdx = newItems.findIndex((i) => i.variantId === variantId);
    if (existingIdx >= 0) {
      newItems[existingIdx] = { ...newItems[existingIdx], vendorId };
    } else {
      const variantItem = variants.find((v) => v.id === variantId);
      const defaultPPrice = Number(variantItem?.costPrice || variantItem?.price || 0);
      const defaultSPrice = Number(variantItem?.sellingPrice || variantItem?.compareAt || variantItem?.price || 0);
      newItems.push({
        variantId,
        quantity: 0,
        purchasePrice: defaultPPrice,
        sellingPrice: defaultSPrice,
        vendorId,
        vatRate: DEFAULT_VAT_RATE,
      });
    }
    setForm((prev) => ({ ...prev, items: newItems, vendorId: prev.vendorId || vendorId }));
  };

  const handleGlobalVendorChange = (vendorId: number | undefined) => {
    const newItems = (form.items || []).map((it) => ({ ...it, vendorId }));
    setForm((prev) => ({ ...prev, vendorId, items: newItems }));
  };

  const toggleRow = (idKey: string) => setExpandedRows((prev) => ({ ...prev, [idKey]: !prev[idKey] }));

  // Summary Metrics
  const purchaseMetrics = React.useMemo(() => {
    const totalGross = filteredPurchases.reduce((acc, p) => acc + Number(p.totalAmount || 0), 0);
    const totalVat = filteredPurchases.reduce((acc, p) => acc + Number(p.vatAmount || 0), 0);
    const totalNet = filteredPurchases.reduce((acc, p) => acc + Number(p.subtotal || p.totalAmount || 0), 0);
    const totalPaid = filteredPurchases.reduce((acc, p) => acc + Number(p.paidAmount || 0), 0);
    const totalDue = totalGross - totalPaid;
    return { totalGross, totalVat, totalNet, totalPaid, totalDue };
  }, [filteredPurchases]);

  if (isLoading)
    return (
      <div className="admin-loading-wrap">
        <div className="admin-spinner" />
      </div>
    );

  return (
    <div className="admin-page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Purchases (UK VAT 20%)</h1>
          <p className="admin-page-subtitle">
            {filteredPurchases.length} purchase{filteredPurchases.length !== 1 ? 's' : ''} · Standard UK VAT: 20% Input Tax
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => { setForm(EMPTY); setIsOpen(true); }} className="admin-btn-primary">
            + New Purchase
          </button>
        </div>
      </div>

      {/* ─── Financial & VAT KPI Cards ─── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #6366F1' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Net Purchases (Excl. VAT)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)', marginTop: 4 }}>
            £{purchaseMetrics.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Input VAT (20%)</span>
            <span style={{ fontSize: 10, background: '#FEF3C7', color: '#B45309', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>Claimable</span>
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#D97706', marginTop: 4 }}>
            £{purchaseMetrics.totalVat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Total Invoiced (Incl. VAT)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#10B981', marginTop: 4 }}>
            £{purchaseMetrics.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '12px 16px', border: '1px solid var(--color-border)', borderLeft: '4px solid #EF4444' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Supplier Balance Due</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: purchaseMetrics.totalDue > 0 ? '#EF4444' : '#10B981', marginTop: 4 }}>
            £{purchaseMetrics.totalDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--color-border)', marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <input
            type="text"
            placeholder="🔍 Search invoice no, company, customer, remarks, product finish..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="admin-form-input"
            style={{ width: '100%', padding: '8px 12px', fontSize: 'var(--text-sm)' }}
          />
        </div>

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

        <select value={filterVendorId} onChange={(e) => setFilterVendorId(e.target.value ? Number(e.target.value) : '')} className="admin-form-input" style={{ width: 'auto', minWidth: 170 }}>
          <option value="">All Companies / Vendors</option>
          {vendorList.map((v: any) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>

        <select value={filterCustomerId} onChange={(e) => setFilterCustomerId(e.target.value ? Number(e.target.value) : '')} className="admin-form-input" style={{ width: 'auto', minWidth: 150 }}>
          <option value="">All Customers</option>
          {customerList.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select value={filterDueOnly} onChange={(e) => setFilterDueOnly(e.target.value as any)} className="admin-form-input" style={{ width: 'auto', minWidth: 140 }}>
          <option value="ALL">All Payment Status</option>
          <option value="DUE">Unpaid / Due Only</option>
          <option value="PAID">Fully Paid</option>
        </select>

        <select value={filterStatus || ''} onChange={(e) => setFilterStatus((e.target.value as PurchaseStatus) || undefined)} className="admin-form-input" style={{ width: 'auto', minWidth: 130 }}>
          <option value="">All Status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {(searchQuery || filterVendorId !== '' || filterCustomerId !== '' || filterDueOnly !== 'ALL' || filterStatus || dateFilter !== 'all') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterVendorId('');
              setFilterCustomerId('');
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

      {/* Purchases Table */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 850 }}>
            <thead>
              <tr>
                {['ID', 'Date', 'Supplier / Company', 'For Customer', 'Invoice No', 'Net (Excl. VAT)', 'VAT (20%)', 'Total (Gross)', 'Paid', 'Due', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.length === 0 ? (
                <tr>
                  <td colSpan={12} className="admin-empty-cell">
                    <div className="admin-empty-icon">🛒</div>
                    <div className="admin-empty-text">No purchases found. Register your first purchase!</div>
                  </td>
                </tr>
              ) : (
                filteredPurchases.map((p, i) => {
                  const due = Number(p.totalAmount) - Number(p.paidAmount);
                  const isExpanded = !!expandedRows[String(p.id)];
                  const hasItems = p.purchaseItems && p.purchaseItems.length > 0;

                  return (
                    <React.Fragment key={p.id}>
                      <tr className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`} style={{ cursor: hasItems ? 'pointer' : 'default' }} onClick={() => hasItems && toggleRow(String(p.id))}>
                        <td className="admin-td">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {hasItems && (
                              <ChevronDown size={14} style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s', color: 'var(--color-text-subtle)' }} />
                            )}
                            <span className="admin-id-badge">#{p.id}</span>
                          </div>
                        </td>
                        <td className="admin-td">{p.purchaseDate?.split('T')[0]}</td>
                        <td className="admin-td">
                          <span style={{ fontWeight: 600 }}>{p.vendor?.name || '—'}</span>
                          {p.vendor?.vatNo && (
                            <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>VAT: {p.vendor.vatNo}</div>
                          )}
                        </td>
                        <td className="admin-td">
                          {p.customer?.name || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}
                          {p.customerOrder && (
                            <div style={{ marginTop: 2 }}>
                              <span style={{ fontSize: 10, background: '#E0F2FE', color: '#0369A1', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
                                🎯 #{p.customerOrder.orderNo}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="admin-td">{p.invoiceNo || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</td>
                        <td className="admin-td">£{Number(p.subtotal ?? p.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className="admin-td" style={{ color: '#D97706', fontWeight: 600 }}>
                          £{Number(p.vatAmount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="admin-td" style={{ fontWeight: 800 }}>
                          £{Number(p.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="admin-td" style={{ color: 'var(--color-success-text)' }}>
                          £{Number(p.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="admin-td" style={{ color: due > 0 ? 'var(--color-danger-text)' : 'var(--color-text-subtle)', fontWeight: due > 0 ? 700 : 400 }}>
                          £{due.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="admin-td"><span style={statusStyle(p.status)}>{p.status}</span></td>
                        <td className="admin-td" onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => openEdit(p)} className="admin-edit-btn">Edit</button>
                            <button
                              onClick={() => {
                                if (window.confirm('Delete this purchase? Items will be removed from inventory.')) deleteMut.mutate(p.id);
                              }}
                              className="admin-delete-btn"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Items Row */}
                      {isExpanded && hasItems && (
                        <tr style={{ background: '#fafafa', borderBottom: '1px solid var(--color-border)' }}>
                          <td colSpan={12} style={{ padding: '16px 24px', position: 'relative' }}>
                            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: 'var(--color-primary)' }} />
                            <div style={{ background: '#fff', borderRadius: 8, border: '1px solid var(--color-border)', overflow: 'hidden' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                                <thead style={{ background: 'var(--color-bg-muted)' }}>
                                  <tr>
                                    <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--color-text-muted)' }}>Product / Laminate</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: 'var(--color-text-muted)' }}>Variant / Code</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)' }}>Qty</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)' }}>Net Price</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)' }}>VAT (20%)</th>
                                    <th style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-muted)' }}>Gross Total</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {p.purchaseItems?.map((pi: any, pIdx: number) => {
                                    const netP = Number(pi.purchasePrice || 0);
                                    const qty = pi.quantity || 1;
                                    const lineNet = netP * qty;
                                    const lineVat = round2(Number(pi.vatAmount) || lineNet * 0.2);
                                    const lineGross = round2(lineNet + lineVat);

                                    return (
                                      <tr key={pIdx} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                        <td style={{ padding: '8px 12px', fontWeight: 500 }}>
                                          {pi.item?.variant?.product?.name || pi.variant?.name || '—'}
                                        </td>
                                        <td style={{ padding: '8px 12px' }}>
                                          <span style={{ background: 'var(--color-bg-muted)', padding: '2px 6px', borderRadius: 4, fontSize: '10px', fontWeight: 600 }}>
                                            {pi.item?.variant?.sku || pi.variant?.sku || 'N/A'}
                                          </span>
                                        </td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>{qty}</td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>£{netP.toFixed(2)}</td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right', color: '#D97706' }}>£{lineVat.toFixed(2)}</td>
                                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700 }}>£{lineGross.toFixed(2)}</td>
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Create / Edit Purchase Modal ── */}
      {isOpen && (
        <div className="admin-overlay" style={{ zIndex: 9999 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 880, width: '92%' }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Purchase' : 'New Purchase (with UK VAT 20%)'}</h2>
                <p className="admin-modal-sub">
                  Input VAT is tracked for reclaim and inventory cost is recorded net of recoverable VAT
                </p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                {/* Left side: Form */}
                <div style={{ flex: 1, minWidth: 340, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="admin-field">
                    <label className="admin-label">Supplier / Company <span className="admin-required">*</span></label>
                    <SearchDropdown
                      value={form.vendorId || null}
                      onChange={(val) => handleGlobalVendorChange(val ? Number(val) : undefined)}
                      options={vendorOptions}
                      placeholder="Select Company…"
                      isLoading={vendorsLoading}
                      searchPlaceholder="Search company or VAT no…"
                    />
                  </div>

                  {/* VAT Applicability & Pricing Mode Toggle */}
                  <div
                    style={{
                      background: 'var(--color-bg-muted, #F8FAFC)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 8,
                      padding: '10px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text)' }}>
                        VAT Treatment
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={form.vatApplicable !== false}
                          onChange={(e) => recalcPurchaseVat(form.items, form.pricesIncludeVat || false, e.target.checked)}
                        />
                        <span>Charge 20% VAT</span>
                      </label>
                    </div>

                    {form.vatApplicable !== false && (
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center', borderTop: '1px dashed var(--color-border)', paddingTop: 6 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="purchaseVatMode"
                            checked={!form.pricesIncludeVat}
                            onChange={() => recalcPurchaseVat(form.items, false, true)}
                          />
                          <span><strong>Net Prices</strong> (+ 20% VAT added)</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="purchaseVatMode"
                            checked={!!form.pricesIncludeVat}
                            onChange={() => recalcPurchaseVat(form.items, true, true)}
                          />
                          <span><strong>Gross Prices</strong> (VAT 20% inclusive)</span>
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="admin-field">
                    <label className="admin-label">For Customer (Optional Pre-order)</label>
                    <SearchDropdown
                      value={form.customerId || null}
                      onChange={(val) => setForm({ ...form, customerId: Number(val) })}
                      options={customerOptions}
                      placeholder="Select customer…"
                      isLoading={customersLoading}
                      searchPlaceholder="Search customer…"
                      clearable
                      onClear={() => setForm({ ...form, customerId: undefined, customerOrderId: undefined })}
                    />
                  </div>

                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">Purchase Date <span className="admin-required">*</span></label>
                      <input
                        type="date"
                        required
                        value={form.purchaseDate}
                        onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                        className="admin-form-input"
                      />
                    </div>
                    <div className="admin-field">
                      <label className="admin-label">Supplier Invoice No</label>
                      <input
                        value={form.invoiceNo || ''}
                        onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })}
                        className="admin-form-input"
                        placeholder="e.g. INV-9901"
                      />
                    </div>
                  </div>

                  {/* Financials: Subtotal (Net), VAT (20%), Total Amount (Gross) */}
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">
                        Net Amount (£)
                        <span style={{ fontSize: 10, color: 'var(--color-text-subtle)', marginLeft: 4 }}>auto</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={form.subtotal || ''}
                        readOnly
                        className="admin-form-input"
                        style={{ background: 'var(--color-bg-muted)' }}
                      />
                    </div>

                    <div className="admin-field">
                      <label className="admin-label" style={{ color: '#D97706' }}>
                        Input VAT (20%)
                        <span style={{ fontSize: 10, color: 'var(--color-text-subtle)', marginLeft: 4 }}>auto</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={form.vatAmount || ''}
                        readOnly
                        className="admin-form-input"
                        style={{ background: '#FFFBEB', borderColor: '#FCD34D', color: '#B45309', fontWeight: 700 }}
                      />
                    </div>
                  </div>

                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">
                        Total Amount (£) <span className="admin-required">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        min={0}
                        value={form.totalAmount || ''}
                        onChange={(e) => recalcPurchaseVat(form.items, form.pricesIncludeVat || false, form.vatApplicable !== false, parseFloat(e.target.value) || 0)}
                        className="admin-form-input"
                        style={{ fontWeight: 800 }}
                      />
                    </div>

                    <div className="admin-field">
                      <label className="admin-label">Paid Amount (£)</label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={form.paidAmount || ''}
                        onChange={(e) => setForm({ ...form, paidAmount: e.target.value ? parseFloat(e.target.value) : 0 })}
                        className="admin-form-input"
                      />
                    </div>
                  </div>

                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label className="admin-label">Payment Mode</label>
                      <select
                        value={form.paymentMode}
                        onChange={(e) => setForm({ ...form, paymentMode: e.target.value as PaymentMode })}
                        className="admin-form-input"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>{m.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-field">
                      <label className="admin-label">Status</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as PurchaseStatus })}
                        className="admin-form-input"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="admin-field">
                    <label className="admin-label">Remarks</label>
                    <input
                      value={form.remarks || ''}
                      onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                      className="admin-form-input"
                      placeholder="Optional remarks"
                    />
                  </div>
                </div>

                {/* Right side: Items selection */}
                <div style={{ flex: 1, minWidth: 340, borderLeft: '1px solid var(--color-border)', paddingLeft: 20, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, margin: 0 }}>
                        Products to Stock ({form.items?.length || 0})
                      </h3>
                      <span style={{ fontSize: 11, color: 'var(--color-text-subtle)' }}>
                        Net cost saved to inventory (VAT recoverable)
                      </span>
                    </div>
                    <button type="button" className="admin-btn-secondary" onClick={() => setIsItemSheetOpen(true)}>
                      + Add Products
                    </button>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', background: 'var(--color-bg-muted)', borderRadius: 8, padding: 12, minHeight: 220, maxHeight: 420 }}>
                    {form.items && form.items.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {form.items.map((it, idx) => {
                          const variantItem = variants.find((v) => v.id === it.variantId);
                          const variantName = variantItem
                            ? `${variantItem.name || 'Unknown'} (Code: ${variantItem.sku || 'N/A'})`
                            : `Variant #${it.variantId}`;

                          const unitP = Number(it.purchasePrice || 0);
                          const lineNet = unitP * (it.quantity || 1);
                          const lineVat = round2(form.vatApplicable !== false ? lineNet * 0.2 : 0);
                          const lineGross = round2(lineNet + lineVat);

                          return (
                            <div key={idx} style={{ background: '#fff', padding: 12, borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                              <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)', marginBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>{variantName}</span>
                                <button
                                  type="button"
                                  onClick={() => handleSheetQuantityChange(it.variantId, '0', it.purchasePrice || 0, it.sellingPrice || 0)}
                                  style={{ background: 'none', border: 'none', color: 'var(--color-danger-text)', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
                                >
                                  Remove
                                </button>
                              </div>

                              <div style={{ display: 'flex', gap: 8, fontSize: 'var(--text-xs)', alignItems: 'center', flexWrap: 'wrap' }}>
                                <div style={{ width: 65 }}>
                                  <label style={{ display: 'block', marginBottom: 2, color: 'var(--color-text-muted)' }}>Qty</label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={it.quantity}
                                    onChange={(e) => handleSheetQuantityChange(it.variantId, e.target.value, it.purchasePrice || 0, it.sellingPrice || 0)}
                                    className="admin-form-input"
                                    style={{ padding: '4px 6px', width: '100%' }}
                                  />
                                </div>
                                <div style={{ flex: 1 }}>
                                  <label style={{ display: 'block', marginBottom: 2, color: 'var(--color-text-muted)' }}>Cost Price (£)</label>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    value={it.purchasePrice ?? ''}
                                    onChange={(e) => handleItemPriceChange(it.variantId, 'purchasePrice', e.target.value)}
                                    className="admin-form-input"
                                    style={{ padding: '4px 6px', width: '100%' }}
                                  />
                                </div>
                                <div style={{ flex: 1 }}>
                                  <label style={{ display: 'block', marginBottom: 2, color: 'var(--color-text-muted)' }}>Sell Price (£)</label>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    value={it.sellingPrice ?? ''}
                                    onChange={(e) => handleItemPriceChange(it.variantId, 'sellingPrice', e.target.value)}
                                    className="admin-form-input"
                                    style={{ padding: '4px 6px', width: '100%' }}
                                  />
                                </div>
                              </div>

                              <div style={{ marginTop: 6, fontSize: 11, color: 'var(--color-text-subtle)', display: 'flex', justifyContent: 'space-between' }}>
                                <span>Net: £{lineNet.toFixed(2)}</span>
                                <span style={{ color: '#D97706' }}>+ 20% VAT (£{lineVat.toFixed(2)}) = £{lineGross.toFixed(2)}</span>
                              </div>
                            </div>
                          );
                        })}

                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--color-border)', display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>Net Subtotal:</span>
                            <strong>£{(form.subtotal || 0).toFixed(2)}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#D97706' }}>
                            <span>Input VAT (20%):</span>
                            <strong>+ £{(form.vatAmount || 0).toFixed(2)}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800, borderTop: '1px solid var(--color-border)', paddingTop: 4 }}>
                            <span>Total Payable:</span>
                            <span style={{ color: 'var(--color-primary-text)' }}>£{(form.totalAmount || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', color: 'var(--color-text-subtle)', fontSize: 'var(--text-sm)', padding: '30px 0' }}>
                        No items added. Click <strong>"+ Add Products"</strong> to pick laminate variants.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer" style={{ marginTop: 20 }}>
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" className="admin-btn-primary" disabled={createMut.isPending || updateMut.isPending}>
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update Purchase' : 'Save Purchase (with 20% VAT)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Items Sheet (Product Catalog Drawer) ── */}
      {isItemSheetOpen && (
        <div className="admin-overlay" style={{ zIndex: 10000 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 840, width: '100%', right: 0, top: 0, bottom: 0, position: 'absolute', borderRadius: 0, display: 'flex', flexDirection: 'column', height: '100vh', maxHeight: '100vh' }}>
            <div className="admin-modal-header" style={{ padding: '16px 24px', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
              <div>
                <h2 className="admin-modal-title">Select Laminate Products to Purchase</h2>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>
                  UK VAT (20%) is applied automatically. Inventory cost is recorded net of VAT.
                </p>
              </div>
              <button onClick={() => setIsItemSheetOpen(false)} className="admin-close-btn">✕</button>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="🔍 Search product name, variant, or code..."
                  value={sheetSearch}
                  onChange={(e) => setSheetSearch(e.target.value)}
                  className="admin-form-input"
                  style={{ flex: 1, padding: '8px 12px', fontSize: 'var(--text-sm)' }}
                />
              </div>

              <div className="admin-table-card" style={{ padding: 0, boxShadow: 'none', border: '1px solid var(--color-border)', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <div className="table-wrap" style={{ flex: 1, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
                    <thead>
                      <tr>
                        <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Product</th>
                        <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Variant / Code</th>
                        <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>Net Cost (£)</th>
                        <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)' }}>With 20% VAT</th>
                        <th className="admin-th" style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--table-head-bg)', width: 95 }}>Order Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants
                        .filter(
                          (v) =>
                            !sheetSearch ||
                            v.name?.toLowerCase().includes(sheetSearch.toLowerCase()) ||
                            v.product?.name?.toLowerCase().includes(sheetSearch.toLowerCase()) ||
                            v.sku?.toLowerCase().includes(sheetSearch.toLowerCase())
                        )
                        .map((v, i) => {
                          const currentQty = form.items?.find((it) => it.variantId === v.id)?.quantity || 0;
                          const defaultPPrice = Number(v.costPrice || v.price || 0);
                          const defaultSPrice = Number(v.sellingPrice || v.compareAt || v.price || 0);
                          const grossCost = round2(defaultPPrice * 1.2);

                          return (
                            <tr key={v.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                              <td className="admin-td" style={{ fontWeight: 600 }}>{v.product?.name || '—'}</td>
                              <td className="admin-td">
                                <div>{v.name || '—'}</div>
                                <span style={{ background: 'var(--color-bg-muted)', padding: '2px 6px', borderRadius: 4, fontSize: '10px', fontWeight: 600 }}>
                                  {v.sku || 'N/A'}
                                </span>
                              </td>
                              <td className="admin-td">£{defaultPPrice.toFixed(2)}</td>
                              <td className="admin-td" style={{ color: '#D97706', fontWeight: 700 }}>
                                £{grossCost.toFixed(2)}
                              </td>
                              <td className="admin-td">
                                <input
                                  type="number"
                                  min="0"
                                  className="admin-form-input"
                                  style={{ width: '100%', padding: '6px 8px', margin: 0, textAlign: 'center' }}
                                  value={currentQty || ''}
                                  onChange={(e) => handleSheetQuantityChange(v.id, e.target.value, defaultPPrice, defaultSPrice)}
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
            </div>

            <div className="admin-modal-footer" style={{ borderTop: '1px solid var(--color-border)', padding: '16px 24px', flexShrink: 0 }}>
              <button type="button" onClick={() => setIsItemSheetOpen(false)} className="admin-btn-primary" style={{ width: '100%' }}>
                Done Adding Products
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
