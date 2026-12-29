import { Outlet } from 'react-router-dom';
import { useUIStore } from '../store/ui.store';
import Sidebar from './Sidebar';
import Header from './Header';

export default function AdminLayout() {
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);

  return (
    <div
      style={{
        display:       'flex',
        minHeight:     '100vh',
        background:    'var(--color-bg)',
        position:      'relative',
        overflow:      'hidden',
      }}
    >
      {/* ── Sidebar ── */}
      <Sidebar />

      {/* ── Main area ── */}
      <div
        style={{
          flex:       1,
          display:    'flex',
          flexDirection: 'column',
          minWidth:   0,
          marginLeft: sidebarCollapsed ? '72px' : '240px',
          transition: 'margin-left 250ms cubic-bezier(0.2,0.8,0.2,1)',
        }}
      >
        <Header />

        <main
          style={{
            flex:       1,
            overflowY:  'auto',
            overflowX:  'hidden',
          }}
        >
          <Outlet />
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          /* On mobile the sidebar overlays; main area takes full width */
          .admin-main-area {
            margin-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}