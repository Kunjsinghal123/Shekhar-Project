import React, { useState, useRef, useEffect } from 'react';
import { StickyNote, Plus, Trash2, ChevronDown } from 'lucide-react';
import { useCustomerNotes, useCreateCustomerNote, useDeleteCustomerNote } from './customerNotes.hooks';
import { CreateCustomerNoteDto } from './customerNotes.api';
import { useCustomers } from '../customers/customer.hooks';

const EMPTY: CreateCustomerNoteDto = { customerId: 0, note: '' };

// ─── Searchable Dropdown ──────────────────────────────────────────────────────

interface DropdownOption {
  value: number | string;
  label: string;
  sub?: string;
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

  const selected = options.find(o => String(o.value) === String(value));

  const filtered = options.filter(o =>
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
        onClick={() => setOpen(o => !o)}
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
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 600 }}>{selected.label}</span>
              {selected.sub && (
                <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>
                  · {selected.sub}
                </span>
              )}
            </span>
          ) : (
            <span style={{ color: 'var(--color-text-subtle)' }}>{placeholder}</span>
          )}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {clearable && selected && (
            <span
              onClick={e => { e.stopPropagation(); onClear?.(); }}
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
              onChange={e => setSearch(e.target.value)}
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
            ) : filtered.map(opt => {
              const isActive = String(opt.value) === String(value);
              return (
                <li
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setOpen(false); setSearch(''); }}
                  style={{
                    padding: '8px 14px',
                    cursor: 'pointer',
                    background: isActive ? 'var(--color-primary-pale, #EEF2FF)' : 'transparent',
                    transition: 'background 0.12s',
                  }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'var(--color-hover-bg, #F5F5F5)'; }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text)' }}>
                    {opt.label}
                  </div>
                  {opt.sub && (
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 1 }}>
                      {opt.sub}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export const CustomerNotesPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<CreateCustomerNoteDto>(EMPTY);
  const [filterCustomerId, setFilterCustomerId] = useState<number | undefined>();

  const { data, isLoading }                      = useCustomerNotes(filterCustomerId);
  const { data: customersData, isLoading: customersLoading } = useCustomers();
  const createMut = useCreateCustomerNote();
  const deleteMut = useDeleteCustomerNote();

  const items = data?.data || data || [];

  // Build customer options
  const customerList: any[] = Array.isArray(customersData)
    ? customersData
    : Array.isArray((customersData as any)?.data) ? (customersData as any).data : [];

  const customerOptions: DropdownOption[] = customerList.map((c: any) => ({
    value: c.id,
    label: c.name,
    sub: c.phone || c.email || `#${c.id}`,
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerId || !form.note.trim()) return;
    await createMut.mutateAsync(form);
    setIsModalOpen(false);
    setForm(EMPTY);
  };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Customer Notes</h1>
          <p className="admin-page-subtitle">{items.length} note{items.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* ✅ Filter by customer — dropdown instead of raw ID input */}
          <div style={{ minWidth: 220 }}>
            <SearchDropdown
              value={filterCustomerId ?? null}
              onChange={val => setFilterCustomerId(Number(val))}
              options={customerOptions}
              placeholder="Filter by customer…"
              isLoading={customersLoading}
              searchPlaceholder="Search customer…"
              clearable
              onClear={() => setFilterCustomerId(undefined)}
            />
          </div>
          <button onClick={() => setIsModalOpen(true)} className="admin-btn-primary">
            <Plus size={16} /> Add Note
          </button>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
            <thead>
              <tr>
                {['ID', 'Customer', 'Note', 'Created At', 'Actions'].map(h => (
                  <th key={h} className="admin-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="admin-empty-cell">
                    <div className="admin-empty-icon"><StickyNote size={36} /></div>
                    <div className="admin-empty-text">No customer notes found.</div>
                  </td>
                </tr>
              ) : (
                items.map((item: any, i: number) => (
                  <tr key={item.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                    <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                    <td className="admin-td" style={{ fontWeight: 600 }}>
                      {item.customer?.name || `Customer #${item.customerId}`}
                    </td>
                    <td className="admin-td" style={{ maxWidth: 400 }}>
                      <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{item.note}</span>
                    </td>
                    <td className="admin-td" style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)', whiteSpace: 'nowrap' }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="admin-td">
                      <button
                        onClick={() => { if (window.confirm('Delete this note?')) deleteMut.mutate(item.id); }}
                        className="admin-delete-btn"
                      >
                        <Trash2 size={11} /> Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 440 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">Add Customer Note</h2>
                <p className="admin-modal-sub">Add a note to a customer record</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>

              {/* ✅ Customer — SearchDropdown instead of raw number input */}
              <div className="admin-field">
                <label className="admin-label">Customer <span className="admin-required">*</span></label>
                <SearchDropdown
                  value={form.customerId || null}
                  onChange={val => setForm({ ...form, customerId: Number(val) })}
                  options={customerOptions}
                  placeholder="Select customer…"
                  isLoading={customersLoading}
                  searchPlaceholder="Search by name or phone…"
                />
              </div>

              <div className="admin-field">
                <label className="admin-label">Note <span className="admin-required">*</span></label>
                <textarea
                  required
                  value={form.note}
                  onChange={e => setForm({ ...form, note: e.target.value })}
                  className="admin-form-input"
                  rows={4}
                  placeholder="Write your note here..."
                  style={{ resize: 'vertical' }}
                  autoFocus
                />
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="admin-btn-cancel">Cancel</button>
                <button type="submit" disabled={createMut.isPending} className="admin-btn-primary">
                  {createMut.isPending ? 'Saving...' : 'Add Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerNotesPage;