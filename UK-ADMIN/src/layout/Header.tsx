import { useNavigate } from 'react-router-dom';
import { LogOut, Sun, Moon } from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import { useUIStore } from '../store/ui.store';
import { queryClient } from '../lib/query-client';

export default function Header() {
  const navigate            = useNavigate();
  const { user, logout }    = useAuthStore();
  const { theme, toggleTheme } = useUIStore();

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  return (
    <header style={S.header}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginLeft: 'auto' }}>

        {/* Theme toggle */}
        <button onClick={toggleTheme} style={S.iconBtn} title="Toggle theme" aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div style={S.vertDivider} />

        {/* User chip — avatar + name + role inline */}
        <div style={S.userChip}>
          <div style={S.avatarWrap}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
              stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <span style={S.userName}>{user?.name || 'Admin'}</span>
          <div style={S.dividerDot} />
          <span style={S.roleText}>{(user?.role || 'ADMIN').replace('_', ' ')}</span>
        </div>

        <div style={S.vertDivider} />

        {/* Logout */}
        <button
          onClick={handleLogout}
          style={S.logoutBtn}
          title="Logout"
          onMouseEnter={(e) => {
            const t = e.currentTarget;
            t.style.background  = 'var(--color-danger-bg)';
            t.style.color       = 'var(--color-danger)';
            t.style.borderColor = 'var(--color-danger-border-hover)';
          }}
          onMouseLeave={(e) => {
            const t = e.currentTarget;
            t.style.background  = 'transparent';
            t.style.color       = 'var(--color-text-muted)';
            t.style.borderColor = 'var(--color-border)';
          }}
        >
          <LogOut size={14} />
          <span className="btn-label" style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>Logout</span>
        </button>

      </div>
    </header>
  );
}

const S: Record<string, React.CSSProperties> = {
  header: {
    height:        '60px',
    background:    'var(--color-bg)',
    borderBottom:  '1px solid var(--color-border)',
    display:       'flex',
    alignItems:    'center',
    padding:       '0 1.25rem',
    position:      'sticky',
    top:           0,
    zIndex:        100,
    flexShrink:    0,
  },
  iconBtn: {
    display:        'inline-flex',
    alignItems:     'center',
    justifyContent: 'center',
    width:          '32px',
    height:         '32px',
    borderRadius:   'var(--radius-sm)',
    border:         '1px solid var(--color-border)',
    background:     'var(--color-surface)',
    color:          'var(--color-text-muted)',
    cursor:         'pointer',
    flexShrink:     0,
    transition:     'background var(--duration-fast), color var(--duration-fast)',
  },
  vertDivider: {
    width:      '1px',
    height:     '20px',
    background: 'var(--color-border)',
    flexShrink: 0,
  },
  userChip: {
    display:      'flex',
    alignItems:   'center',
    gap:          '8px',
    padding:      '6px 12px 6px 6px',
    borderRadius: 'var(--radius-sm)',
    border:       '1px solid var(--color-border)',
    background:   'var(--color-surface)',
  },
  avatarWrap: {
    width:          '26px',
    height:         '26px',
    borderRadius:   '6px',
    background:     'var(--color-primary)',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  userName: {
    fontSize:   'var(--text-sm)',
    fontWeight: 600,
    color:      'var(--color-text-primary)',
    whiteSpace: 'nowrap',
  },
  dividerDot: {
    width:        '3px',
    height:       '3px',
    borderRadius: '50%',
    background:   'var(--color-border-strong)',
    flexShrink:   0,
  },
  roleText: {
    fontSize:      '0.72rem',
    fontWeight:    500,
    color:         'var(--color-text-subtle)',
    whiteSpace:    'nowrap',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
  },
  logoutBtn: {
    display:      'inline-flex',
    alignItems:   'center',
    gap:          '5px',
    padding:      '0.38rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
    border:       '1px solid var(--color-border)',
    background:   'transparent',
    color:        'var(--color-text-muted)',
    cursor:       'pointer',
    fontFamily:   'var(--font-sans)',
    transition:   'background var(--duration-fast), color var(--duration-fast), border-color var(--duration-fast)',
    whiteSpace:   'nowrap',
    flexShrink:   0,
  },
};