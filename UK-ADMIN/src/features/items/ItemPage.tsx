// ItemPage.tsx
import React, { useState } from 'react';
import { useItems, useCreateItem, useUpdateItem, useDeleteItem } from './item.hooks';
import { Item, CreateItemDto, ItemStatus } from './item.api';
import { useActiveVariants, useCreateVariant } from '../variants/variant.hooks';
import { useActiveBrands, useCreateBrand } from '../brands/brand.hooks';
import { useActiveProducts, useCreateProduct } from '../products/product.hooks';
import { toast } from 'react-hot-toast';

import { useVendors } from '../vendors/vendor.hooks';
import { useCustomers } from '../customers/customer.hooks';

const STATUSES: ItemStatus[] = ['IN_STOCK', 'SOLD'];

const EMPTY: CreateItemDto = { variantId: 0, serialNo: '', customerId: undefined };

const statusStyle = (s: ItemStatus): React.CSSProperties => {
  const map: Record<ItemStatus, React.CSSProperties> = {
    IN_STOCK: { background: 'var(--color-success-bg)', color: 'var(--color-success-text)' },
    SOLD:     { background: 'var(--color-slate-bg)',   color: 'var(--color-slate)' },
  };
  return { ...map[s], fontSize: 'var(--chip-font-size)', fontWeight: 700, padding: '2px 8px', borderRadius: 'var(--radius-pill)', display: 'inline-block' };
};

export default function ItemPage() {
  const [filterStatus, setFilterStatus] = useState<ItemStatus | undefined>('IN_STOCK');
  const [searchQuery, setSearchQuery]       = useState('');
  const [filterVendorId, setFilterVendorId] = useState<number | ''>('');
  const [filterBrandId, setFilterBrandId]   = useState<number | ''>('');
  const [filterAllocation, setFilterAllocation] = useState<'ALL' | 'RESERVED' | 'GENERAL'>('ALL');
  const [filterCustomerId, setFilterCustomerId] = useState<number | ''>('');

  const [isOpen, setIsOpen]     = useState(false);
  const [editing, setEditing]   = useState<Item | null>(null);
  const [form, setForm]         = useState<CreateItemDto>(EMPTY);
  const [quantity, setQuantity] = useState(1);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const { data, isLoading }         = useItems({ status: filterStatus });
  const { data: inStockData }       = useItems({ status: 'IN_STOCK' });
  const { data: variantsData }      = useActiveVariants();
  const { data: brandsData }        = useActiveBrands();
  const { data: productsData }      = useActiveProducts();
  const { data: vendorsData }       = useVendors();
  const { data: customersData }     = useCustomers();

  const createMut = useCreateItem();
  const updateMut = useUpdateItem();
  const deleteMut = useDeleteItem();

  const createBrandMut   = useCreateBrand();
  const createProductMut = useCreateProduct();
  const createVariantMut = useCreateVariant();

  const [selectedBrandId, setSelectedBrandId]     = useState<number | ''>('');
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');

  const [isCreatingBrand, setIsCreatingBrand]     = useState(false);
  const [newBrandName, setNewBrandName]           = useState('');

  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [newProductName, setNewProductName]       = useState('');

  const [isCreatingVariant, setIsCreatingVariant] = useState(false);
  const [newVariantName, setNewVariantName]       = useState('');
  const [newVariantSku, setNewVariantSku]         = useState('');

  const items: Item[]      = Array.isArray(data)          ? data          : (data?.data          ?? []);
  const allInStock: Item[] = Array.isArray(inStockData)   ? inStockData   : (inStockData?.data   ?? []);
  const variants           = Array.isArray(variantsData)  ? variantsData  : (variantsData?.data  ?? []);
  const brands             = Array.isArray(brandsData)    ? brandsData    : (brandsData?.data    ?? []);
  const products           = Array.isArray(productsData)  ? productsData  : (productsData?.data  ?? []);
  const vendorList: any[]  = Array.isArray(vendorsData)   ? vendorsData   : Array.isArray((vendorsData as any)?.data) ? (vendorsData as any).data : [];
  const customerList: any[]= Array.isArray(customersData) ? customersData : Array.isArray((customersData as any)?.data) ? (customersData as any).data : [];

  const variantMap = React.useMemo(() => new Map(variants.map((v: any) => [v.id, v])), [variants]);
  const productMap = React.useMemo(() => new Map(products.map((p: any) => [p.id, p])), [products]);
  const brandMap = React.useMemo(() => new Map(brands.map((b: any) => [b.id, b])), [brands]);

  const getItemCustomer = (item: Item) => {
    if (item.customer) {
      return {
        customer: item.customer,
        type: 'RESERVED' as const,
        order: item.purchaseItem?.purchase?.customerOrder,
      };
    }
    if (item.purchaseItem?.purchase?.customer) {
      return {
        customer: item.purchaseItem.purchase.customer,
        type: 'RESERVED' as const,
        order: item.purchaseItem.purchase.customerOrder,
      };
    }
    if (item.saleItem?.sale?.customer) {
      return {
        customer: item.saleItem.sale.customer,
        type: 'SOLD' as const,
        order: null,
      };
    }
    return null;
  };

  const getItemGroupKey = (item: Item) => {
    const vId = item.vendorId || item.purchaseItem?.purchase?.vendorId || 0;
    const cust = getItemCustomer(item);
    const custKey = cust ? `${cust.type}_${cust.customer.id}_${cust.order?.id || 0}` : 'GENERAL';
    return `${item.variantId}_${vId}_${custKey}_${item.status}`;
  };

  const qtyMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    allInStock.forEach(item => {
      const key = getItemGroupKey(item);
      map[key] = (map[key] ?? 0) + 1;
    });
    return map;
  }, [allInStock]);

  const soldQtyMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach(item => {
      if (item.status === 'SOLD') {
        const key = getItemGroupKey(item);
        map[key] = (map[key] ?? 0) + 1;
      }
    });
    return map;
  }, [items]);

  const getQty = (item: Item) => {
    const key = getItemGroupKey(item);
    if (item.status === 'SOLD') {
      return soldQtyMap[key] ?? 1;
    }
    return qtyMap[key] ?? 0;
  };

  const groupedItems = React.useMemo(() => {
    const map = new Map<string, Item>();
    items.forEach(item => {
      const key = getItemGroupKey(item);
      if (!map.has(key)) map.set(key, item);
    });
    let list = Array.from(map.values());

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(item => {
        const variantInfo = variantMap.get(item.variantId) as any;
        const productInfo = variantInfo ? productMap.get(variantInfo.productId) as any : (item.variant as any)?.product;
        const brandInfo = productInfo ? (brandMap.get(productInfo.brandId) as any || productInfo.brand) : null;
        const vendorInfo = item.vendor || item.purchaseItem?.purchase?.vendor;
        const custInfo = getItemCustomer(item);

        return (
          variantInfo?.name?.toLowerCase().includes(q) ||
          variantInfo?.sku?.toLowerCase().includes(q) ||
          item.serialNo?.toLowerCase().includes(q) ||
          productInfo?.name?.toLowerCase().includes(q) ||
          brandInfo?.name?.toLowerCase().includes(q) ||
          vendorInfo?.name?.toLowerCase().includes(q) ||
          custInfo?.customer?.name?.toLowerCase().includes(q) ||
          custInfo?.customer?.phone?.toLowerCase().includes(q) ||
          custInfo?.order?.orderNo?.toLowerCase().includes(q)
        );
      });
    }

    if (filterAllocation !== 'ALL') {
      list = list.filter(item => {
        const custInfo = getItemCustomer(item);
        if (filterAllocation === 'RESERVED') {
          return custInfo?.type === 'RESERVED';
        }
        return !custInfo || custInfo.type !== 'RESERVED';
      });
    }

    if (filterCustomerId !== '') {
      list = list.filter(item => {
        const custInfo = getItemCustomer(item);
        return custInfo?.customer?.id === Number(filterCustomerId);
      });
    }

    if (filterVendorId !== '') {
      list = list.filter(item => {
        const vId = item.vendorId || item.purchaseItem?.purchase?.vendorId || 0;
        return vId === Number(filterVendorId);
      });
    }

    if (filterBrandId !== '') {
      list = list.filter(item => {
        const variantInfo = variantMap.get(item.variantId) as any;
        const productInfo = variantInfo ? productMap.get(variantInfo.productId) as any : (item.variant as any)?.product;
        return (productInfo?.brandId || productInfo?.brand?.id) === Number(filterBrandId);
      });
    }

    return list;
  }, [items, searchQuery, filterAllocation, filterCustomerId, filterVendorId, filterBrandId, variantMap, productMap, brandMap]);

  const handleDeleteGroup = async (item: Item) => {
    const targetKey = getItemGroupKey(item);
    const groupItems = items.filter(i => getItemGroupKey(i) === targetKey);
    if (!window.confirm(`Delete all ${groupItems.length} item(s) in this group?`)) return;
    setDeletingKey(targetKey);
    for (const gi of groupItems) {
      await deleteMut.mutateAsync(gi.id);
    }
    setDeletingKey(null);
    toast.success('Item deleted successfully');
  };

  const openEdit = (item: Item, currentQty: number) => {
    const custInfo = getItemCustomer(item);
    setEditing(item);
    setForm({
      variantId:     item.variantId,
      customerId:    custInfo?.type === 'RESERVED' ? custInfo.customer.id : (item.customerId ?? undefined),
      serialNo:      item.serialNo      ?? '',
      status:        item.status,
      purchasePrice: item.purchasePrice ?? undefined,
      salePrice:     item.salePrice     ?? undefined,
    });
    setQuantity(currentQty);

    // Auto-select cascading dropdowns based on variant
    const variant = variants.find((v: any) => v.id === item.variantId);
    if (variant) {
      const product = products.find((p: any) => p.id === variant.productId);
      if (product) {
        setSelectedBrandId(product.brandId);
        setSelectedProductId(product.id);
      }
    }
    
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      const payload: CreateItemDto = {
        ...form,
        customerId: form.customerId !== undefined ? (form.customerId ? Number(form.customerId) : null) : undefined,
        serialNo: form.serialNo?.trim() || undefined,
      };

      const targetKey = getItemGroupKey(editing);
      const groupItems = items.filter(i => getItemGroupKey(i) === targetKey);
      const oldQty = groupItems.length;

      // Update existing items
      for (let i = 0; i < Math.min(quantity, oldQty); i++) {
        await updateMut.mutateAsync({ id: groupItems[i].id, data: payload });
      }

      // Handle quantity increase
      if (quantity > oldQty) {
        const diff = quantity - oldQty;
        for (let i = 0; i < diff; i++) {
          const serial = payload.serialNo
            ? `${payload.serialNo}-${String(oldQty + i + 1).padStart(3, '0')}`
            : undefined;
          await createMut.mutateAsync({ ...payload, serialNo: serial });
        }
      } 
      // Handle quantity decrease
      else if (quantity < oldQty) {
        const diff = oldQty - quantity;
        for (let i = 0; i < diff; i++) {
          await deleteMut.mutateAsync(groupItems[groupItems.length - 1 - i].id);
        }
      }
      toast.success('Stock updated successfully');
    } else {
      for (let i = 0; i < quantity; i++) {
        const baseSerial = form.serialNo?.trim() || undefined;
        const serial = baseSerial
          ? (quantity > 1 ? `${baseSerial}-${String(i + 1).padStart(3, '0')}` : baseSerial)
          : undefined;
        const payload: CreateItemDto = {
          ...form,
          customerId: form.customerId ? Number(form.customerId) : undefined,
          serialNo: serial,
        };
        await createMut.mutateAsync(payload);
      }
      toast.success('Item created successfully');
    }
    closeModal();
  };

  const closeModal = () => { 
    setIsOpen(false); 
    setEditing(null); 
    setForm(EMPTY); 
    setQuantity(1); 
    setSelectedBrandId('');
    setSelectedProductId('');
    setIsCreatingBrand(false);
    setIsCreatingProduct(false);
    setIsCreatingVariant(false);
    setNewBrandName('');
    setNewProductName('');
    setNewVariantName('');
    setNewVariantSku('');
  };

  const isSaving = createMut.isPending || updateMut.isPending;

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Stock Inventory</h1>
          <p className="admin-page-subtitle">{groupedItems.length} record{groupedItems.length !== 1 ? 's' : ''}</p>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', marginTop: 4 }}>Example: Add physical sheets to your warehouse stock with unique tracking batches here.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => setIsOpen(true)} className="admin-btn-primary">+ Add Stock</button>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--color-border)', marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <input
            type="text"
            placeholder="🔍 Search color, code/SKU, product, tracking batch, company..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="admin-form-input"
            style={{ width: '100%', padding: '8px 12px', fontSize: 'var(--text-sm)' }}
          />
        </div>
        <select value={filterAllocation} onChange={e => setFilterAllocation(e.target.value as any)} className="admin-form-input" style={{ width: 'auto', minWidth: 155 }}>
          <option value="ALL">All Allocations</option>
          <option value="RESERVED">👤 Reserved for Customer</option>
          <option value="GENERAL">📦 General Stock Only</option>
        </select>
        <select value={filterCustomerId} onChange={e => setFilterCustomerId(e.target.value ? Number(e.target.value) : '')} className="admin-form-input" style={{ width: 'auto', minWidth: 150 }}>
          <option value="">All Customers</option>
          {customerList.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterVendorId} onChange={e => setFilterVendorId(e.target.value ? Number(e.target.value) : '')} className="admin-form-input" style={{ width: 'auto', minWidth: 170 }}>
          <option value="">All Companies / Vendors</option>
          {vendorList.map((v: any) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <select value={filterBrandId} onChange={e => setFilterBrandId(e.target.value ? Number(e.target.value) : '')} className="admin-form-input" style={{ width: 'auto', minWidth: 140 }}>
          <option value="">All Brands</option>
          {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={filterStatus || ''} onChange={e => setFilterStatus(e.target.value as ItemStatus || undefined)} className="admin-form-input" style={{ width: 'auto', minWidth: 130 }}>
          <option value="IN_STOCK">In Stock</option>
          <option value="SOLD">Sold</option>
          <option value="">All Status</option>
        </select>
        {(searchQuery || filterAllocation !== 'ALL' || filterCustomerId !== '' || filterVendorId !== '' || filterBrandId !== '' || filterStatus !== 'IN_STOCK') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterAllocation('ALL');
              setFilterCustomerId('');
              setFilterVendorId('');
              setFilterBrandId('');
              setFilterStatus('IN_STOCK');
            }}
            className="admin-btn-secondary"
            style={{ fontSize: 'var(--text-xs)', padding: '6px 12px', background: 'var(--color-bg-muted)' }}
          >
            Reset Filters
          </button>
        )}
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 880 }}>
            <thead>
              <tr>{['ID', 'Company', 'Product (Thickness)', 'Colour / Code', 'Batch/Tracking No.', 'Qty', 'Reserved For / Customer', 'Buy Price', 'Sell Price', 'Status', 'Actions'].map(h => <th key={h} className="admin-th">{h}</th>)}</tr>
            </thead>
            <tbody>
              {groupedItems.length === 0 ? (
                <tr><td colSpan={11} className="admin-empty-cell"><div className="admin-empty-icon">📦</div><div className="admin-empty-text">No stock found.</div></td></tr>
              ) : groupedItems.map((item, i) => {
                const qty = getQty(item);
                const groupKey = getItemGroupKey(item);
                const isDeleting = deletingKey === groupKey;
                
                const variantInfo = variantMap.get(item.variantId) as any;
                const productInfo = variantInfo ? productMap.get(variantInfo.productId) as any : (item.variant as any)?.product;
                const brandInfo = productInfo ? (brandMap.get(productInfo.brandId) as any || productInfo.brand) : null;
                
                const itemVendorInfo = item.vendor || item.purchaseItem?.purchase?.vendor;
                const companyName = itemVendorInfo?.name || brandInfo?.name || '—';
                const isVendor = !!itemVendorInfo?.name;
                const custInfo = getItemCustomer(item);

                return (
                  <tr key={groupKey} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 600 }}>{companyName}</span>
                        {isVendor && brandInfo?.name && brandInfo.name !== itemVendorInfo?.name && (
                          <span style={{ fontSize: '10px', color: 'var(--color-text-subtle)' }}>
                            Brand: {brandInfo.name}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="admin-td" style={{ whiteSpace: 'nowrap' }}>{productInfo?.name || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ whiteSpace: 'nowrap' }}>{variantInfo?.name || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</span>
                        {(variantInfo?.sku || item.variant?.sku) && (
                          <code style={{ fontSize: 'var(--text-xs)', background: 'var(--color-bg-muted)', padding: '2px 6px', borderRadius: 4, width: 'max-content', whiteSpace: 'nowrap' }}>
                            {variantInfo?.sku || item.variant?.sku}
                          </code>
                        )}
                      </div>
                    </td>
                    <td className="admin-td">{item.serialNo || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</td>
                    <td className="admin-td">
                      <span style={{
                        background: qty > 0 ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
                        color:      qty > 0 ? 'var(--color-success-text)' : 'var(--color-danger-text)',
                        fontSize: 'var(--chip-font-size)', fontWeight: 700,
                        padding: '2px 8px', borderRadius: 'var(--radius-pill)', display: 'inline-block',
                      }}>
                        {qty}
                      </span>
                    </td>
                    <td className="admin-td">
                      {custInfo?.type === 'RESERVED' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            background: 'rgba(59, 130, 246, 0.1)',
                            color: '#1d4ed8',
                            border: '1px solid rgba(59, 130, 246, 0.25)',
                            padding: '3px 8px',
                            borderRadius: 12,
                            fontSize: '11px',
                            fontWeight: 600,
                            width: 'fit-content'
                          }}>
                            <span>👤 {custInfo.customer.name}</span>
                          </div>
                          {custInfo.order?.orderNo ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span style={{
                                fontSize: '10px',
                                color: 'var(--color-primary-text)',
                                fontWeight: 600,
                                background: 'var(--color-primary-bg)',
                                padding: '1px 5px',
                                borderRadius: 4
                              }}>
                                Order #{custInfo.order.orderNo}
                              </span>
                              <span style={{ fontSize: '10px', color: '#16a34a', fontWeight: 700 }}>• Reserved</span>
                            </div>
                          ) : (
                            <span style={{ fontSize: '10px', color: '#2563eb', fontWeight: 600 }}>• Reserved for Client</span>
                          )}
                        </div>
                      ) : custInfo?.type === 'SOLD' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{
                            fontSize: '11px',
                            color: '#059669',
                            background: 'rgba(16, 185, 129, 0.1)',
                            border: '1px solid rgba(16, 185, 129, 0.25)',
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontWeight: 600,
                            width: 'fit-content'
                          }}>
                            🤝 Sold to: {custInfo.customer.name}
                          </span>
                        </div>
                      ) : (
                        <span style={{
                          fontSize: '11px',
                          color: 'var(--color-text-subtle)',
                          background: 'var(--color-bg-muted)',
                          padding: '3px 8px',
                          borderRadius: 12,
                          fontWeight: 500
                        }}>
                          📦 General Stock
                        </span>
                      )}
                    </td>
                    <td className="admin-td">{item.purchasePrice != null ? `£${Number(item.purchasePrice).toLocaleString()}` : '—'}</td>
                    <td className="admin-td">{item.salePrice     != null ? `£${Number(item.salePrice).toLocaleString()}`     : '—'}</td>
                    <td className="admin-td"><span style={statusStyle(item.status)}>{item.status.replace('_', ' ')}</span></td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => openEdit(item, qty)} className="admin-edit-btn" disabled={isDeleting}>Edit</button>
                        <button
                          onClick={() => handleDeleteGroup(item)}
                          className="admin-delete-btn"
                          disabled={isDeleting}
                        >
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 520 }}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">{editing ? 'Edit Stock' : 'Add Stock'}</h2>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Sheet Design <span className="admin-required">*</span></label>
                {!isCreatingVariant ? (
                  <select
                    required
                    value={form.variantId || ''}
                    onChange={e => {
                      if (e.target.value === 'NEW') {
                        setIsCreatingVariant(true);
                      } else {
                        const val = Number(e.target.value);
                        setForm({ ...form, variantId: val });
                        
                        // Auto-fill company and product
                        const selectedVariant = variants.find((v: any) => v.id === val);
                        if (selectedVariant) {
                          const prod = products.find((p: any) => p.id === selectedVariant.productId);
                          if (prod) {
                            setSelectedProductId(prod.id);
                            setSelectedBrandId(prod.brandId);
                          }
                        }
                      }
                    }}
                    className="admin-form-input"
                  >
                    <option value="">Select sheet design</option>
                    {variants
                      .filter((v: any) => !selectedProductId || v.productId === selectedProductId)
                      .filter((v: any) => !selectedBrandId || products.find((p: any) => p.id === v.productId)?.brandId === selectedBrandId)
                      .map((v: any) => (
                      <option key={v.id} value={v.id}>
                        {v.sku ? `${v.sku} — ${v.name}` : v.name}
                      </option>
                    ))}
                    {selectedProductId && <option value="NEW">+ Add New Sheet Design (in selected Product Line)</option>}
                  </select>
                ) : (
                  <div style={{ display: 'flex', gap: 6, flexDirection: 'column' }}>
                    <input 
                      autoFocus
                      placeholder="Color / Finish (e.g. Cashmere)" 
                      value={newVariantName} 
                      onChange={e => setNewVariantName(e.target.value)} 
                      className="admin-form-input" 
                    />
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input 
                        placeholder="Code (e.g. 5981 BS)" 
                        value={newVariantSku} 
                        onChange={e => setNewVariantSku(e.target.value)} 
                        className="admin-form-input" 
                      />
                      <button 
                        type="button" 
                        className="admin-btn-primary" 
                        style={{ padding: '0 12px' }}
                        disabled={createVariantMut.isPending || !selectedProductId}
                        title={!selectedProductId ? "Please select a Product Line below first" : ""}
                        onClick={async () => {
                          if (!newVariantName.trim() || !selectedProductId) return setIsCreatingVariant(false);
                          const res = await createVariantMut.mutateAsync({ productId: Number(selectedProductId), name: newVariantName, sku: newVariantSku, status: 'active' });
                          setForm({ ...form, variantId: res.data.id });
                          setIsCreatingVariant(false);
                          setNewVariantName('');
                          setNewVariantSku('');
                        }}
                      >Save</button>
                      <button type="button" className="admin-btn-cancel" style={{ padding: '0 12px' }} onClick={() => setIsCreatingVariant(false)}>✕</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Company (Filter / Create)</label>
                  {!isCreatingBrand ? (
                    <select
                      value={selectedBrandId || ''}
                      onChange={e => {
                        if (e.target.value === 'NEW') {
                          setIsCreatingBrand(true);
                        } else {
                          setSelectedBrandId(e.target.value ? Number(e.target.value) : '');
                          setSelectedProductId('');
                          setForm({ ...form, variantId: 0 });
                        }
                      }}
                      className="admin-form-input"
                    >
                      <option value="">All Companies</option>
                      {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      <option value="NEW">+ Add New Company</option>
                    </select>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input 
                        autoFocus
                        placeholder="Company name" 
                        value={newBrandName} 
                        onChange={e => setNewBrandName(e.target.value)} 
                        className="admin-form-input" 
                      />
                      <button 
                        type="button" 
                        className="admin-btn-primary" 
                        style={{ padding: '0 12px' }}
                        disabled={createBrandMut.isPending}
                        onClick={async () => {
                          if (!newBrandName.trim()) return setIsCreatingBrand(false);
                          const res = await createBrandMut.mutateAsync({ name: newBrandName });
                          setSelectedBrandId(res.data.id);
                          setIsCreatingBrand(false);
                          setNewBrandName('');
                        }}
                      >Save</button>
                      <button type="button" className="admin-btn-cancel" style={{ padding: '0 12px' }} onClick={() => setIsCreatingBrand(false)}>✕</button>
                    </div>
                  )}
                </div>

                <div className="admin-field">
                  <label className="admin-label">Product Line (Filter / Create)</label>
                  {!isCreatingProduct ? (
                    <select
                      disabled={!selectedBrandId || isCreatingBrand}
                      value={selectedProductId || ''}
                      onChange={e => {
                        if (e.target.value === 'NEW') {
                          setIsCreatingProduct(true);
                        } else {
                          setSelectedProductId(Number(e.target.value));
                          setForm({ ...form, variantId: 0 });
                        }
                      }}
                      className="admin-form-input"
                    >
                      <option value="">All Product Lines</option>
                      {products.filter((p: any) => p.brandId === selectedBrandId).map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      {selectedBrandId && <option value="NEW">+ Add New Product Line</option>}
                    </select>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input 
                        autoFocus
                        placeholder="e.g. 1mm Laminate" 
                        value={newProductName} 
                        onChange={e => setNewProductName(e.target.value)} 
                        className="admin-form-input" 
                      />
                      <button 
                        type="button" 
                        className="admin-btn-primary" 
                        style={{ padding: '0 12px' }}
                        disabled={createProductMut.isPending}
                        onClick={async () => {
                          if (!newProductName.trim()) return setIsCreatingProduct(false);
                          const res = await createProductMut.mutateAsync({ brandId: Number(selectedBrandId), name: newProductName, status: 'active' } as any);
                          setSelectedProductId(res.data.id);
                          setIsCreatingProduct(false);
                          setNewProductName('');
                        }}
                      >Save</button>
                      <button type="button" className="admin-btn-cancel" style={{ padding: '0 12px' }} onClick={() => setIsCreatingProduct(false)}>✕</button>
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">Reserve for Customer (Optional)</label>
                <select
                  value={form.customerId || ''}
                  onChange={e => setForm({ ...form, customerId: e.target.value ? Number(e.target.value) : undefined })}
                  className="admin-form-input"
                >
                  <option value="">None (General Inventory Stock)</option>
                  {customerList.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </select>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-subtle)', marginTop: 4 }}>
                  Assign which client this stock is specifically reserved or ordered for.
                </p>
              </div>

              <div className="admin-field">
                <label className="admin-label">Status</label>
                <select
                  value={form.status || 'IN_STOCK'}
                  onChange={e => setForm({ ...form, status: e.target.value as ItemStatus })}
                  className="admin-form-input"
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">
                    {quantity > 1 ? 'Tracking No. (Base prefix) Optional' : <>Tracking No. <span style={{ color: 'var(--color-text-subtle)', fontWeight: 400 }}>(Optional)</span></>}
                  </label>
                  <input
                    value={form.serialNo || ''}
                    onChange={e => setForm({ ...form, serialNo: e.target.value })}
                    className="admin-form-input"
                    placeholder={quantity > 1 ? 'e.g. 5981BS → 5981BS-001, -002…' : 'e.g. 5981BS-001'}
                    maxLength={145}
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={quantity}
                    onChange={e => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="admin-form-input"
                  />
                  {!editing && quantity > 1 && (
                    <p style={{ marginTop: 6, fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      Will create: <strong>{form.serialNo || 'PREFIX'}-001</strong> → <strong>{form.serialNo || 'PREFIX'}-{String(quantity).padStart(3, '0')}</strong>
                    </p>
                  )}
                  {editing && (
                    <p style={{ marginTop: 6, fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      Editing will update prices for all items in this group.
                    </p>
                  )}
                </div>
              </div>


              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Purchase Price (£)</label>
                  <input type="number" value={form.purchasePrice ?? ''} onChange={e => setForm({ ...form, purchasePrice: e.target.value ? Number(e.target.value) : undefined })} className="admin-form-input" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Selling Price (£)</label>
                  <input type="number" value={form.salePrice ?? ''} onChange={e => setForm({ ...form, salePrice: e.target.value ? Number(e.target.value) : undefined })} className="admin-form-input" />
                </div>
              </div>



              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" className="admin-btn-primary" disabled={isSaving}>
                  {isSaving ? 'Saving...' : editing ? 'Update' : quantity > 1 ? `Create ${quantity} Items` : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}