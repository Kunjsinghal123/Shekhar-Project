import React, { useState, useEffect } from 'react';
import { FileText, Printer, Download, Eye, X } from 'lucide-react';
import { useInvoices, useCreateInvoice, useUpdateInvoice, useDeleteInvoice } from './invoice.hooks';
import { useSales } from '../sales/sale.hooks';
import { useCustomers } from '../customers/customer.hooks';
import { Invoice, CreateInvoiceDto, InvoiceStatus } from './invoice.api';
import { round2 } from '../../lib/vat.util';

const INVOICE_STATUSES: InvoiceStatus[] = ['DRAFT', 'SENT', 'PAID', 'CANCELLED'];

const EMPTY: CreateInvoiceDto = {
  saleId:         0,
  customerId:     0,
  subtotal:       0,
  taxAmount:      0, // 20% VAT
  discountAmount: 0,
  grandTotal:     0,
  status:         'DRAFT',
  invoiceNumber:  undefined,
  notes:          '',
};

const statusStyle = (s: InvoiceStatus): React.CSSProperties => {
  const map: Record<InvoiceStatus, React.CSSProperties> = {
    PAID:      { background: 'var(--color-success-bg, #DCFCE7)', color: 'var(--color-success-text, #15803D)' },
    SENT:      { background: 'var(--color-primary-bg, #e8f0fe)', color: 'var(--color-primary, #1a73e8)' },
    DRAFT:     { background: 'var(--color-warning-bg, #FEF3C7)', color: 'var(--color-warning-text, #B45309)' },
    CANCELLED: { background: 'var(--color-danger-bg, #FEE2E2)',  color: 'var(--color-danger-text, #B91C1C)' },
  };
  return {
    ...map[s],
    fontSize:     'var(--chip-font-size, 11px)',
    fontWeight:   700,
    padding:      '2px 8px',
    borderRadius: 'var(--radius-pill, 9999px)',
    display:      'inline-block',
  };
};

export default function InvoicePage() {
  const [filterStatus, setFilterStatus] = useState<InvoiceStatus | undefined>();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [form, setForm] = useState<CreateInvoiceDto>(EMPTY);

  const { data, isLoading } = useInvoices({ status: filterStatus });
  const { data: salesData } = useSales({});
  const { data: customersData } = useCustomers();

  const createMut = useCreateInvoice();
  const updateMut = useUpdateInvoice();
  const deleteMut = useDeleteInvoice();

  const invoices: Invoice[] = Array.isArray(data) ? data : ((data as any)?.data ?? []);
  const sales: any[] = Array.isArray(salesData) ? salesData : ((salesData as any)?.data ?? []);
  const customers: any[] = Array.isArray(customersData) ? customersData : ((customersData as any)?.data ?? []);

  // Recalculate VAT 20% & grand total automatically
  const handleSubtotalChange = (sub: number) => {
    const disc = form.discountAmount || 0;
    const taxable = Math.max(0, sub - disc);
    const vat = round2(taxable * 0.2); // 20% UK VAT
    const grand = round2(taxable + vat);
    setForm((prev) => ({ ...prev, subtotal: sub, taxAmount: vat, grandTotal: grand }));
  };

  const handleDiscountChange = (disc: number) => {
    const sub = form.subtotal || 0;
    const taxable = Math.max(0, sub - disc);
    const vat = round2(taxable * 0.2); // 20% UK VAT
    const grand = round2(taxable + vat);
    setForm((prev) => ({ ...prev, discountAmount: disc, taxAmount: vat, grandTotal: grand }));
  };

  const handleTaxChange = (tax: number) => {
    const sub = form.subtotal || 0;
    const disc = form.discountAmount || 0;
    const grand = round2(Math.max(0, sub - disc + tax));
    setForm((prev) => ({ ...prev, taxAmount: tax, grandTotal: grand }));
  };

  const handleSelectSale = (saleId: number) => {
    const selectedSale = sales.find((s) => s.id === saleId);
    if (selectedSale) {
      setForm((prev) => ({
        ...prev,
        saleId,
        customerId: selectedSale.customerId || prev.customerId,
        subtotal: Number(selectedSale.subtotal || 0),
        taxAmount: Number(selectedSale.taxAmount || round2(Number(selectedSale.subtotal || 0) * 0.2)),
        discountAmount: Number(selectedSale.discountAmount || 0),
        grandTotal: Number(selectedSale.grandTotal || 0),
        notes: `Standard 20% UK VAT Invoice for Sale #${selectedSale.id}`,
      }));
    } else {
      setForm((prev) => ({ ...prev, saleId }));
    }
  };

  const openEdit = (inv: Invoice) => {
    setEditing(inv);
    setForm({
      saleId:         inv.saleId,
      customerId:     inv.customerId,
      subtotal:       Number(inv.subtotal || 0),
      taxAmount:      Number(inv.taxAmount || 0),
      discountAmount: Number(inv.discountAmount || 0),
      grandTotal:     Number(inv.grandTotal || 0),
      status:         inv.status,
      invoiceNumber:  inv.invoiceNumber,
      notes:          inv.notes ?? '',
    });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      const { saleId, customerId, ...updateData } = form;
      await updateMut.mutateAsync({ id: editing.id, data: updateData });
    } else {
      await createMut.mutateAsync(form);
    }
    closeModal();
  };

  const closeModal = () => {
    setIsOpen(false);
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
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">UK VAT Invoices</h1>
          <p className="admin-page-subtitle">
            {invoices.length} invoice{invoices.length !== 1 ? 's' : ''} · Standard UK 20% VAT invoices
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            value={filterStatus || ''}
            onChange={(e) => setFilterStatus((e.target.value as InvoiceStatus) || undefined)}
            className="admin-form-input"
            style={{ width: 'auto' }}
          >
            <option value="">All Statuses</option>
            {INVOICE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button onClick={() => { setForm(EMPTY); setIsOpen(true); }} className="admin-btn-primary">
            + New Invoice
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 850 }}>
            <thead>
              <tr>
                {['ID', 'Invoice No', 'Customer', 'Sale Ref', 'Net Subtotal', 'VAT (20%)', 'Discount', 'Grand Total', 'Status', 'Notes', 'Actions'].map((h) => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={11} className="admin-empty-cell">
                    <div className="admin-empty-icon">🧾</div>
                    <div className="admin-empty-text">No invoices found. Generate an invoice from a sale!</div>
                  </td>
                </tr>
              ) : (
                invoices.map((inv, i) => (
                  <tr key={inv.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td" style={{ fontWeight: 700, color: 'var(--color-primary-text)' }}>
                      {inv.invoiceNumber}
                    </td>
                    <td className="admin-td">{inv.customer?.name || `#${inv.customerId}`}</td>
                    <td className="admin-td"><span className="admin-id-badge">Sale #{inv.saleId}</span></td>
                    <td className="admin-td">£{Number(inv.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="admin-td" style={{ color: '#D97706', fontWeight: 600 }}>
                      £{Number(inv.taxAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="admin-td">£{Number(inv.discountAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="admin-td" style={{ fontWeight: 800 }}>
                      £{Number(inv.grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="admin-td"><span style={statusStyle(inv.status)}>{inv.status}</span></td>
                    <td className="admin-td" style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {inv.notes || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => setViewingInvoice(inv)}
                          className="admin-btn-secondary"
                          style={{ padding: '4px 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          title="View / Print UK VAT Invoice"
                        >
                          <Eye size={12} /> View
                        </button>
                        <button onClick={() => openEdit(inv)} className="admin-edit-btn">Edit</button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this invoice?')) deleteMut.mutate(inv.id);
                          }}
                          className="admin-delete-btn"
                        >
                          Delete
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

      {/* ── Create / Edit Modal ── */}
      {isOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 560 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Invoice' : 'New UK VAT Invoice'}</h2>
                <p className="admin-modal-sub">Standard 20% VAT is applied to taxable items</p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Sale <span className="admin-required">*</span></label>
                  <select
                    required={!editing}
                    disabled={!!editing}
                    value={form.saleId || ''}
                    onChange={(e) => handleSelectSale(Number(e.target.value))}
                    className="admin-form-input"
                    style={editing ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
                  >
                    <option value="">Select sale</option>
                    {sales.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        Sale #{s.id} — £{Number(s.grandTotal).toLocaleString()} ({s.saleDate?.split('T')[0]})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label className="admin-label">Customer <span className="admin-required">*</span></label>
                  <select
                    required={!editing}
                    disabled={!!editing}
                    value={form.customerId || ''}
                    onChange={(e) => setForm({ ...form, customerId: Number(e.target.value) })}
                    className="admin-form-input"
                    style={editing ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
                  >
                    <option value="">Select customer</option>
                    {customers.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Invoice Number</label>
                  <input
                    type="text"
                    value={form.invoiceNumber ?? ''}
                    onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value || undefined })}
                    className="admin-form-input"
                    placeholder={editing ? 'Enter invoice number' : 'Auto-generated (e.g. INV-2026-0001)'}
                  />
                </div>

                <div className="admin-field">
                  <label className="admin-label">Status</label>
                  <select
                    value={form.status || 'DRAFT'}
                    onChange={(e) => setForm({ ...form, status: e.target.value as InvoiceStatus })}
                    className="admin-form-input"
                  >
                    {INVOICE_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subtotal + Tax */}
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Net Subtotal (£)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={form.subtotal ?? ''}
                    onChange={(e) => handleSubtotalChange(Number(e.target.value))}
                    className="admin-form-input"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label" style={{ color: '#D97706' }}>
                    VAT 20% (£)
                    <span style={{ fontSize: 10, color: 'var(--color-text-subtle)', marginLeft: 4 }}>auto 20%</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={form.taxAmount ?? ''}
                    onChange={(e) => handleTaxChange(Number(e.target.value))}
                    className="admin-form-input"
                    style={{ background: '#FFFBEB', borderColor: '#FCD34D', color: '#B45309', fontWeight: 700 }}
                  />
                </div>
              </div>

              {/* Discount + Grand Total (auto) */}
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Trade Discount (£)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={form.discountAmount ?? ''}
                    onChange={(e) => handleDiscountChange(Number(e.target.value))}
                    className="admin-form-input"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">
                    Grand Total (£)
                    <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--color-text-subtle)', marginLeft: 6 }}>auto</span>
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={form.grandTotal ?? 0}
                    className="admin-form-input"
                    style={{ background: 'var(--color-bg-muted)', cursor: 'not-allowed', fontWeight: 800 }}
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="admin-field">
                <label className="admin-label">Notes &amp; Terms</label>
                <textarea
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="admin-form-input"
                  rows={2}
                  placeholder="UK Standard VAT Invoice. Payment terms: 14 days..."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={createMut.isPending || updateMut.isPending}
                >
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update Invoice' : 'Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View / Print UK VAT Invoice Modal ── */}
      {viewingInvoice && (
        <div className="admin-overlay" style={{ zIndex: 10000 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 680, width: '95%', padding: '24px 28px', background: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0F172A', paddingBottom: 16, marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: '#0F172A' }}>TAX INVOICE</h2>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>UK VAT Registered Business</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#0F172A', marginTop: 2 }}>VAT Reg No: GB 384 9201 44</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#4F46E5' }}>{viewingInvoice.invoiceNumber}</div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                  Date: {viewingInvoice.createdAt?.split('T')[0] || new Date().toISOString().split('T')[0]}
                </div>
                <div style={{ marginTop: 4 }}>
                  <span style={statusStyle(viewingInvoice.status)}>{viewingInvoice.status}</span>
                </div>
              </div>
            </div>

            {/* Bill To */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, fontSize: 13 }}>
              <div>
                <div style={{ fontWeight: 700, color: '#64748B', textTransform: 'uppercase', fontSize: 11, marginBottom: 4 }}>Billed To</div>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#0F172A' }}>{viewingInvoice.customer?.name || 'Customer'}</div>
                <div style={{ color: '#475569' }}>{viewingInvoice.customer?.phone}</div>
                <div style={{ color: '#475569' }}>{viewingInvoice.customer?.email}</div>
                {viewingInvoice.customer?.address && <div style={{ color: '#64748B' }}>{viewingInvoice.customer?.address}</div>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: '#64748B', textTransform: 'uppercase', fontSize: 11, marginBottom: 4 }}>Sale Reference</div>
                <div style={{ fontWeight: 700 }}>Sale #{viewingInvoice.saleId}</div>
                <div style={{ color: '#64748B' }}>Standard Tax Rate: 20.00%</div>
              </div>
            </div>

            {/* VAT Breakdown Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 20 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
                  <th style={{ textAlign: 'left', padding: '10px 12px' }}>Description</th>
                  <th style={{ textAlign: 'right', padding: '10px 12px' }}>Net Amount</th>
                  <th style={{ textAlign: 'right', padding: '10px 12px' }}>VAT Rate</th>
                  <th style={{ textAlign: 'right', padding: '10px 12px' }}>VAT Amount</th>
                  <th style={{ textAlign: 'right', padding: '10px 12px' }}>Total Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 600 }}>Goods &amp; Laminate Products</div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Associated Sale Transaction #{viewingInvoice.saleId}</div>
                  </td>
                  <td style={{ textAlign: 'right', padding: '12px' }}>£{Number(viewingInvoice.subtotal).toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '12px' }}>20.00%</td>
                  <td style={{ textAlign: 'right', padding: '12px', color: '#D97706', fontWeight: 600 }}>£{Number(viewingInvoice.taxAmount).toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '12px', fontWeight: 700 }}>£{Number(viewingInvoice.grandTotal).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>

            {/* Totals Summary */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
              <div style={{ width: 260, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Subtotal (Excl. VAT):</span>
                  <strong>£{Number(viewingInvoice.subtotal).toFixed(2)}</strong>
                </div>
                {Number(viewingInvoice.discountAmount || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#166534' }}>
                    <span>Trade Discount:</span>
                    <strong>- £{Number(viewingInvoice.discountAmount).toFixed(2)}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#D97706' }}>
                  <span>UK VAT @ 20%:</span>
                  <strong>+ £{Number(viewingInvoice.taxAmount).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, borderTop: '2px solid #0F172A', paddingTop: 6, marginTop: 4 }}>
                  <span>Total Payable:</span>
                  <span style={{ color: '#4F46E5' }}>£{Number(viewingInvoice.grandTotal).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {viewingInvoice.notes && (
              <div style={{ background: '#F8FAFC', padding: 12, borderRadius: 6, fontSize: 12, color: '#475569', marginBottom: 20 }}>
                <strong>Notes / Instructions:</strong> {viewingInvoice.notes}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
              <button
                type="button"
                onClick={() => window.print()}
                className="admin-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Print Invoice
              </button>
              <button
                type="button"
                onClick={() => setViewingInvoice(null)}
                className="admin-btn-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
