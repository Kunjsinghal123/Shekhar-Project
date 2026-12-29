import React, { useState } from 'react';
import { ShieldAlert, Search, Filter, RefreshCw, Eye, User, Calendar, Tag } from 'lucide-react';
import { useAuditLogs } from './auditLog.hooks';
import { AuditLog } from './auditLog.api';

const ACTION_COLORS: Record<string, { bg: string; color: string }> = {
  CREATE: { bg: 'var(--color-success-bg, #DCFCE7)', color: 'var(--color-success-text, #166534)' },
  UPDATE: { bg: 'var(--color-cyan-bg, #E0F2FE)', color: 'var(--color-cyan, #0369A1)' },
  DELETE: { bg: 'var(--color-danger-bg, #FEE2E2)', color: 'var(--color-danger-text, #991B1B)' },
  LOGIN:  { bg: 'var(--color-purple-bg-soft, #F3E8FF)', color: 'var(--color-purple-text, #6B21A8)' },
};

export default function AuditLogPage() {
  const [search, setSearch] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [selectedEntity, setSelectedEntity] = useState<string>('');
  const [detailModalItem, setDetailModalItem] = useState<AuditLog | null>(null);

  const { data, isLoading, refetch } = useAuditLogs({
    search: search || undefined,
    action: selectedAction || undefined,
    entity: selectedEntity || undefined,
  });

  const logs: AuditLog[] = Array.isArray(data) ? data : (data?.data || []);
  const totalCount = data?.total ?? logs.length;

  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="admin-page-icon-wrap" style={{ background: 'var(--color-primary-pale, #EEF2FF)', color: 'var(--color-primary)' }}>
            <ShieldAlert size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Audit Logs & Activity Trail
            </h1>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-subtle)', margin: '2px 0 0' }}>
              Track all system modifications, order edits, and administrative activities in real-time.
            </p>
          </div>
        </div>

        <button type="button" onClick={() => refetch()} className="admin-btn-cancel" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={16} /> Refresh Logs
        </button>
      </div>

      {/* Filters Bar */}
      <div className="admin-table-card" style={{ padding: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--color-text-subtle)' }} />
          <input
            type="text"
            placeholder="Search by admin name, email, description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="admin-form-input"
            style={{ paddingLeft: 36 }}
          />
        </div>

        <select
          value={selectedAction}
          onChange={e => setSelectedAction(e.target.value)}
          className="admin-form-input"
          style={{ width: 160 }}
        >
          <option value="">All Actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
          <option value="LOGIN">LOGIN</option>
        </select>

        <select
          value={selectedEntity}
          onChange={e => setSelectedEntity(e.target.value)}
          className="admin-form-input"
          style={{ width: 160 }}
        >
          <option value="">All Entities</option>
          <option value="Sale">Sale</option>
          <option value="Purchase">Purchase</option>
          <option value="Item">Item</option>
          <option value="Customer">Customer</option>
          <option value="Vendor">Vendor</option>
          <option value="Product">Product</option>
        </select>
      </div>

      {/* Table */}
      <div className="admin-table-card" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div className="admin-loading-wrap" style={{ height: 250 }}>
            <div className="admin-spinner" />
          </div>
        ) : logs.length === 0 ? (
          <div className="admin-empty-cell" style={{ padding: 48 }}>
            <ShieldAlert className="admin-empty-icon" style={{ opacity: 0.3 }} />
            <div className="admin-empty-text">No audit logs found matching your criteria.</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th className="admin-th">Timestamp</th>
                  <th className="admin-th">Admin / Staff</th>
                  <th className="admin-th">Action</th>
                  <th className="admin-th">Entity</th>
                  <th className="admin-th">Description</th>
                  <th className="admin-th" style={{ textAlignment: 'right' } as any}>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, idx) => {
                  const actionStyle = ACTION_COLORS[log.action] || { bg: 'var(--color-bg-muted)', color: 'var(--color-text)' };
                  return (
                    <tr key={log.id} className={`table-row ${idx % 2 === 0 ? 'row-even' : 'row-odd'}`}>
                      <td className="admin-td" style={{ fontSize: 'var(--text-xs)', whiteSpace: 'nowrap', color: 'var(--color-text-subtle)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Calendar size={13} />
                          {new Date(log.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td className="admin-td" style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <User size={14} style={{ color: 'var(--color-primary)' }} />
                          <div>
                            <div>{log.adminName || log.admin?.name || 'System Admin'}</div>
                            {log.adminEmail && <div style={{ fontSize: 11, color: 'var(--color-text-subtle)', fontWeight: 400 }}>{log.adminEmail}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="admin-td">
                        <span style={{ background: actionStyle.bg, color: actionStyle.color, padding: '2px 8px', borderRadius: 'var(--radius-pill)', fontSize: 11, fontWeight: 700 }}>
                          {log.action}
                        </span>
                      </td>
                      <td className="admin-td">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--color-bg-muted)', padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                          <Tag size={12} />
                          {log.entity} #{log.entityId || '—'}
                        </span>
                      </td>
                      <td className="admin-td" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                        {log.description || 'Action performed'}
                      </td>
                      <td className="admin-td" style={{ textAlign: 'right' }}>
                        {log.details ? (
                          <button
                            type="button"
                            onClick={() => setDetailModalItem(log)}
                            className="admin-edit-btn"
                            style={{ padding: '2px 8px', fontSize: 11 }}
                          >
                            <Eye size={13} /> View Payload
                          </button>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payload Modal */}
      {detailModalItem && (
        <div className="admin-overlay" style={{ zIndex: 9999 }}>
          <div className="admin-modal" style={{ maxWidth: 600, width: '100%' }}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">Audit Payload Details</h2>
              <button onClick={() => setDetailModalItem(null)} className="admin-close-btn">✕</button>
            </div>

            <div style={{ background: '#1e293b', color: '#f8fafc', padding: 16, borderRadius: 8, fontFamily: 'monospace', fontSize: 12, maxHeight: 350, overflowY: 'auto' }}>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {JSON.stringify(detailModalItem.details, null, 2)}
              </pre>
            </div>

            <div className="admin-modal-footer">
              <button type="button" onClick={() => setDetailModalItem(null)} className="admin-btn-primary" style={{ width: '100%' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
