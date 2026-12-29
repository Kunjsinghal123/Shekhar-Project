import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, ShoppingCart, CheckCircle2, Clock, AlertTriangle,
  XCircle, Trash2, Edit, ChevronDown, ChevronRight, Phone
} from 'lucide-react';
import {
  useCustomerOrders,
  useCreateCustomerOrder,
  useUpdateCustomerOrder,
  useUpdateCustomerOrderStatus,
  useDeleteCustomerOrder,
} from './customerOrder.hooks';
import {
  CustomerOrder,
  CustomerOrderStatus,
  CreateCustomerOrderDto,
  CreateCustomerOrderItemDto,
} from './customerOrder.api';
import { useCustomers, useCreateCustomer } from '../customers/customer.hooks';
import { useActiveVariants } from '../variants/variant.hooks';
import { round2 } from '../../lib/vat.util';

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
  onAddNew?: (searchQuery: string) => void;
  addNewLabel?: string;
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
  onAddNew,
  addNewLabel,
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
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          textAlign: 'left',
          gap: 6,
        }}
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
              onClick={(e) => {
                e.stopPropagation();
                onClear?.();
              }}
              style={{ color: 'var(--color-text-muted)', lineHeight: 1, padding: '0 2px', cursor: 'pointer' }}
              title="Clear"
            >
              ✕
            </span>
          )}
          <ChevronDown
            size={14}
            style={{
              color: 'var(--color-text-muted)',
              transition: 'transform 0.2s',
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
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
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                fontSize: 'var(--text-sm)',
                background: 'transparent',
                color: 'var(--color-text)',
              }}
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
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setSearch('');
                    }}
                    style={{
                      padding: '8px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      background: isActive ? 'var(--color-primary-pale, #EEF2FF)' : 'transparent',
                      transition: 'background 0.12s',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text)' }}>
                        {opt.label}
                      </div>
                      {opt.sub && (
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 1 }}>
                          {opt.sub}
                        </div>
                      )}
                    </div>
                    {opt.badge && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: 'var(--radius-pill)',
                          background: opt.badgeColor || 'var(--color-bg-muted)',
                          color: 'var(--color-text-muted)',
                          flexShrink: 0,
                        }}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </li>
                );
              })
            )}
          </ul>
          {onAddNew && (
            <div
              style={{
                padding: '6px 8px',
                borderTop: '1px solid var(--color-border, #E2E8F0)',
                background: 'var(--color-bg-muted, #F8FAFC)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  onAddNew(search);
                  setOpen(false);
                  setSearch('');
                }}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px dashed var(--color-primary, #6366F1)',
                  background: 'var(--color-primary-bg-soft, #EEF2FF)',
                  color: 'var(--color-primary, #4F46E5)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Plus size={13} />
                {search.trim() ? `Add "${search.trim()}" as new customer` : (addNewLabel || '+ Add New Customer')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const statusBadge = (s: CustomerOrderStatus) => {
  const map: Record<CustomerOrderStatus, { bg: string; text: string; label: string; icon: any }> = {
    pending: {
      bg: 'var(--color-warning-bg, #FEF3C7)',
      text: 'var(--color-warning-text, #B45309)',
      label: 'Needs Purchase (Pending)',
      icon: Clock,
    },
    purchased: {
      bg: 'var(--color-cyan-bg, #E0F2FE)',
      text: 'var(--color-cyan, #0369A1)',
      label: 'Stock Purchased',
      icon: ShoppingCart,
    },
    fulfilled: {
      bg: 'var(--color-success-bg, #DCFCE7)',
      text: 'var(--color-success-text, #15803D)',
      label: 'Fulfilled (Delivered)',
      icon: CheckCircle2,
    },
    cancelled: {
      bg: 'var(--color-danger-bg, #FEE2E2)',
      text: 'var(--color-danger-text, #B91C1C)',
      label: 'Cancelled',
      icon: XCircle,
    },
  };

  const item = map[s] || { bg: '#F3F4F6', text: '#4B5563', label: s, icon: Clock };
  const Icon = item.icon;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: '11px',
        fontWeight: 700,
        padding: '3px 8px',
        borderRadius: '12px',
        background: item.bg,
        color: item.text,
      }}
    >
      <Icon size={12} />
      {item.label}
    </span>
  );
};

const priorityBadge = (p: string) => {
  const isUrgent = p?.toLowerCase() === 'urgent' || p?.toLowerCase() === 'high';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: '10px',
        fontWeight: 800,
        padding: '2px 7px',
        borderRadius: '10px',
        background: isUrgent ? 'rgba(239, 68, 68, 0.12)' : 'rgba(100, 116, 139, 0.1)',
        color: isUrgent ? '#DC2626' : '#64748B',
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        border: isUrgent ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid transparent',
      }}
    >
      {isUrgent && <AlertTriangle size={10} />}
      {p || 'Normal'}
    </span>
  );
};

const EMPTY_ORDER: CreateCustomerOrderDto = {
  customerId: 0,
  orderDate: new Date().toISOString().split('T')[0],
  expectedDate: '',
  priority: 'normal',
  advanceAmount: 0,
  subtotal: 0,
  vatAmount: 0,
  totalAmount: 0,
  pricesIncludeVat: false,
  remarks: '',
  items: [
    {
      variantId: 0,
      quantity: 1,
      targetPrice: undefined,
      sellingPrice: undefined,
      notes: '',
    },
  ],
};

export default function CustomerOrderPage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<CustomerOrderStatus | 'ALL'>('ALL');
  const [filterPriority, setFilterPriority] = useState<'ALL' | 'urgent' | 'normal'>('ALL');
  const [filterCustomerId, setFilterCustomerId] = useState<number | ''>('');

  const [isOpen, setIsOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<CustomerOrder | null>(null);
  const [form, setForm] = useState<CreateCustomerOrderDto>(EMPTY_ORDER);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  const { data: ordersData, isLoading } = useCustomerOrders({
    customerId: filterCustomerId ? Number(filterCustomerId) : undefined,
    status: filterStatus === 'ALL' ? undefined : filterStatus,
    priority: filterPriority === 'ALL' ? undefined : filterPriority,
    search: searchQuery || undefined,
  });

  const { data: customersData } = useCustomers();
  const { data: variantsData } = useActiveVariants();

  const createMutation = useCreateCustomerOrder();
  const updateMutation = useUpdateCustomerOrder();
  const updateStatusMutation = useUpdateCustomerOrderStatus();
  const deleteMutation = useDeleteCustomerOrder();
  const createCustomerMutation = useCreateCustomer();

  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [quickCustForm, setQuickCustForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [quickCustLoading, setQuickCustLoading] = useState(false);

  const handleOpenQuickCustomer = (initialName: string = '') => {
    setQuickCustForm({ name: initialName.trim(), phone: '', email: '', address: '' });
    setQuickCustOpen(true);
  };

  const handleQuickCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCustForm.name.trim()) return;
    setQuickCustLoading(true);
    try {
      const res: any = await createCustomerMutation.mutateAsync({
        name: quickCustForm.name.trim(),
        phone: quickCustForm.phone.trim() || undefined,
        email: quickCustForm.email.trim() || undefined,
        address: quickCustForm.address.trim() || undefined,
        status: 'active',
      });
      const newCustId = res?.id || res?.data?.id;
      if (newCustId) {
        setForm((prev) => ({ ...prev, customerId: Number(newCustId) }));
      }
      setQuickCustOpen(false);
      setQuickCustForm({ name: '', phone: '', email: '', address: '' });
    } catch (err) {
      console.error(err);
    } finally {
      setQuickCustLoading(false);
    }
  };

  const orders: CustomerOrder[] = Array.isArray(ordersData) ? ordersData : (ordersData as any)?.data || [];
  const customers = Array.isArray(customersData) ? customersData : (customersData as any)?.data || [];
  const variants = Array.isArray(variantsData) ? variantsData : (variantsData as any)?.data || [];

  const customerOptions: DropdownOption[] = customers.map((c: any) => ({
    value: c.id,
    label: c.name,
    sub: c.phone ? `📞 ${c.phone}` : undefined,
  }));

  const variantOptions: DropdownOption[] = variants.map((v: any) => {
    const pName = v.product?.name || '';
    const vName = v.name ? ` (${v.name})` : '';
    return {
      value: v.id,
      label: `${v.sku} - ${pName}${vName}`,
      sub: `Sell: £${v.sellingPrice ?? v.price ?? '—'} (excl. VAT) | Cost: £${v.costPrice ?? '—'}`,
    };
  });

  const totalOrdersCount = orders.length;
  const pendingDemandsCount = orders.filter((o) => o.status === 'pending').length;
  const purchasedCount = orders.filter((o) => o.status === 'purchased').length;
  const fulfilledCount = orders.filter((o) => o.status === 'fulfilled').length;

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const recalcOrderTotals = (items: CreateCustomerOrderItemDto[], pricesIncludeVat = false) => {
    const netSubtotal = items.reduce((sum, it) => {
      const price = Number(it.sellingPrice ?? it.targetPrice ?? 0);
      return sum + price * (it.quantity || 1);
    }, 0);

    let subtotal: number, vatAmount: number, totalAmount: number;
    if (pricesIncludeVat) {
      totalAmount = round2(netSubtotal);
      subtotal = round2(totalAmount / 1.2);
      vatAmount = round2(totalAmount - subtotal);
    } else {
      subtotal = round2(netSubtotal);
      vatAmount = round2(subtotal * 0.2); // 20% UK VAT
      totalAmount = round2(subtotal + vatAmount);
    }

    return { subtotal, vatAmount, totalAmount };
  };

  const handleOpenCreate = () => {
    setEditingOrder(null);
    setForm(EMPTY_ORDER);
    setIsOpen(true);
  };

  const handleOpenEdit = (order: CustomerOrder) => {
    setEditingOrder(order);
    const items = (order.orderItems || []).map((it) => ({
      variantId: it.variantId,
      quantity: it.quantity,
      targetPrice: it.targetPrice ? Number(it.targetPrice) : undefined,
      sellingPrice: it.sellingPrice ? Number(it.sellingPrice) : undefined,
      notes: it.notes || '',
    }));
    const totals = recalcOrderTotals(items, order.pricesIncludeVat ?? false);

    setForm({
      customerId: order.customerId,
      orderDate: order.orderDate ? new Date(order.orderDate).toISOString().split('T')[0] : '',
      expectedDate: order.expectedDate ? new Date(order.expectedDate).toISOString().split('T')[0] : '',
      priority: order.priority || 'normal',
      advanceAmount: Number(order.advanceAmount || 0),
      subtotal: totals.subtotal,
      vatAmount: totals.vatAmount,
      totalAmount: totals.totalAmount,
      pricesIncludeVat: order.pricesIncludeVat ?? false,
      remarks: order.remarks || '',
      items,
    });
    setIsOpen(true);
  };

  const handleAddItemRow = () => {
    setForm((prev) => {
      const items = [
        ...prev.items,
        {
          variantId: 0,
          quantity: 1,
          targetPrice: undefined,
          sellingPrice: undefined,
          notes: '',
        },
      ];
      const totals = recalcOrderTotals(items, prev.pricesIncludeVat);
      return { ...prev, items, ...totals };
    });
  };

  const handleRemoveItemRow = (index: number) => {
    if (form.items.length <= 1) return;
    setForm((prev) => {
      const items = prev.items.filter((_, i) => i !== index);
      const totals = recalcOrderTotals(items, prev.pricesIncludeVat);
      return { ...prev, items, ...totals };
    });
  };

  const handleItemChange = (index: number, field: keyof CreateCustomerOrderItemDto, value: any) => {
    const updated = [...form.items];
    updated[index] = { ...updated[index], [field]: value };

    if (field === 'variantId') {
      const matched = variants.find((v: any) => v.id === Number(value));
      if (matched) {
        if (!updated[index].sellingPrice && matched.sellingPrice) {
          updated[index].sellingPrice = Number(matched.sellingPrice);
        }
        if (!updated[index].targetPrice && matched.costPrice) {
          updated[index].targetPrice = Number(matched.costPrice);
        }
      }
    }

    const totals = recalcOrderTotals(updated, form.pricesIncludeVat);
    setForm((prev) => ({
      ...prev,
      items: updated,
      ...totals,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerId) {
      alert('Please select a customer');
      return;
    }

    const validItems = form.items.filter((it) => it.variantId > 0);
    if (validItems.length === 0) {
      alert('Please add at least one product/variant');
      return;
    }

    const payload = {
      ...form,
      items: validItems,
    };

    if (editingOrder) {
      await updateMutation.mutateAsync({ id: editingOrder.id, data: payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    setIsOpen(false);
  };

  const handleBuyInPurchase = (order: CustomerOrder) => {
    navigate(`/purchases?customerOrderId=${order.id}&customerId=${order.customerId}&autoFill=true`);
  };

  return (
    <div className="admin-page-container">
      {/* ─── Top Header ──────────────────────────────────────────────────────── */}
      <div className="admin-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--color-text)' }}>
            Customer Orders &amp; Demands (UK VAT 20%)
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Record customer pre-orders with 20% VAT calculations and procure stock via Purchase
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="admin-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: '0.9rem' }}
        >
          <Plus size={16} />
          New Customer Order
        </button>
      </div>

      {/* ─── Metric Cards ───────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: '#FFFFFF', borderRadius: 10, padding: '16px 20px', border: '1px solid var(--color-border, #E2E8F0)', borderLeft: '4px solid var(--color-primary, #6366F1)' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted, #64748B)', textTransform: 'uppercase' }}>
            Total Customer Orders
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-text, #0F172A)', marginTop: 6 }}>
            {totalOrdersCount}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 10, padding: '16px 20px', border: '1px solid var(--color-border, #E2E8F0)', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted, #64748B)', textTransform: 'uppercase' }}>
              Pending Procurement
            </span>
            <span style={{ fontSize: '11px', background: '#FEF3C7', color: '#B45309', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
              Needs Purchase
            </span>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#D97706', marginTop: 6 }}>
            {pendingDemandsCount}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 10, padding: '16px 20px', border: '1px solid var(--color-border, #E2E8F0)', borderLeft: '4px solid #0284C7' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted, #64748B)', textTransform: 'uppercase' }}>
            Stock Arrived / Purchased
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0284C7', marginTop: 6 }}>
            {purchasedCount}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: 10, padding: '16px 20px', border: '1px solid var(--color-border, #E2E8F0)', borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted, #64748B)', textTransform: 'uppercase' }}>
            Fulfilled &amp; Delivered
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#10B981', marginTop: 6 }}>
            {fulfilledCount}
          </div>
        </div>
      </div>

      {/* ─── Filters & Search ─────────────────────────────────────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 10,
          padding: 16,
          border: '1px solid var(--color-border, #E2E8F0)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 200 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            type="text"
            placeholder="Search order no, customer, phone…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="admin-form-input"
            style={{ paddingLeft: 32, width: '100%' }}
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 160 }}
        >
          <option value="ALL">All Statuses</option>
          <option value="pending">Needs Purchase (Pending)</option>
          <option value="purchased">Stock Purchased</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as any)}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 140 }}
        >
          <option value="ALL">All Priorities</option>
          <option value="urgent">Urgent Demands</option>
          <option value="normal">Normal Priority</option>
        </select>

        <select
          value={filterCustomerId}
          onChange={(e) => setFilterCustomerId(e.target.value ? Number(e.target.value) : '')}
          className="admin-form-input"
          style={{ width: 'auto', minWidth: 160 }}
        >
          <option value="">All Customers</option>
          {customers.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        {(searchQuery || filterStatus !== 'ALL' || filterPriority !== 'ALL' || filterCustomerId !== '') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterStatus('ALL');
              setFilterPriority('ALL');
              setFilterCustomerId('');
            }}
            className="admin-btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* ─── Orders Table ────────────────────────────────────────────────────── */}
      <div style={{ background: '#FFFFFF', borderRadius: 10, padding: 0, border: '1px solid var(--color-border, #E2E8F0)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--color-bg-muted, #F8FAFC)' }}>
                <th style={{ width: 40 }}></th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Order Details</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Customer</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Items Required</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Net Subtotal</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>VAT (20%)</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Total (Gross)</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Priority</th>
                <th style={{ textAlign: 'left', padding: '12px 14px' }}>Status</th>
                <th style={{ textAlign: 'right', padding: '12px 14px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>
                    Loading customer orders…
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>
                    No customer orders found. Click <strong>"New Customer Order"</strong> to create one.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isExpanded = !!expandedRows[order.id];
                  const itemCount = order.orderItems?.length || 0;
                  const totalQty = (order.orderItems || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
                  const net = order.subtotal || round2(Number(order.totalAmount || 0) / 1.2);
                  const vat = order.vatAmount || round2(Number(order.totalAmount || 0) - net);

                  return (
                    <React.Fragment key={order.id}>
                      <tr
                        style={{
                          borderBottom: '1px solid var(--color-border, #E2E8F0)',
                          background: order.priority === 'urgent' ? 'rgba(239, 68, 68, 0.02)' : 'transparent',
                        }}
                      >
                        <td style={{ textAlign: 'center', padding: '12px 8px' }}>
                          <button
                            onClick={() => toggleRow(order.id)}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-muted)', padding: 4 }}
                          >
                            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--color-primary, #6366F1)', fontSize: '0.9rem' }}>
                            {order.orderNo}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                            📅 {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : '—'}
                            {order.expectedDate && <span> • Due: {new Date(order.expectedDate).toLocaleDateString()}</span>}
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>
                            {order.customer?.name || 'Customer'}
                          </div>
                          {order.customer?.phone && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Phone size={11} /> {order.customer.phone}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                            {itemCount} product{itemCount > 1 ? 's' : ''} ({totalQty} units)
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {order.orderItems?.map((it) => `${it.variant?.sku || 'Item'} (×${it.quantity})`).join(', ')}
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px' }}>£{Number(net).toFixed(2)}</td>
                        <td style={{ padding: '12px 14px', color: '#D97706', fontWeight: 600 }}>£{Number(vat).toFixed(2)}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 800, color: 'var(--color-text)' }}>
                            £{Number(order.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </div>
                          {Number(order.advanceAmount || 0) > 0 && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-success-text, #15803D)', fontWeight: 600 }}>
                              Adv: £{Number(order.advanceAmount).toFixed(2)}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '12px 14px' }}>{priorityBadge(order.priority)}</td>

                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {statusBadge(order.status)}
                            <select
                              value={order.status}
                              onChange={(e) =>
                                updateStatusMutation.mutate({
                                  id: order.id,
                                  status: e.target.value as CustomerOrderStatus,
                                })
                              }
                              style={{
                                fontSize: '11px',
                                border: '1px solid var(--color-border, #E2E8F0)',
                                borderRadius: 6,
                                padding: '2px 4px',
                                background: '#FFFFFF',
                                color: 'var(--color-text-muted)',
                                cursor: 'pointer',
                              }}
                            >
                              <option value="pending">Pending</option>
                              <option value="purchased">Purchased</option>
                              <option value="fulfilled">Fulfilled</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {order.status === 'pending' && (
                              <button
                                onClick={() => handleBuyInPurchase(order)}
                                className="admin-btn-primary"
                                style={{
                                  padding: '5px 10px',
                                  fontSize: '0.75rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: '#D97706',
                                  borderColor: '#B45309',
                                }}
                                title="Open Purchase screen and auto-fill this customer demand"
                              >
                                <ShoppingCart size={13} />
                                Buy Now
                              </button>
                            )}

                            <button
                              onClick={() => handleOpenEdit(order)}
                              className="admin-btn-secondary"
                              style={{ padding: '6px 8px' }}
                              title="Edit order"
                            >
                              <Edit size={14} />
                            </button>

                            <button
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete order ${order.orderNo}?`)) {
                                  deleteMutation.mutate(order.id);
                                }
                              }}
                              className="admin-btn-secondary"
                              style={{ padding: '6px 8px', color: 'var(--color-danger-text)' }}
                              title="Delete order"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Details */}
                      {isExpanded && (
                        <tr style={{ background: '#F8FAFC' }}>
                          <td colSpan={10} style={{ padding: '14px 24px', borderBottom: '1px solid var(--color-border, #E2E8F0)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text)' }}>
                                Ordered Items &amp; Requirements (20% VAT applicable)
                              </h4>
                              {order.remarks && (
                                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                                  💬 Note: <em>{order.remarks}</em>
                                </span>
                              )}
                            </div>

                            <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse' }}>
                              <thead>
                                <tr style={{ borderBottom: '1px solid var(--color-border, #E2E8F0)', color: 'var(--color-text-muted)' }}>
                                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Product / Variant SKU</th>
                                  <th style={{ textAlign: 'center', padding: '6px 8px' }}>Qty</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>Target Cost (£)</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>Sell Price (Net)</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>VAT (20%)</th>
                                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Item Notes</th>
                                </tr>
                              </thead>
                              <tbody>
                                {order.orderItems?.map((it) => {
                                  const sPrice = Number(it.sellingPrice || 0);
                                  const vat = round2(sPrice * 0.2);
                                  return (
                                    <tr key={it.id} style={{ borderBottom: '1px dashed var(--color-border, #E2E8F0)' }}>
                                      <td style={{ padding: '8px 8px', fontWeight: 600 }}>
                                        {it.variant?.product?.name} ({it.variant?.sku})
                                      </td>
                                      <td style={{ padding: '8px 8px', textAlign: 'center', fontWeight: 700 }}>
                                        {it.quantity}
                                      </td>
                                      <td style={{ padding: '8px 8px', textAlign: 'right', color: 'var(--color-text-muted)' }}>
                                        {it.targetPrice ? `£${Number(it.targetPrice).toFixed(2)}` : '—'}
                                      </td>
                                      <td style={{ padding: '8px 8px', textAlign: 'right', fontWeight: 600 }}>
                                        {it.sellingPrice ? `£${Number(it.sellingPrice).toFixed(2)}` : '—'}
                                      </td>
                                      <td style={{ padding: '8px 8px', textAlign: 'right', color: '#D97706', fontWeight: 600 }}>
                                        {it.sellingPrice ? `£${vat.toFixed(2)}` : '—'}
                                      </td>
                                      <td style={{ padding: '8px 8px', color: 'var(--color-text-muted)' }}>
                                        {it.notes || '—'}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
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

      {/* ─── Create / Edit Order Modal ─── */}
      {isOpen && (
        <div
          className="admin-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: 16,
          }}
          onClick={() => setIsOpen(false)}
        >
          <div
            className="admin-modal"
            style={{
              width: '100%',
              maxWidth: 780,
              background: '#FFFFFF',
              color: 'var(--color-text, #0F172A)',
              borderRadius: 14,
              padding: '26px 30px',
              border: '1px solid var(--color-border, #E2E8F0)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 20,
                paddingBottom: 14,
                borderBottom: '1px solid var(--color-border, #E2E8F0)',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                  {editingOrder ? `Edit Order #${editingOrder.orderNo}` : 'New Customer Order / Demand (UK VAT 20%)'}
                </h2>
                <p style={{ margin: '3px 0 0', color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>
                  Record customer pre-orders and calculate 20% VAT on selling prices
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="admin-close-btn"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-grid-2" style={{ marginBottom: 16 }}>
                <div className="admin-field" style={{ margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <label className="admin-label" style={{ margin: 0 }}>
                      Customer <span className="admin-required">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleOpenQuickCustomer()}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--color-primary, #6366F1)',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> New Customer
                    </button>
                  </div>
                  <SearchDropdown
                    value={form.customerId || null}
                    onChange={(val) => setForm({ ...form, customerId: Number(val) })}
                    options={customerOptions}
                    placeholder="Select customer…"
                    searchPlaceholder="Search customer by name or phone…"
                    onAddNew={(query) => handleOpenQuickCustomer(query)}
                    addNewLabel="+ Add New Customer"
                  />
                </div>

                <div className="admin-field" style={{ margin: 0 }}>
                  <label className="admin-label">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="admin-form-input"
                  >
                    <option value="normal">Normal</option>
                    <option value="urgent">🔥 Urgent (Procure Immediately)</option>
                  </select>
                </div>
              </div>

              <div className="admin-grid-2" style={{ marginBottom: 20 }}>
                <div className="admin-field" style={{ margin: 0 }}>
                  <label className="admin-label">Order Date</label>
                  <input
                    type="date"
                    required
                    value={form.orderDate}
                    onChange={(e) => setForm({ ...form, orderDate: e.target.value })}
                    className="admin-form-input"
                  />
                </div>

                <div className="admin-field" style={{ margin: 0 }}>
                  <label className="admin-label">Expected Delivery Date</label>
                  <input
                    type="date"
                    value={form.expectedDate || ''}
                    onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
                    className="admin-form-input"
                  />
                </div>
              </div>

              {/* Items Section */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <label className="admin-label" style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700 }}>
                    Requested Items / Products to Procure <span className="admin-required">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="admin-btn-secondary"
                    style={{ fontSize: '0.8rem', padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <Plus size={14} /> Add Another Item
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {form.items.map((it, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: 10,
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-text)' }}>
                          Item #{idx + 1}
                        </span>
                        {form.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItemRow(idx)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#EF4444',
                              cursor: 'pointer',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 4, display: 'block' }}>
                            Variant / Product <span className="admin-required">*</span>
                          </label>
                          <SearchDropdown
                            value={it.variantId || null}
                            onChange={(val) => handleItemChange(idx, 'variantId', Number(val))}
                            options={variantOptions}
                            placeholder="Search product / SKU…"
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 4, display: 'block' }}>
                            Quantity <span className="admin-required">*</span>
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={it.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                            className="admin-form-input"
                          />
                        </div>
                      </div>

                      <div className="admin-grid-2">
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 4, display: 'block' }}>
                            Target Buying Cost (£ excl. VAT)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            placeholder="e.g. 18.00"
                            value={it.targetPrice ?? ''}
                            onChange={(e) =>
                              handleItemChange(idx, 'targetPrice', e.target.value ? Number(e.target.value) : undefined)
                            }
                            className="admin-form-input"
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 4, display: 'block' }}>
                            Agreed Selling Price (£ excl. VAT)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            placeholder="e.g. 30.00"
                            value={it.sellingPrice ?? ''}
                            onChange={(e) =>
                              handleItemChange(idx, 'sellingPrice', e.target.value ? Number(e.target.value) : undefined)
                            }
                            className="admin-form-input"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* VAT Calculation Summary */}
              <div
                style={{
                  background: '#F1F5F9',
                  borderRadius: 8,
                  padding: '12px 16px',
                  marginBottom: 16,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 12,
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>Net Subtotal:</span>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>£{(form.subtotal || 0).toFixed(2)}</div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: '#B45309', fontWeight: 700 }}>UK VAT (20%):</span>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#D97706' }}>+ £{(form.vatAmount || 0).toFixed(2)}</div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: '#4F46E5', fontWeight: 700 }}>Total Value (Gross):</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#4F46E5' }}>£{(form.totalAmount || 0).toFixed(2)}</div>
                </div>
              </div>

              <div className="admin-grid-2" style={{ marginBottom: 16 }}>
                <div className="admin-field" style={{ margin: 0 }}>
                  <label className="admin-label">Advance Deposit Received (£)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={form.advanceAmount ?? 0}
                    onChange={(e) => setForm({ ...form, advanceAmount: Number(e.target.value) })}
                    className="admin-form-input"
                  />
                </div>

                <div className="admin-field" style={{ margin: 0 }}>
                  <label className="admin-label">Remarks / Note</label>
                  <input
                    placeholder="e.g. Needs delivery by Friday"
                    value={form.remarks || ''}
                    onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                    className="admin-form-input"
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 12,
                  paddingTop: 16,
                  borderTop: '1px solid var(--color-border, #E2E8F0)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="admin-btn-secondary"
                  style={{ padding: '9px 20px', fontSize: '0.875rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="admin-btn-primary"
                  style={{ padding: '9px 24px', fontSize: '0.875rem' }}
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving…'
                    : editingOrder
                    ? 'Update Order'
                    : 'Save Customer Order (20% VAT)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Customer Modal */}
      {quickCustOpen && (
        <div
          className="admin-overlay"
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10050, padding: 16 }}
          onClick={() => setQuickCustOpen(false)}
        >
          <div
            className="admin-modal"
            style={{ width: '100%', maxWidth: 440, background: '#FFFFFF', borderRadius: 14, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Add New Customer</h3>
              <button onClick={() => setQuickCustOpen(false)} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleQuickCustomerSubmit}>
              <div className="admin-field" style={{ marginBottom: 12 }}>
                <label className="admin-label">Name *</label>
                <input
                  required
                  value={quickCustForm.name}
                  onChange={(e) => setQuickCustForm({ ...quickCustForm, name: e.target.value })}
                  className="admin-form-input"
                  placeholder="Customer name"
                />
              </div>
              <div className="admin-field" style={{ marginBottom: 12 }}>
                <label className="admin-label">Phone</label>
                <input
                  value={quickCustForm.phone}
                  onChange={(e) => setQuickCustForm({ ...quickCustForm, phone: e.target.value })}
                  className="admin-form-input"
                  placeholder="+44 7700 900000"
                />
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={() => setQuickCustOpen(false)} className="admin-btn-secondary">Cancel</button>
                <button type="submit" disabled={quickCustLoading} className="admin-btn-primary">
                  {quickCustLoading ? 'Saving...' : 'Save & Select'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
