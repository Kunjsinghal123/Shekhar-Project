import React, { useState } from 'react';
import { useAttendances, useCreateAttendance, useUpdateAttendance, useDeleteAttendance } from './attendance.hooks';
import { useEmployees } from '../employees/employee.hooks';
import { Attendance, CreateAttendanceDto, AttendanceStatus } from './attendance.api';

const STATUS_LIST: AttendanceStatus[] = ['present', 'absent', 'half_day', 'leave'];
const EMPTY: CreateAttendanceDto = { employeeId: 0, attendanceDate: new Date().toISOString().split('T')[0], status: 'present' };

const statusStyle = (s: AttendanceStatus): React.CSSProperties => {
  const map: Record<AttendanceStatus, React.CSSProperties> = {
    present:  { background: 'var(--color-success-bg)', color: 'var(--color-success-text)' },
    absent:   { background: 'var(--color-danger-bg)', color: 'var(--color-danger-text)' },
    half_day: { background: 'var(--color-warning-bg)', color: 'var(--color-warning-text)' },
    leave:    { background: 'var(--color-purple-bg)', color: 'var(--color-purple-text)' },
  };
  return { ...map[s], fontSize: 'var(--chip-font-size)', fontWeight: 700, padding: '2px 8px', borderRadius: 'var(--radius-pill)', display: 'inline-block' };
};

export default function AttendancePage() {
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterEmpId, setFilterEmpId] = useState<number | undefined>();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Attendance | null>(null);
  const [form, setForm] = useState<CreateAttendanceDto>(EMPTY);

  const { data, isLoading } = useAttendances({ date: filterDate || undefined, employeeId: filterEmpId });
  const { data: empData } = useEmployees();
  const createMut = useCreateAttendance();
  const updateMut = useUpdateAttendance();
  const deleteMut = useDeleteAttendance();

  const records: Attendance[] = Array.isArray(data) ? data : (data?.data || []);
  const employees = Array.isArray(empData) ? empData : ((empData as any)?.data || []);

  const openEdit = (a: Attendance) => {
    setEditing(a);
    setForm({ employeeId: a.employeeId, attendanceDate: a.attendanceDate, checkIn: a.checkIn || '', checkOut: a.checkOut || '', status: a.status, remarks: a.remarks || '' });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId) return;
    if (editing) await updateMut.mutateAsync({ id: editing.id, data: form });
    else await createMut.mutateAsync(form);
    closeModal();
  };

  const closeModal = () => { setIsOpen(false); setEditing(null); setForm(EMPTY); };

  if (isLoading) return <div className="admin-loading-wrap"><div className="admin-spinner" /></div>;

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="admin-page-title">Attendance</h1>
          <p className="admin-page-subtitle">{records.length} record{records.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="admin-form-input" style={{ width: 'auto' }} />
          <select value={filterEmpId || ''} onChange={e => setFilterEmpId(e.target.value ? Number(e.target.value) : undefined)} className="admin-form-input" style={{ width: 'auto' }}>
            <option value="">All Employees</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <button onClick={() => setIsOpen(true)} className="admin-btn-primary">+ Mark Attendance</button>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
            <thead>
              <tr>{['ID', 'Employee', 'Date', 'Check In', 'Check Out', 'Status', 'Remarks', 'Actions'].map(h => <th key={h} className="admin-th">{h}</th>)}</tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr><td colSpan={8} className="admin-empty-cell"><div className="admin-empty-icon">📅</div><div className="admin-empty-text">No attendance records for this date.</div></td></tr>
              ) : records.map((a, i) => (
                <tr key={a.id} className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                  <td className="admin-td"><span className="admin-id-badge">#{i + 1}</span></td>
                  <td className="admin-td" style={{ fontWeight: 600 }}>{a.employee?.name || a.employeeId}</td>
                  <td className="admin-td">{a.attendanceDate}</td>
                  <td className="admin-td">{a.checkIn || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</td>
                  <td className="admin-td">{a.checkOut || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</td>
                  <td className="admin-td"><span style={statusStyle(a.status)}>{a.status.replace('_', ' ')}</span></td>
                  <td className="admin-td">{a.remarks || <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}</td>
                  <td className="admin-td">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(a)} className="admin-edit-btn">Edit</button>
                      <button onClick={() => { if (window.confirm('Delete?')) deleteMut.mutate(a.id); }} className="admin-delete-btn">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 460 }}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">{editing ? 'Edit Attendance' : 'Mark Attendance'}</h2>
              <button onClick={closeModal} className="admin-close-btn">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-field">
                <label className="admin-label">Employee <span className="admin-required">*</span></label>
                <select required value={form.employeeId || ''} onChange={e => setForm({ ...form, employeeId: Number(e.target.value) })} className="admin-form-input">
                  <option value="">Select Employee</option>
                  {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} ({e.employeeCode})</option>)}
                </select>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Date <span className="admin-required">*</span></label>
                  <input type="date" required value={form.attendanceDate} onChange={e => setForm({ ...form, attendanceDate: e.target.value })} className="admin-form-input" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceStatus })} className="admin-form-input">
                    {STATUS_LIST.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Check In</label>
                  <input type="time" value={form.checkIn || ''} onChange={e => setForm({ ...form, checkIn: e.target.value })} className="admin-form-input" />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Check Out</label>
                  <input type="time" value={form.checkOut || ''} onChange={e => setForm({ ...form, checkOut: e.target.value })} className="admin-form-input" />
                </div>
              </div>
              <div className="admin-field">
                <label className="admin-label">Remarks</label>
                <input value={form.remarks || ''} onChange={e => setForm({ ...form, remarks: e.target.value })} className="admin-form-input" placeholder="Optional remarks" />
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={closeModal} className="admin-btn-cancel">Cancel</button>
                <button type="submit" className="admin-btn-primary" disabled={createMut.isPending || updateMut.isPending}>
                  {createMut.isPending || updateMut.isPending ? 'Saving...' : editing ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}