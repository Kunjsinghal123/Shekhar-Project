import React, { useState } from 'react';
import { Pencil, Trash2, Store, Phone, Mail, MapPin, FileText } from 'lucide-react';
import { useVendors, useCreateVendor, useUpdateVendor, useToggleVendorStatus, useDeleteVendor, useVendorLedger, useAddVendorPayment } from './vendor.hooks';
import { Vendor, CreateVendorPayload, VendorType } from './vendor.api';

const VENDOR_TYPES: VendorType[] = ['BULK', 'DISTRIBUTOR', 'REFURBISHER', 'OTHER'];

const typeStyle = (type: VendorType): React.CSSProperties => {
  const map: Record<VendorType, { bg: string; color: string }> = {
    BULK:        { bg: 'rgba(99,102,241,0.12)',  color: 'var(--color-vendor-bulk, #4F46E5)' },
    DISTRIBUTOR: { bg: 'rgba(14,165,233,0.12)',  color: 'var(--color-vendor-distributor, #0284C7)' },
    REFURBISHER: { bg: 'rgba(245,158,11,0.12)',  color: 'var(--color-vendor-refurbisher, #D97706)' },
    OTHER:       { bg: 'rgba(107,114,128,0.12)', color: 'var(--color-vendor-other, #64748B)' },
  };
  return {
    ...map[type],
    display: 'inline-block',
    borderRadius: 'var(--vend-type-badge-radius, 9999px)',
    padding: '0.22rem 0.75rem',
    fontSize: 'var(--vend-badge-font, 11px)',
    fontWeight: 700,
    whiteSpace: 'nowrap',
  };
};

interface FormState {
  name: string;
  phone: string;
  email: string;
  address: string;
  type: VendorType;
  vatNo: string; // UK VAT number (e.g. GB 123 4567 89)
  status: 'active' | 'inactive';
}

const defaultForm: FormState = {
  name: '',
  phone: '',
  email: '',
  address: '',
  type: 'BULK',
  vatNo: '',
  status: 'active',
};

const Asterisk = () => <span style={{ color: 'var(--color-danger, #EF4444)', marginLeft: 3, fontWeight: 700 }}>*</span>;

export function formatLedgerDescription(desc: string): string {
  if (!desc) return '';
  const colonIdx = desc.indexOf(': ');
  if (colonIdx === -1) return desc;

  const prefix = desc.slice(0, colonIdx + 2);
  const itemsStr = desc.slice(colonIdx + 2);
  if (!itemsStr) return desc;

  const items = itemsStr.split(', ').map((s) => s.trim()).filter(Boolean);
  if (items.length <= 1) return desc;

  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) || 0) + 1);
  }

  const hasDuplicates = Array.from(counts.values()).some((c) => c > 1);
  if (!hasDuplicates) return desc;

  const formatted = Array.from(counts.entries())
    .map(([item, count]) => (count > 1 ? `${item} × ${count}` : item))
    .join(', ');

  return `${prefix}${formatted}`;
}

export default function VendorPage() {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [formError, setFormError] = useState<string | null>(null);

  /* Ledger & Payment State */
  const [ledgerVendorId, setLedgerVendorId] = useState<number | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('cash');
  const [payRemarks, setPayRemarks] = useState('');

  const { data: vendors = [], isLoading } = useVendors(search || undefined);
  const createMut = useCreateVendor();
  const updateMut = useUpdateVendor();
  const toggleMut = useToggleVendorStatus();
  const deleteMut = useDeleteVendor();

  const { data: ledgerData, isLoading: ledgerLoading } = useVendorLedger(ledgerVendorId || 0);
  const addPaymentMut = useAddVendorPayment();

  const setField = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((p) => ({ ...p, [k]: v }));

  const openAdd = () => {
    setEditing(null);
    setForm(defaultForm);
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (v: Vendor) => {
    setEditing(v);
    setForm({
      name: v.name,
      phone: v.phone,
      email: v.email ?? '',
      address: v.address ?? '',
      type: v.type,
      vatNo: v.vatNo ?? '',
      status: v.status,
    });
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim()) { setFormError('Name is required.'); return; }
    if (!form.phone.trim()) { setFormError('Phone is required.'); return; }
    const payload: CreateVendorPayload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      type: form.type,
      vatNo: form.vatNo.trim() || undefined,
      status: form.status,
    };
    try {
      if (editing) await updateMut.mutateAsync({ id: editing.id, payload });
      else await createMut.mutateAsync(payload);
      closeModal();
    } catch (err: any) {
      setFormError(err?.response?.data?.message ?? 'Something went wrong.');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this vendor?')) deleteMut.mutate(id);
  };

  const handleVendorPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ledgerVendorId || !payAmount || Number(payAmount) <= 0) return;
    await addPaymentMut.mutateAsync({
      id: ledgerVendorId,
      payload: {
        amount: Number(payAmount),
        paymentMode: payMode,
        remarks: payRemarks,
      },
    });
    setPayAmount('');
    setPayRemarks('');
    setShowPaymentModal(false);
  };

  const list = Array.isArray(vendors) ? vendors : (vendors as any)?.data ?? [];

  return (
    <div className="admin-page" style={{ padding: '1.5rem', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text-primary, #0F172A)', margin: 0 }}>
            Vendors &amp; Suppliers (VAT Registered)
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
            {list.length} vendor{list.length !== 1 ? 's' : ''} registered · Manage accounts payable and VAT numbers
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <input
              placeholder="Search vendors or VAT No…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-form-input"
              style={{ width: 240, padding: '8px 12px' }}
            />
          </div>
          <button onClick={openAdd} className="admin-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Store size={15} /> Add Vendor
          </button>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          {isLoading ? (
            <div className="admin-loading-wrap"><div className="admin-spinner" /></div>
          ) : list.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              {search ? 'No vendors match your search.' : 'No vendors found. Add your first vendor.'}
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 780 }}>
              <thead>
                <tr>
                  {['ID', 'Vendor / Supplier', 'Contact', 'Type', 'VAT Registration No', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="admin-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((v: Vendor, i: number) => (
                  <tr key={v.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{ width: '2.2rem', height: '2.2rem', borderRadius: 8, background: '#4F46E5', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                          {v.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{v.name}</div>
                          {v.address && (
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                              <MapPin size={10} />{v.address}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Phone size={10} />{v.phone}</span>
                        {v.email && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--color-text-subtle)' }}><Mail size={10} />{v.email}</span>}
                      </div>
                    </td>
                    <td className="admin-td"><span style={typeStyle(v.type)}>{v.type}</span></td>
                    <td className="admin-td">
                      {v.vatNo ? (
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#4F46E5', background: '#EEF2FF', padding: '2px 8px', borderRadius: 6 }}>
                          {v.vatNo}
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: 'var(--color-text-subtle)' }}>Not VAT Reg.</span>
                      )}
                    </td>
                    <td className="admin-td">
                      <button onClick={() => toggleMut.mutate(v.id)} className={v.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}>
                        ● {v.status}
                      </button>
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button onClick={() => setLedgerVendorId(v.id)} className="admin-edit-btn" style={{ background: '#EEF2FF', color: '#4F46E5', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <FileText size={11} /> Ledger
                        </button>
                        <button onClick={() => openEdit(v)} className="admin-edit-btn">
                          <Pencil size={11} style={{ display: 'inline' }} /> Edit
                        </button>
                        <button onClick={() => handleDelete(v.id)} className="admin-delete-btn">
                          <Trash2 size={11} style={{ display: 'inline' }} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="admin-overlay" style={{ zIndex: 9999 }} onClick={closeModal}>
          <div className="admin-modal modal-box" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">{editing ? 'Edit Vendor' : 'Add Vendor'}</h2>
                <p className="admin-modal-sub">Supplier details and UK VAT registration number</p>
              </div>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Company / Vendor Name<Asterisk /></label>
                <input className="admin-form-input" value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Decora Surfaces Ltd" autoFocus />
              </div>
              <div className="admin-field">
                <label className="admin-label">Phone<Asterisk /></label>
                <input className="admin-form-input" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="+44 20 7946 0192" />
              </div>
              <div className="admin-field">
                <label className="admin-label">Email</label>
                <input className="admin-form-input" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="accounts@supplier.co.uk" />
              </div>
              <div className="admin-field">
                <label className="admin-label">Address</label>
                <input className="admin-form-input" value={form.address} onChange={(e) => setField('address', e.target.value)} placeholder="Full business address" />
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Type</label>
                  <select className="admin-form-input" value={form.type} onChange={(e) => setField('type', e.target.value as VendorType)}>
                    {VENDOR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="admin-field">
                  <label className="admin-label">Status</label>
                  <select className="admin-form-input" value={form.status} onChange={(e) => setField('status', e.target.value as any)}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="admin-field">
                <label className="admin-label">UK VAT Registration Number</label>
                <input
                  className="admin-form-input"
                  value={form.vatNo}
                  onChange={(e) => setField('vatNo', e.target.value.toUpperCase())}
                  placeholder="e.g. GB 123 4567 89"
                  maxLength={20}
                />
                <span style={{ fontSize: 10, color: 'var(--color-text-subtle)' }}>Enter supplier's official VAT registration number for input tax claims</span>
              </div>
              {formError && <p style={{ color: 'var(--color-danger)', fontSize: 12, marginTop: 4 }}>{formError}</p>}
              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" disabled={createMut.isPending || updateMut.isPending} className="admin-btn-primary">
                  {createMut.isPending || updateMut.isPending ? 'Saving…' : editing ? 'Update Vendor' : 'Save Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor Ledger Statement Modal */}
      {ledgerVendorId && (
        <div className="admin-overlay" style={{ zIndex: 9999 }} onClick={() => setLedgerVendorId(null)}>
          <div className="admin-modal modal-box" style={{ maxWidth: 850, width: '92%' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header" style={{ paddingBottom: 16, borderBottom: '1px solid var(--color-border)' }}>
              <div>
                <h2 className="admin-modal-title">Vendor Accounts Payable Ledger</h2>
                <p className="admin-modal-sub">
                  {ledgerData?.vendor?.name || 'Vendor'} · {ledgerData?.vendor?.phone || 'N/A'}
                </p>
              </div>
              <button onClick={() => setLedgerVendorId(null)} className="admin-close-btn">✕</button>
            </div>

            {ledgerLoading ? (
              <div className="admin-loading-wrap" style={{ height: 250 }}><div className="admin-spinner" /></div>
            ) : (
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Summary Stat Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  <div style={{ background: 'var(--color-bg-muted)', padding: 14, borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Total Purchases (Gross)</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--color-text-primary)', marginTop: 4 }}>
                      £{(ledgerData?.summary?.totalPurchases || 0).toFixed(2)}
                    </div>
                  </div>
                  <div style={{ background: 'var(--color-success-bg, #DCFCE7)', padding: 14, borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-success-text, #166534)', textTransform: 'uppercase' }}>Total Paid to Supplier</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--color-success-text, #166534)', marginTop: 4 }}>
                      £{(ledgerData?.summary?.totalPaid || 0).toFixed(2)}
                    </div>
                  </div>
                  <div style={{ background: (ledgerData?.summary?.balance || 0) > 0 ? 'var(--color-warning-bg, #FEF3C7)' : 'var(--color-bg-muted)', padding: 14, borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: (ledgerData?.summary?.balance || 0) > 0 ? '#92400E' : 'var(--color-text-subtle)', textTransform: 'uppercase' }}>
                      Net Payable Balance
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: (ledgerData?.summary?.balance || 0) > 0 ? '#92400E' : 'var(--color-text-primary)', marginTop: 4 }}>
                      £{(ledgerData?.summary?.balance || 0).toFixed(2)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, margin: 0 }}>Itemized Purchase Ledger (with VAT)</h3>
                  <button
                    type="button"
                    className="admin-btn-primary"
                    style={{ padding: '6px 14px', fontSize: 12 }}
                    onClick={() => setShowPaymentModal(true)}
                  >
                    + Record Supplier Payment
                  </button>
                </div>

                {/* Ledger Table */}
                <div className="admin-table-card" style={{ padding: 0, boxShadow: 'none', border: '1px solid var(--color-border)' }}>
                  <div className="table-wrap">
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr>
                          <th className="admin-th">Date</th>
                          <th className="admin-th">Description (VAT Details)</th>
                          <th className="admin-th" style={{ textAlign: 'right' }}>Credit (We Owe)</th>
                          <th className="admin-th" style={{ textAlign: 'right' }}>Debit (Paid)</th>
                          <th className="admin-th" style={{ textAlign: 'right' }}>Running Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!ledgerData?.ledger || ledgerData.ledger.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="admin-td" style={{ textAlign: 'center', color: 'var(--color-text-subtle)', padding: 24 }}>
                              No ledger transactions found for this vendor.
                            </td>
                          </tr>
                        ) : (
                          ledgerData.ledger.map((row: any, idx: number) => (
                            <tr key={row.id || idx} className={`table-row ${idx % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                              <td className="admin-td" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                                {new Date(row.date).toLocaleDateString()}
                              </td>
                              <td className="admin-td" style={{ fontWeight: 600, fontSize: 12 }}>
                                {formatLedgerDescription(row.description)}
                              </td>
                              <td className="admin-td" style={{ textAlign: 'right', color: row.credit > 0 ? '#D97706' : 'inherit' }}>
                                {row.credit > 0 ? `£${row.credit.toFixed(2)}` : '—'}
                              </td>
                              <td className="admin-td" style={{ textAlign: 'right', color: row.debit > 0 ? 'var(--color-success-text)' : 'inherit', fontWeight: row.debit > 0 ? 700 : 400 }}>
                                {row.debit > 0 ? `£${row.debit.toFixed(2)}` : '—'}
                              </td>
                              <td className="admin-td" style={{ textAlign: 'right', fontWeight: 800 }}>
                                £{row.runningBalance.toFixed(2)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="admin-modal-footer" style={{ borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
              <button type="button" onClick={() => setLedgerVendorId(null)} className="admin-btn-cancel" style={{ width: '100%' }}>
                Close Statement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Vendor Payment Modal */}
      {showPaymentModal && (
        <div className="admin-overlay" style={{ zIndex: 10000 }}>
          <div className="admin-modal modal-box" style={{ maxWidth: 440 }}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">Record Payment to Supplier</h2>
              <button onClick={() => setShowPaymentModal(false)} className="admin-close-btn">✕</button>
            </div>

            <form onSubmit={handleVendorPayment}>
              <div className="admin-field">
                <label className="admin-label">Amount Paid (£)<Asterisk /></label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="admin-form-input"
                  placeholder="0.00"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="admin-field">
                <label className="admin-label">Payment Mode</label>
                <select className="admin-form-input" value={payMode} onChange={(e) => setPayMode(e.target.value)}>
                  <option value="bank">Bank Transfer / BACS</option>
                  <option value="cash">Cash</option>
                  <option value="upi">Online / Card</option>
                  <option value="credit">Credit / Cheque</option>
                </select>
              </div>

              <div className="admin-field">
                <label className="admin-label">Transaction Reference</label>
                <input
                  type="text"
                  className="admin-form-input"
                  placeholder="e.g. BACS Ref #99281"
                  value={payRemarks}
                  onChange={(e) => setPayRemarks(e.target.value)}
                />
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={() => setShowPaymentModal(false)} className="admin-btn-cancel">Cancel</button>
                <button type="submit" disabled={addPaymentMut.isPending} className="admin-btn-primary">
                  {addPaymentMut.isPending ? 'Processing...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
