import React, { useState, useEffect, useCallback } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { api } from '../../lib/api-client';

/* ── Types ── */
export interface State {
  id: number;
  name: string;
  code: string | null;
  status: 'active' | 'inactive';
  _count?: { districts: number };
  createdAt: string;
  updatedAt: string;
}

interface CreateStatePayload {
  name: string;
  code?: string;
  status?: 'active' | 'inactive';
}

/* ── API ── */
const stateApi = {
  getAll: async (): Promise<State[]> => {
    const res = await api.get('/states');
    return res.data?.data ?? res.data ?? [];
  },
  create: async (payload: CreateStatePayload): Promise<State> => {
    const res = await api.post('/states', payload);
    return res.data?.data ?? res.data;
  },
  update: async (id: number, payload: Partial<CreateStatePayload>): Promise<State> => {
    const res = await api.patch(`/states/${id}`, payload);
    return res.data?.data ?? res.data;
  },
  toggleStatus: async (id: number): Promise<State> => {
    const res = await api.patch(`/states/${id}/toggle-status`);
    return res.data?.data ?? res.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/states/${id}`);
  },
};

/* ── Hook ── */
function useStates() {
  const [states, setStates]     = useState<State[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  const fetchStates = useCallback(async () => {
    try { setLoading(true); setError(null); const d = await stateApi.getAll(); setStates(d); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStates(); }, [fetchStates]);

  const createState  = async (p: CreateStatePayload) => { const s = await stateApi.create(p);  setStates(prev => [s, ...prev]); return s; };
  const updateState  = async (id: number, p: Partial<CreateStatePayload>) => { const s = await stateApi.update(id, p); setStates(prev => prev.map(x => x.id === id ? s : x)); return s; };
  const toggleStatus = async (id: number) => { const s = await stateApi.toggleStatus(id); setStates(prev => prev.map(x => x.id === id ? s : x)); return s; };
  const deleteState  = async (id: number) => { await stateApi.delete(id); setStates(prev => prev.filter(x => x.id !== id)); };

  return { states, loading, error, createState, updateState, toggleStatus, deleteState, refetch: fetchStates };
}

/* ── Component ── */
interface FormState { name: string; code: string; status: 'active' | 'inactive'; }
const defaultForm: FormState = { name: '', code: '', status: 'active' };
const Asterisk = () => <span style={{ color: 'var(--sp-asterisk)', marginLeft: 3, fontWeight: 700 }}>*</span>;

export default function StatePage() {
  const { states, loading, createState, updateState, toggleStatus, deleteState } = useStates();
  const [showModal,  setShowModal]  = useState(false);
  const [editTarget, setEditTarget] = useState<State | null>(null);
  const [form,       setForm]       = useState<FormState>(defaultForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError,  setFormError]  = useState<string | null>(null);
  const [search,     setSearch]     = useState('');

  const filtered = states.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.code ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const setField = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(p => ({ ...p, [k]: v }));

  const openAdd  = () => { setEditTarget(null); setForm(defaultForm); setFormError(null); setShowModal(true); };
  const openEdit = (s: State) => { setEditTarget(s); setForm({ name: s.name, code: s.code ?? '', status: s.status }); setFormError(null); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditTarget(null); setFormError(null); };

  const handleSubmit = async () => {
    setFormError(null);
    if (!form.name.trim()) { setFormError('State name is required.'); return; }
    setSubmitting(true);
    try {
      const payload: CreateStatePayload = { name: form.name.trim(), code: form.code.trim() || undefined, status: form.status };
      if (editTarget) await updateState(editTarget.id, payload);
      else            await createState(payload);
      closeModal();
    } catch (e: any) { setFormError(e.message ?? 'Something went wrong.'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this state?')) {
      try { await deleteState(id); } catch (e: any) { alert(e.message); }
    }
  };
  const handleToggle = async (id: number) => {
    try { await toggleStatus(id); } catch (e: any) { alert(e.message); }
  };

  return (
    <>
      <style>{`
        .sp { padding: 1.5rem; background: var(--color-bg); min-height: 100vh; }
        @media(min-width:640px){ .sp { padding: 2rem 2.5rem; } }
        .sp-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.75rem; gap: 1rem; flex-wrap: wrap; }
        .sp-toolbar { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; }
        .sp-search { padding: 0.55rem 0.9rem 0.55rem 2.1rem; border: 1.5px solid var(--input-border); border-radius: var(--radius-md); font-size: var(--text-sm); color: var(--color-text-primary); background: var(--input-bg); font-family: var(--font-sans); outline: none; width: 220px; }
        .sp-search:focus { border-color: var(--input-border-focus); box-shadow: 0 0 0 3px var(--input-ring-focus); }
        .sp-search-wrap { position: relative; }
        .sp-search-icon { position: absolute; left: 0.65rem; top: 50%; transform: translateY(-50%); color: var(--color-text-subtle); pointer-events: none; }
        .sp-wrap { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow-x: auto; }
        .sp-wrap table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 620px; }
        .sp-wrap thead th { padding: 0.75rem 1.1rem; text-align: left; font-size: var(--text-2xs); font-weight: 700; color: var(--table-head-text); letter-spacing: 0.07em; text-transform: uppercase; background: var(--table-head-bg); border-bottom: 1px solid var(--color-border); white-space: nowrap; }
        .sp-wrap tbody tr { transition: background var(--duration-fast); }
        .sp-wrap tbody tr:hover { background: var(--table-row-hover); }
        .sp-wrap tbody tr:last-child td { border-bottom: none; }
        .sp-wrap tbody td { padding: 0.9rem 1.1rem; font-size: var(--text-body); color: var(--color-text-primary); vertical-align: middle; border-bottom: 1px solid var(--color-border); }
        .sp-modal { background: var(--color-surface); border-radius: var(--radius-xl); padding: 1.75rem; width: calc(100% - 2rem); max-width: 28rem; border: 1px solid var(--color-border); box-shadow: var(--sp-modal-shadow); }
        .sp-label { display: flex; align-items: center; font-size: var(--text-sm); font-weight: 600; color: var(--color-text-muted); margin-bottom: 0.4rem; }
      `}</style>

      <div className="sp">
        {/* Header */}
        <div className="sp-header">
          <div>
            <h1 style={{ fontSize: 'var(--page-title-size)', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>States</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', margin: '0.25rem 0 0' }}>
              {filtered.length} state{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="sp-toolbar">
            <div className="sp-search-wrap">
              <svg className="sp-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input className="sp-search" placeholder="Search states…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button onClick={openAdd} className="admin-btn-primary">+ Add State</button>
          </div>
        </div>

        {/* Table */}
        <div className="sp-wrap">
          {loading ? (
            <div className="admin-empty-cell"><div className="admin-spinner" style={{ margin: '0 auto' }} /></div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 'var(--text-body)' }}>
              {search ? 'No states match your search.' : 'No states found. Add your first state.'}
            </div>
          ) : (
            <table>
              <thead>
                <tr>{['ID','Name','Code','Districts','Status','Actions'].map(h => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => (
                  <tr key={s.id} style={{ background: i % 2 === 0 ? 'var(--table-row-even)' : 'var(--table-row-odd)' }}>
                    <td><span className="admin-id-badge">#{i + 1}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{ width: '2rem', height: '2rem', borderRadius: 'var(--radius-xs)', background: `hsl(${(s.name.charCodeAt(0) * 61) % 360},55%,52%)`, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 'var(--text-sm)', flexShrink: 0 }}>
                          {s.name[0].toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{s.name}</span>
                      </div>
                    </td>
                    <td>
                      {s.code
                        ? <span style={{ background: 'var(--color-primary-bg)', color: 'var(--color-primary-text)', borderRadius: 'var(--radius-pill)', padding: '0.2rem 0.65rem', fontSize: 'var(--chip-font-size)', fontWeight: 700 }}>{s.code}</span>
                        : <span style={{ color: 'var(--color-text-subtle)', fontSize: 'var(--text-xs)' }}>—</span>}
                    </td>
                    <td>
                      <span style={{ background: 'var(--color-purple-bg)', color: 'var(--color-purple-text)', borderRadius: 'var(--radius-pill)', padding: '0.2rem 0.65rem', fontSize: 'var(--chip-font-size)', fontWeight: 600 }}>
                        {s._count?.districts ?? 0} districts
                      </span>
                    </td>
                    <td>
                      <button onClick={() => handleToggle(s.id)} className={s.status === 'active' ? 'admin-toggle-active' : 'admin-toggle-inactive'}>
                        ● {s.status}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button onClick={() => openEdit(s)} className="admin-edit-btn"><Pencil size={11} />Edit</button>
                        <button onClick={() => handleDelete(s.id)} className="admin-delete-btn"><Trash2 size={11} />Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'var(--sp-overlay-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }} onClick={closeModal}>
            <div className="sp-modal" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <h2 className="admin-modal-title">{editTarget ? 'Edit State' : 'Add State'}</h2>
                  <p className="admin-modal-sub">{editTarget ? 'Update state details' : 'Register a new state'}</p>
                </div>
                <button onClick={closeModal} className="admin-close-btn">✕</button>
              </div>

              <div className="admin-field">
                <label className="sp-label">State Name<Asterisk /></label>
                <input className="admin-form-input" value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. Uttar Pradesh" autoFocus />
              </div>
              <div className="admin-field">
                <label className="sp-label">State Code</label>
                <input className="admin-form-input" value={form.code} onChange={e => setField('code', e.target.value.toUpperCase())} placeholder="e.g. UP" maxLength={10} />
              </div>
              <div className="admin-field">
                <label className="sp-label">Status</label>
                <select className="admin-form-input" value={form.status} onChange={e => setField('status', e.target.value as any)}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {formError && <p style={{ color: 'var(--color-danger)', fontSize: 'var(--text-xs)', marginTop: '0.25rem' }}>{formError}</p>}

              <div className="admin-modal-footer">
                <button onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button onClick={handleSubmit} disabled={submitting} className="admin-btn-primary">
                  {submitting ? 'Saving…' : editTarget ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}