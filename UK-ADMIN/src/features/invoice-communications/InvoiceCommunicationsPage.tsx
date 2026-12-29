import React, { useState } from 'react';
import { Mail, MessageCircle, Smartphone, Plus, Trash2, Send, ChevronDown } from 'lucide-react';
import {
  useInvoiceCommunications,
  useCreateInvoiceCommunication,
  useDeleteInvoiceCommunication,
} from './invoiceCommunications.hooks';
import {
  CommunicationChannel,
  CommunicationStatus,
  CreateInvoiceCommunicationDto,
  InvoiceCommunication,
} from './invoiceCommunications.api';
import { useInvoices } from '../invoices/invoice.hooks'; // adjust path if needed

const CHANNELS: CommunicationChannel[] = ['EMAIL', 'WHATSAPP', 'SMS'];

const EMPTY: CreateInvoiceCommunicationDto = {
  invoiceId: 0,
  channel: 'EMAIL',
  recipient: '',
  responseMessage: '',
  status: 'PENDING',
};

const channelIcon = (channel: CommunicationChannel) => {
  const icons: Record<CommunicationChannel, React.ReactNode> = {
    EMAIL:    <><Mail size={13} style={{ marginRight: 4 }} />Email</>,
    WHATSAPP: <><MessageCircle size={13} style={{ marginRight: 4 }} />WhatsApp</>,
    SMS:      <><Smartphone size={13} style={{ marginRight: 4 }} />SMS</>,
  };
  return icons[channel] ?? channel;
};

const statusStyle = (status: CommunicationStatus): React.CSSProperties => {
  const map: Record<CommunicationStatus, React.CSSProperties> = {
    SENT:    { background: 'var(--color-success-bg)', color: 'var(--color-success-text)' },
    PENDING: { background: 'var(--color-warning-bg)', color: 'var(--color-warning-text)' },
    FAILED:  { background: 'var(--color-danger-bg)', color: 'var(--color-danger-text)' },
  };
  return {
    ...(map[status] || map.PENDING),
    display: 'inline-block',
    borderRadius: 'var(--radius-pill)',
    padding: '0.22rem 0.7rem',
    fontSize: 'var(--chip-font-size)',
    fontWeight: 700,
    whiteSpace: 'nowrap',
  };
};

const recipientPlaceholder = (channel: CommunicationChannel): string => {
  if (channel === 'EMAIL') return 'email@example.com';
  return '+91XXXXXXXXXX';
};

// ─── Invoice Searchable Dropdown ─────────────────────────────────────────────

interface Invoice {
  id: number;
  invoiceNumber: string;
  customer?: { name?: string };
  grandTotal?: number;
  status?: string;
}

interface InvoiceDropdownProps {
  value: number;
  onChange: (id: number) => void;
  invoices: Invoice[];
  isLoading: boolean;
}

const InvoiceDropdown: React.FC<InvoiceDropdownProps> = ({ value, onChange, invoices, isLoading }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  const filtered = invoices.filter(inv =>
    inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    inv.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
    String(inv.id).includes(search)
  );

  const selected = invoices.find(inv => inv.id === value);

  const handleSelect = (inv: Invoice) => {
    onChange(inv.id);
    setOpen(false);
    setSearch('');
  };

  // Close on outside click
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.invoice-dropdown-wrap')) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  React.useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  return (
    <div className="invoice-dropdown-wrap" style={{ position: 'relative' }}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="admin-form-input"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          textAlign: 'left',
          background: 'var(--color-input-bg, #fff)',
        }}
      >
        {isLoading ? (
          <span style={{ color: 'var(--color-text-subtle)' }}>Loading invoices…</span>
        ) : selected ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{selected.invoiceNumber}</span>
            {selected.customer?.name && (
              <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>
                · {selected.customer.name}
              </span>
            )}
          </span>
        ) : (
          <span style={{ color: 'var(--color-text-subtle)' }}>Select an invoice…</span>
        )}
        <ChevronDown
          size={15}
          style={{
            color: 'var(--color-text-muted)',
            flexShrink: 0,
            transition: 'transform 0.2s',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>

      {/* Dropdown panel */}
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
          {/* Search input */}
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-border)' }}>
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by invoice no. or customer…"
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

          {/* Options list */}
          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: '4px 0',
              maxHeight: 240,
              overflowY: 'auto',
            }}
          >
            {filtered.length === 0 ? (
              <li style={{ padding: '12px 14px', color: 'var(--color-text-subtle)', fontSize: 'var(--text-sm)' }}>
                No invoices found.
              </li>
            ) : filtered.map(inv => (
              <li
                key={inv.id}
                onClick={() => handleSelect(inv)}
                style={{
                  padding: '9px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  background: inv.id === value ? 'var(--color-primary-pale, #EEF2FF)' : 'transparent',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => {
                  if (inv.id !== value)
                    (e.currentTarget as HTMLElement).style.background = 'var(--color-hover-bg, #F5F5F5)';
                }}
                onMouseLeave={e => {
                  if (inv.id !== value)
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text)' }}>
                    {inv.invoiceNumber}
                  </span>
                  {inv.customer?.name && (
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      {inv.customer.name}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  {inv.grandTotal != null && (
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      £{Number(inv.grandTotal).toLocaleString('en-GB')}
                    </span>
                  )}
                  {inv.status && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: 'var(--radius-pill)',
                        background: inv.status === 'PAID'
                          ? 'var(--color-success-bg)'
                          : inv.status === 'DRAFT'
                          ? 'var(--color-warning-bg)'
                          : 'var(--color-neutral-bg, #F3F4F6)',
                        color: inv.status === 'PAID'
                          ? 'var(--color-success-text)'
                          : inv.status === 'DRAFT'
                          ? 'var(--color-warning-text)'
                          : 'var(--color-text-muted)',
                      }}
                    >
                      {inv.status}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export const InvoiceCommunicationsPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<CreateInvoiceCommunicationDto>(EMPTY);

  const { data, isLoading } = useInvoiceCommunications();
  const { data: invoicesData, isLoading: invoicesLoading } = useInvoices();
  const createMut = useCreateInvoiceCommunication();
  const deleteMut = useDeleteInvoiceCommunication();

  const items: InvoiceCommunication[] = Array.isArray(data)
    ? data
    : (data?.data || []);

  // Normalise invoices response — adjust based on your API shape
  const invoices: Invoice[] = Array.isArray(invoicesData)
    ? invoicesData
    : (invoicesData?.data || []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.invoiceId) return;
    await createMut.mutateAsync(form);
    setIsModalOpen(false);
    setForm(EMPTY);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this communication record?')) {
      await deleteMut.mutateAsync(id);
    }
  };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Invoice Communications</h1>
          <p className="admin-page-subtitle">{items.length} record{items.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={16} /> Log Communication
        </button>
      </div>

      {/* Table */}
      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 750 }}>
            <thead>
              <tr>
                {['ID', 'Invoice', 'Channel', 'Recipient', 'Response', 'Status', 'Sent At', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="admin-empty-cell">
                    <div className="admin-empty-icon"><Send size={36} /></div>
                    <div className="admin-empty-text">No communications found.</div>
                  </td>
                </tr>
              ) : items.map((item, i) => (
                <tr key={item.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td" style={{ fontWeight: 600 }}>
                    {item.invoice?.invoiceNumber || `#${item.invoiceId}`}
                  </td>
                  <td className="admin-td">
                    <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                      {channelIcon(item.channel)}
                    </span>
                  </td>
                  <td className="admin-td">
                    {item.recipient || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}
                  </td>
                  <td className="admin-td" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.responseMessage || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}
                  </td>
                  <td className="admin-td">
                    <span style={statusStyle(item.status)}>{item.status}</span>
                  </td>
                  <td className="admin-td" style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>
                    {item.sentAt ? new Date(item.sentAt).toLocaleString() : '—'}
                  </td>
                  <td className="admin-td">
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="admin-delete-btn"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Trash2 size={11} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 460 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">Log Communication</h2>
                <p className="admin-modal-sub">Record an invoice communication (Email / WhatsApp / SMS)</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>

              {/* Invoice dropdown */}
              <div className="admin-field">
                <label className="admin-label">
                  Invoice <span className="admin-required">*</span>
                </label>
                <InvoiceDropdown
                  value={form.invoiceId}
                  onChange={id => setForm({ ...form, invoiceId: id })}
                  invoices={invoices}
                  isLoading={invoicesLoading}
                />
                {!form.invoiceId && (
                  <p style={{ marginTop: 4, fontSize: 'var(--text-xs)', color: 'var(--color-text-subtle)' }}>
                    Search by invoice number or customer name
                  </p>
                )}
              </div>

              <div className="admin-field">
                <label className="admin-label">Channel <span className="admin-required">*</span></label>
                <select
                  value={form.channel}
                  onChange={e => setForm({ ...form, channel: e.target.value as CommunicationChannel })}
                  className="admin-form-input"
                >
                  {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="admin-field">
                <label className="admin-label">Recipient</label>
                <input
                  type="text"
                  value={form.recipient || ''}
                  onChange={e => setForm({ ...form, recipient: e.target.value })}
                  className="admin-form-input"
                  placeholder={recipientPlaceholder(form.channel)}
                />
              </div>

              <div className="admin-field">
                <label className="admin-label">Status</label>
                <select
                  value={form.status || 'PENDING'}
                  onChange={e => setForm({ ...form, status: e.target.value as CommunicationStatus })}
                  className="admin-form-input"
                >
                  {(['PENDING', 'SENT', 'FAILED'] as CommunicationStatus[]).map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label className="admin-label">Response Message</label>
                <textarea
                  value={form.responseMessage || ''}
                  onChange={e => setForm({ ...form, responseMessage: e.target.value })}
                  className="admin-form-input"
                  rows={3}
                  placeholder="Optional response or notes..."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="admin-btn-cancel">
                  Cancel
                </button>
                <button type="submit" disabled={createMut.isPending || !form.invoiceId} className="admin-btn-primary">
                  {createMut.isPending ? 'Saving...' : 'Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceCommunicationsPage;