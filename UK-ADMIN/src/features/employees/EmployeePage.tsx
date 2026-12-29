import React, { useState } from 'react';
import { useEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee } from './employee.hooks';
import { Employee, CreateEmployeeDto } from './employee.api';

const EMPTY: CreateEmployeeDto = {
  name: '',
  employeeCode: '',
  mobile: '',
  email: '',
  designation: '',
  salary: undefined,
  joiningDate: '',
  status: 'active',
};

export default function EmployeePage() {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<CreateEmployeeDto>(EMPTY);

  const { data, isLoading } = useEmployees();
  const createMut = useCreateEmployee();
  const updateMut = useUpdateEmployee();
  const deleteMut = useDeleteEmployee();

  const employees: Employee[] = Array.isArray(data)
    ? data
    : (data as any)?.data ?? [];

  const openEdit = (e: Employee) => {
    setEditing(e);
    setForm({
      name: e.name,
      employeeCode: e.employeeCode ?? '',
      mobile: e.mobile ?? '',
      email: e.email ?? '',
      designation: e.designation ?? '',
      salary: e.salary ?? undefined,
      joiningDate: e.joiningDate?.split('T')[0] ?? '',
      status: e.status,
    });
    setIsOpen(true);
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const payload: CreateEmployeeDto = {
      ...form,
      salary: form.salary || undefined,
      employeeCode: form.employeeCode || undefined,
    };
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data: payload });
    } else {
      await createMut.mutateAsync(payload);
    }
    closeModal();
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
    setForm(EMPTY);
  };

  const handleToggle = (e: Employee) =>
    updateMut.mutate({
      id: e.id,
      data: { status: e.status === 'active' ? 'inactive' : 'active' },
    });

  if (isLoading)
    return (
      <div className="admin-loading-wrap">
        <div className="admin-spinner" />
      </div>
    );

  return (
    <div className="admin-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 28,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="admin-page-title">Employees</h1>
          <p className="admin-page-subtitle">
            {employees.length} employee{employees.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button onClick={() => setIsOpen(true)} className="admin-btn-primary">
          + Add Employee
        </button>
      </div>

      <div className="admin-table-card">
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
            <thead>
              <tr>
                {['ID', 'Code', 'Name', 'Designation', 'Mobile', 'Salary', 'Status', 'Actions'].map(
                  (h) => (
                    <th key={h} className="admin-th">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="admin-empty-cell">
                    <div className="admin-empty-icon">👤</div>
                    <div className="admin-empty-text">No employees yet.</div>
                  </td>
                </tr>
              ) : (
                employees.map((e, i) => (
                  <tr
                    key={e.id}
                    className={`table-row ${i % 2 === 0 ? 'row-even' : 'row-odd'}`}
                  >
                    <td className="admin-td">
                      <span className="admin-id-badge">#{i + 1}</span>
                    </td>
                    <td className="admin-td">
                      <code
                        style={{
                          fontSize: 'var(--text-xs)',
                          background: 'var(--color-bg-muted)',
                          padding: '2px 6px',
                          borderRadius: 4,
                        }}
                      >
                        {e.employeeCode || '—'}
                      </code>
                    </td>
                    <td className="admin-td" style={{ fontWeight: 600 }}>
                      {e.name}
                    </td>
                    <td className="admin-td">
                      {e.designation || (
                        <span style={{ color: 'var(--color-text-subtle)' }}>—</span>
                      )}
                    </td>
                    <td className="admin-td">
                      {e.mobile || (
                        <span style={{ color: 'var(--color-text-subtle)' }}>—</span>
                      )}
                    </td>
                    <td className="admin-td">
                      {e.salary != null ? (
                        `£${Number(e.salary).toLocaleString()}`
                      ) : (
                        <span style={{ color: 'var(--color-text-subtle)' }}>—</span>
                      )}
                    </td>
                    <td className="admin-td">
                      <button
                        onClick={() => handleToggle(e)}
                        className={
                          e.status === 'active'
                            ? 'admin-toggle-active'
                            : 'admin-toggle-inactive'
                        }
                      >
                        ● {e.status}
                      </button>
                    </td>
                    <td className="admin-td">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => openEdit(e)} className="admin-edit-btn">
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete employee?'))
                              deleteMut.mutate(e.id);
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

      {isOpen && (
        <div className="admin-overlay">
          <div className="admin-modal modal-box" style={{ maxWidth: 520 }}>
            <div className="admin-modal-header">
              <div>
                <h2 className="admin-modal-title">
                  {editing ? 'Edit Employee' : 'Add Employee'}
                </h2>
              </div>
              <button onClick={closeModal} className="admin-close-btn">
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">
                    Name <span className="admin-required">*</span>
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="admin-form-input"
                    placeholder="Full name"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Employee Code</label>
                  <input
                    value={form.employeeCode ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, employeeCode: e.target.value })
                    }
                    className="admin-form-input"
                    placeholder="e.g. EMP001"
                  />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Mobile</label>
                  <input
                    value={form.mobile ?? ''}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="admin-form-input"
                    placeholder="Phone number"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Email</label>
                  <input
                    type="email"
                    value={form.email ?? ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="admin-form-input"
                    placeholder="Email address"
                  />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Designation</label>
                  <input
                    value={form.designation ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, designation: e.target.value })
                    }
                    className="admin-form-input"
                    placeholder="e.g. Sales Manager"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Salary (£)</label>
                  <input
                    type="number"
                    value={form.salary ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        salary: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="admin-form-input"
                    placeholder="Monthly salary"
                  />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label className="admin-label">Joining Date</label>
                  <input
                    type="date"
                    value={form.joiningDate ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, joiningDate: e.target.value })
                    }
                    className="admin-form-input"
                  />
                </div>
                <div className="admin-field">
                  <label className="admin-label">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as any })
                    }
                    className="admin-form-input"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">Address</label>
                <textarea
                  value={(form as any).address ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value } as any)
                  }
                  className="admin-form-input"
                  rows={2}
                  placeholder="Full address"
                />
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  onClick={closeModal}
                  className="admin-btn-cancel"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={createMut.isPending || updateMut.isPending}
                >
                  {createMut.isPending || updateMut.isPending
                    ? 'Saving...'
                    : editing
                    ? 'Update'
                    : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}