import { useState } from 'react';
import { Users, Plus, Search, Pencil, Trash2, Phone, Mail, MapPin, ShoppingBag, FileText, DollarSign, CreditCard } from 'lucide-react';
import { useCustomers, useCreateCustomer, useUpdateCustomer, useToggleCustomerStatus, useDeleteCustomer, useCustomerLedger, useAddCustomerPayment } from './customer.hooks';
import { Customer, CreateCustomerPayload } from './customer.api';

interface FormState { name: string; phone: string; email: string; address: string; status: 'active' | 'inactive'; }
const defaultForm: FormState = { name: '', phone: '', email: '', address: '', status: 'active' };
const Asterisk = () => <span style={{ color: 'var(--cust-primary)', marginLeft: 3, fontWeight: 700 }}>*</span>;

export function formatLedgerDescription(desc: string): string {
  if (!desc) return '';
  const colonIdx = desc.indexOf(': ');
  if (colonIdx === -1) return desc;

  const prefix = desc.slice(0, colonIdx + 2);
  const itemsStr = desc.slice(colonIdx + 2);
  if (!itemsStr) return desc;

  const items = itemsStr.split(', ').map(s => s.trim()).filter(Boolean);
  if (items.length <= 1) return desc;

  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) || 0) + 1);
  }

  const hasDuplicates = Array.from(counts.values()).some(c => c > 1);
  if (!hasDuplicates) return desc;

  const formatted = Array.from(counts.entries())
    .map(([item, count]) => (count > 1 ? `${item} × ${count}` : item))
    .join(', ');

  return `${prefix}${formatted}`;
}

export default function CustomerPage() {
  const [search, setSearch]       = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState<Customer | null>(null);
  const [form, setForm]           = useState<FormState>(defaultForm);
  const [formError, setFormError] = useState<string | null>(null);

  /* Ledger & Payment State */
  const [ledgerCustomerId, setLedgerCustomerId] = useState<number | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payAmount, setPayAmount]   = useState('');
  const [payMode, setPayMode]     = useState('cash');
  const [payRemarks, setPayRemarks] = useState('');

  const { data = [], isLoading }  = useCustomers(search || undefined);
  const createMut  = useCreateCustomer();
  const updateMut  = useUpdateCustomer();
  const toggleMut  = useToggleCustomerStatus();
  const deleteMut  = useDeleteCustomer();

  const { data: ledgerData, isLoading: ledgerLoading } = useCustomerLedger(ledgerCustomerId || 0);
  const addPaymentMut = useAddCustomerPayment();

  const list: Customer[] = Array.isArray(data) ? data : (data as any)?.data ?? [];

  const setField = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(p => ({ ...p, [k]: v }));

  const openAdd  = () => { setEditing(null); setForm(defaultForm); setFormError(null); setShowModal(true); };
  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone ?? '', email: c.email ?? '', address: c.address ?? '', status: c.status ?? 'active' });
    setFormError(null); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditing(null); setFormError(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(null);
    if (!form.name.trim()) { setFormError('Name is required.'); return; }
    const payload: CreateCustomerPayload = {
      name: form.name.trim(), phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      status: form.status,
    };
    try {
      if (editing) await updateMut.mutateAsync({ id: editing.id, payload });
      else         await createMut.mutateAsync(payload);
      closeModal();
    } catch (e: any) { setFormError(e?.response?.data?.message ?? 'Something went wrong.'); }
  };

  const handleCollectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ledgerCustomerId || !payAmount || Number(payAmount) <= 0) return;
    await addPaymentMut.mutateAsync({
      id: ledgerCustomerId,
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

  return (
    <>
      <style>{`
        .cp { padding: 1.5rem; background: var(--color-bg); min-height: 100vh; }
        @media(min-width:640px){ .cp { padding: 2rem 2.5rem; } }
        .cp-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.75rem; gap: 1rem; flex-wrap: wrap; }
        .cp-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem; margin-bottom: 1.5rem; }
        .cp-stat { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--stat-card-radius); padding: var(--stat-card-padding); }
        .cp-stat-val { font-size: var(--stat-value-size); font-weight: 700; color: var(--color-text-primary); }
        .cp-stat-lbl { font-size: var(--stat-label-size); color: var(--color-text-subtle); text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; margin-top: 0.2rem; }
        .cp-toolbar { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; }
        .cp-search-wrap { position: relative; }
        .cp-search-icon { position: absolute; left: 0.65rem; top: 50%; transform: translateY(-50%); color: var(--color-text-subtle); pointer-events: none; }
        .cp-search { padding: 0.55rem 0.9rem 0.55rem 2.1rem; border: 1.5px solid var(--input-border); border-radius: var(--radius-md); font-size: var(--text-sm); color: var(--color-text-primary); background: var(--input-bg); font-family: var(--font-sans); outline: none; width: 220px; }
        .cp-search:focus { border-color: var(--input-border-focus); box-shadow: 0 0 0 3px var(--input-ring-focus); }
        .cp-wrap { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow-x: auto; }
        .cp-wrap table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 700px; }
        .cp-wrap thead th { padding: 0.75rem 1.1rem; text-align: left; font-size: var(--text-2xs); font-weight: 700; color: var(--table-head-text); letter-spacing: 0.07em; text-transform: uppercase; background: var(--table-head-bg); border-bottom: 1px solid var(--color-border); white-space: nowrap; }
        .cp-wrap tbody tr { transition: background var(--duration-fast); }
        .cp-wrap tbody tr:hover { background: var(--table-row-hover); }
        .cp-wrap tbody tr:last-child td { border-bottom: none; }
        .cp-wrap tbody td { padding: 0.9rem 1.1rem; font-size: var(--text-body); color: var(--color-text-primary); vertical-align: middle; border-bottom: 1px solid var(--color-border); }
        .cp-info { display: flex; flex-direction: column; gap: 0.2rem; }
        .cp-info-row { display: inline-flex; align-items: center; gap: 4px; font-size: var(--chip-font-size); color: var(--color-text-muted); }
        .cp-modal { background: var(--color-surface); border-radius: var(--radius-xl); padding: 1.75rem; width: calc(100% - 2rem); max-width: 28rem; border: 1px solid var(--color-border); box-shadow: var(--shadow-lg); max-height: 90vh; overflow-y: auto; }
        .cp-label { display: flex; align-items: center; font-size: var(--text-sm); font-weight: 600; color: var(--color-text-muted); margin-bottom: 0.4rem; }
      `}</style>

      <div className="cp">
        {/* Header */}
        <div className="cp-header">
          <div>
            <h1 style={{ fontSize: 'var(--page-title-size)', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={22} /> Customers
            </h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', margin: '0.25rem 0 0' }}>{list.length} customer{list.length !== 1 ? 's' : ''} registered</p>
          </div>
          <div className="cp-toolbar">
            <div className="cp-search-wrap">
              <Search size={14} className="cp-search-icon" />
              <input className="cp-search" placeholder="Search customers…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button onClick={openAdd} className="admin-btn-primary"><Plus size={15} /> Add Customer</button>
          </div>
        </div>

        {/* Stats */}
        <div className="cp-stats">
          <div className="cp-stat">
            <div className="cp-stat-val">{list.length}</div>
            <div className="cp-stat-lbl" style={{ color: 'var(--cust-primary)' }}>Total</div>
          </div>
          <div className="cp-stat">
            <div className="cp-stat-val">{list.filter((c: Customer) => c.status === 'active').length}</div>
            <div className="cp-stat-lbl" style={{ color: 'var(--color-success-text)' }}>Active</div>
          </div>
          <div className="cp-stat">
            <div className="cp-stat-val">{list.reduce((a: number, c: Customer) => a + (c._count?.sales ?? 0), 0)}</div>
            <div className="cp-stat-lbl" style={{ color: 'var(--color-purple-text)' }}>Total Orders</div>
          </div>
        </div>

        {/* Table */}
        <div className="cp-wrap">
          {isLoading ? (
            <div className="admin-empty-cell"><div className="admin-spinner" style={{ margin: '0 auto' }} /></div>
          ) : list.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 'var(--text-body)' }}>
              {search ? 'No customers match your search.' : 'No customers yet. Add your first customer.'}
            </div>
          ) : (
            <table>
              <thead><tr>{['ID','Customer','Contact','Orders','Status','Actions'].map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {list.map((c: Customer, i: number) => (
                  <tr key={c.id} style={{ background: i % 2 === 0 ? 'var(--table-row-even)' : 'var(--table-row-odd)' }}>
                    <td><span className="admin-id-badge">#{i + 1}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{ width:'2.2rem', height:'2.2rem', borderRadius:'50%', background:`hsl(${(c.name.charCodeAt(0)*61)%360},55%,52%)`, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'var(--text-sm)', flexShrink:0 }}>
                          {c.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{c.name}</div>
                          {c.address && <div className="cp-info-row"><MapPin size={10} />{c.address}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="cp-info">
                        {c.phone && <span className="cp-info-row"><Phone size={10} />{c.phone}</span>}
                        {c.email && <span className="cp-info-row"><Mail size={10} />{c.email}</span>}
                      </div>
                    </td>
                    <td>
                      <span style={{ background:'var(--cust-stat-orders-bg)', color:'var(--cust-stat-orders-color)', borderRadius:'var(--radius-pill)', padding:'0.2rem 0.65rem', fontSize:'var(--chip-font-size)', fontWeight:600, display:'inline-flex', alignItems:'center', gap:4 }}>
                        <ShoppingBag size={10} /> {c._count?.sales ?? 0}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => toggleMut.mutate(c.id)} className={(c.status ?? 'active') === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}>
                        ● {c.status ?? 'active'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button onClick={() => setLedgerCustomerId(c.id)} className="admin-edit-btn" style={{ background: 'var(--color-primary-pale, #EEF2FF)', color: 'var(--color-primary)' }}>
                          <FileText size={11} /> Ledger
                        </button>
                        <button onClick={() => openEdit(c)} className="admin-edit-btn"><Pencil size={11} />Edit</button>
                        <button onClick={() => deleteMut.mutate(c.id)} className="admin-delete-btn"><Trash2 size={11} />Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Create/Edit Modal */}
        {showModal && (
          <div style={{ position:'fixed', inset:0, background:'var(--modal-overlay)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'1rem' }} onClick={closeModal}>
            <div className="cp-modal" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h2 className="admin-modal-title">{editing ? 'Edit Customer' : 'Add Customer'}</h2>
                  <p className="admin-modal-sub">{editing ? 'Update customer details' : 'Register a new customer'}</p>
                </div>
                <button onClick={closeModal} className="admin-close-btn">✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="admin-field">
                  <label className="cp-label">Name<Asterisk /></label>
                  <input className="admin-form-input" value={form.name} onChange={e => setField('name', e.target.value)} placeholder="Customer name" autoFocus />
                </div>
                <div className="admin-field">
                  <label className="cp-label">Phone</label>
                  <input className="admin-form-input" value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="+91 98765 43210" />
                </div>
                <div className="admin-field">
                  <label className="cp-label">Email</label>
                  <input className="admin-form-input" type="email" value={form.email} onChange={e => setField('email', e.target.value)} placeholder="customer@example.com" />
                </div>
                <div className="admin-field">
                  <label className="cp-label">Address</label>
                  <input className="admin-form-input" value={form.address} onChange={e => setField('address', e.target.value)} placeholder="Full address" />
                </div>
                <div className="admin-field">
                  <label className="cp-label">Status</label>
                  <select className="admin-form-input" value={form.status} onChange={e => setField('status', e.target.value as any)}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                {formError && <p style={{ color:'var(--color-danger)', fontSize:'var(--text-xs)', marginTop:'0.25rem' }}>{formError}</p>}
                <div className="admin-modal-footer">
                  <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                  <button type="submit" disabled={createMut.isPending || updateMut.isPending} className="admin-btn-primary">
                    {createMut.isPending || updateMut.isPending ? 'Saving…' : editing ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Customer Ledger Modal */}
        {ledgerCustomerId && (
          <div className="admin-overlay" style={{ zIndex: 9999 }} onClick={() => setLedgerCustomerId(null)}>
            <div className="admin-modal" style={{ maxWidth: 850, width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header" style={{ paddingBottom: 16, borderBottom: '1px solid var(--color-border)' }}>
                <div>
                  <h2 className="admin-modal-title">Customer Ledger Statement</h2>
                  <p className="admin-modal-sub">
                    {ledgerData?.customer?.name || 'Customer'} • Phone: {ledgerData?.customer?.phone || 'N/A'}
                  </p>
                </div>
                <button onClick={() => setLedgerCustomerId(null)} className="admin-close-btn">✕</button>
              </div>

              {ledgerLoading ? (
                <div className="admin-loading-wrap" style={{ height: 250 }}><div className="admin-spinner" /></div>
              ) : (
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Summary Stat Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    <div style={{ background: 'var(--color-bg-muted)', padding: 14, borderRadius: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase' }}>Total Billed</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-text-primary)', marginTop: 4 }}>
                        £{ledgerData?.summary?.totalSales?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div style={{ background: 'var(--color-success-bg, #DCFCE7)', padding: 14, borderRadius: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-success-text, #166534)', textTransform: 'uppercase' }}>Total Paid</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-success-text, #166534)', marginTop: 4 }}>
                        £{ledgerData?.summary?.totalPaid?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div style={{ background: (ledgerData?.summary?.balance || 0) > 0 ? 'var(--color-danger-bg, #FEE2E2)' : 'var(--color-bg-muted)', padding: 14, borderRadius: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: (ledgerData?.summary?.balance || 0) > 0 ? 'var(--color-danger-text, #991B1B)' : 'var(--color-text-subtle)', textTransform: 'uppercase' }}>
                        Outstanding Due
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: (ledgerData?.summary?.balance || 0) > 0 ? 'var(--color-danger-text, #991B1B)' : 'var(--color-text-primary)', marginTop: 4 }}>
                        £{ledgerData?.summary?.balance?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, margin: 0 }}>Transaction History</h3>
                    <button
                      type="button"
                      className="admin-btn-primary"
                      style={{ padding: '6px 14px', fontSize: 'var(--text-sm)' }}
                      onClick={() => setShowPaymentModal(true)}
                    >
                      + Collect Payment
                    </button>
                  </div>

                  {/* Ledger Table */}
                  <div className="admin-table-card" style={{ padding: 0, boxShadow: 'none', border: '1px solid var(--color-border)' }}>
                    <div className="table-wrap">
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr>
                            <th className="admin-th">Date</th>
                            <th className="admin-th">Description</th>
                            <th className="admin-th" style={{ textAlign: 'right' }}>Debit (Billed)</th>
                            <th className="admin-th" style={{ textAlign: 'right' }}>Credit (Paid)</th>
                            <th className="admin-th" style={{ textAlign: 'right' }}>Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(!ledgerData?.ledger || ledgerData.ledger.length === 0) ? (
                            <tr>
                              <td colSpan={5} className="admin-td" style={{ textAlign: 'center', color: 'var(--color-text-subtle)', padding: 24 }}>
                                No ledger transactions found for this customer.
                              </td>
                            </tr>
                          ) : (
                            ledgerData.ledger.map((row: any, idx: number) => (
                              <tr key={row.id || idx} className={`table-row ${idx % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                                <td className="admin-td" style={{ fontSize: 'var(--text-xs)', whiteSpace: 'nowrap' }}>
                                  {new Date(row.date).toLocaleDateString()}
                                </td>
                                <td className="admin-td" style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                                  {formatLedgerDescription(row.description)}
                                </td>
                                <td className="admin-td" style={{ textAlign: 'right', color: row.debit > 0 ? 'var(--color-danger-text)' : 'inherit' }}>
                                  {row.debit > 0 ? `£${row.debit.toFixed(2)}` : '—'}
                                </td>
                                <td className="admin-td" style={{ textAlign: 'right', color: row.credit > 0 ? 'var(--color-success-text)' : 'inherit', fontWeight: row.credit > 0 ? 600 : 400 }}>
                                  {row.credit > 0 ? `£${row.credit.toFixed(2)}` : '—'}
                                </td>
                                <td className="admin-td" style={{ textAlign: 'right', fontWeight: 700 }}>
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
                <button type="button" onClick={() => setLedgerCustomerId(null)} className="admin-btn-cancel" style={{ width: '100%' }}>Close Ledger</button>
              </div>
            </div>
          </div>
        )}

        {/* Collect Payment Dialog Modal */}
        {showPaymentModal && (
          <div className="admin-overlay" style={{ zIndex: 10000 }}>
            <div className="admin-modal" style={{ maxWidth: 450, width: '100%' }}>
              <div className="admin-modal-header">
                <h2 className="admin-modal-title">Collect Due Payment</h2>
                <button onClick={() => setShowPaymentModal(false)} className="admin-close-btn">✕</button>
              </div>

              <form onSubmit={handleCollectPayment}>
                <div className="admin-field">
                  <label className="admin-label">Amount (£)<Asterisk /></label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="admin-form-input"
                    placeholder="Enter amount collected"
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label className="admin-label">Payment Mode</label>
                  <select className="admin-form-input" value={payMode} onChange={e => setPayMode(e.target.value)}>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI / Online</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="credit">Credit / Cheque</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label className="admin-label">Remarks / Note</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. Received via GPay"
                    value={payRemarks}
                    onChange={e => setPayRemarks(e.target.value)}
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
    </>
  );
}