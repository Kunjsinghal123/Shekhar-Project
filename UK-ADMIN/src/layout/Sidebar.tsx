import { NavLink, useLocation } from 'react-router-dom';
import { useUIStore } from '../store/ui.store';
import {
  Tag, Layers, Cpu, Package, GitBranch, Sliders, List,
  Users, StickyNote, Store, Map, Globe, UserCheck,
  CalendarCheck, ShoppingCart, Receipt, FileText, MessageSquare,
  BarChart2, TrendingUp, Wallet, FolderOpen, ChevronDown, ChevronRight, Menu, ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';

/* ── Admin Shield Logo ─────────────────────────────────────────────────────── */
const AdminShieldLogo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2L4 5.5v5.75C4 16.1 7.6 20.6 12 22c4.4-1.4 8-5.9 8-10.75V5.5L12 2z"
      fill="var(--color-primary)"
      stroke="var(--color-primary-hover)"
      strokeWidth="0.8"
    />
    <path
      d="M9 12.5l2.2 2.2L15.5 9.5"
      stroke="#fff"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* ── Nav config ─────────────────────────────────────────────────────────────── */
type NavItem = {
  label: string;
  path?: string;
  icon: React.ReactNode;
  children?: { label: string; path: string; icon: React.ReactNode }[];
};

const NAV: NavItem[] = [
  {
    label: 'Catalog', icon: <Layers size={15} />,
    children: [
      { label: 'Companies',     path: '/brands',      icon: <Tag size={14} /> },
      { label: 'Categories',    path: '/categories',  icon: <FolderOpen size={14} /> },
      { label: 'Product Lines', path: '/products',    icon: <Package size={14} /> },
      { label: 'Sheet Designs', path: '/variants',    icon: <GitBranch size={14} /> },
    ],
  },

  {
    label: 'Inventory', icon: <BarChart2 size={15} />,
    children: [
      { label: 'Stock Inventory', path: '/items',         icon: <Package size={14} /> },
      { label: 'Stock Summary', path: '/stock-summary', icon: <BarChart2 size={14} /> },
    ],
  },
  {
    label: 'Orders', icon: <List size={15} />,
    children: [
      { label: 'Customer Orders', path: '/customer-orders', icon: <ShoppingCart size={14} /> },
      { label: 'Order Book', path: '/order-book', icon: <List size={14} /> },
    ],
  },
  {
    label: 'Sales', icon: <Receipt size={15} />,
    children: [
      { label: 'Sales',         path: '/sales',                   icon: <ShoppingCart size={14} /> },
      { label: 'Invoices',      path: '/invoices',                icon: <FileText size={14} /> },
      { label: 'Invoice Comms', path: '/invoice-communications',  icon: <MessageSquare size={14} /> },
      // { label: 'Daily Sales',   path: '/daily-sales',             icon: <TrendingUp size={14} /> },
    ],
  },
  {
    label: 'Purchases', icon: <ShoppingCart size={15} />,
    children: [
      { label: 'Purchases', path: '/purchases', icon: <ShoppingCart size={14} /> },
    ],
  },
  {
    label: 'CRM', icon: <Users size={15} />,
    children: [
      { label: 'Customers',      path: '/customers',      icon: <Users size={14} /> },
      { label: 'Customer Notes', path: '/customer-notes', icon: <StickyNote size={14} /> },
       { label: 'Balance Sheet',  path: '/balance-sheet',  icon: <FileText size={14} /> },
    ],
  },
  // {
  //   label: 'HR', icon: <UserCheck size={15} />,
  //   children: [
  //     { label: 'Employees',  path: '/employees',  icon: <UserCheck size={14} /> },
  //     { label: 'Attendance', path: '/attendance', icon: <CalendarCheck size={14} /> },
  //   ],
  // },
  // {
  //   label: 'Finance', icon: <Wallet size={15} />,
  //   children: [
  //     // { label: 'Expense Categories', path: '/expense-categories', icon: <FolderOpen size={14} /> },
  //     // { label: 'Expenses',           path: '/expenses',           icon: <Wallet size={14} /> },
  //     // { label: 'Profit & Loss',      path: '/profit-loss',        icon: <TrendingUp size={14} /> },
  //   ],
  // },
  {
    label: 'Vendors', icon: <Store size={15} />,
    children: [
      { label: 'Vendors', path: '/vendors', icon: <Store size={14} /> },
    ],
  },
  {
    label: 'System & Audit', icon: <ShieldAlert size={15} />,
    children: [
      { label: 'Audit Logs', path: '/audit-logs', icon: <ShieldAlert size={14} /> },
    ],
  },
];

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const location = useLocation();

  const defaultOpen = NAV.reduce<Record<string, boolean>>((acc, item) => {
    if (item.children?.some((c) => location.pathname.startsWith(c.path))) {
      acc[item.label] = true;
    }
    return acc;
  }, {});

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(defaultOpen);
  const toggleGroup = (label: string) =>
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));

  return (
    <aside style={{ ...S.aside, width: sidebarCollapsed ? '64px' : '232px' }}>

      {/* ── Brand + Hamburger row ── */}
      <div style={{ ...S.brandRow, justifyContent: sidebarCollapsed ? 'center' : 'space-between' }}>

        {/* Logo mark + name */}
        {!sidebarCollapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', overflow: 'hidden' }}>
            <div style={S.logoMark}>
              <AdminShieldLogo />
            </div>
            <span style={S.brandName}>UK Admin</span>
          </div>
        )}

        {/* Hamburger */}
        <button
          onClick={toggleSidebar}
          style={{ ...S.hamburger, ...(sidebarCollapsed ? { margin: '0 auto' } : {}) }}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <Menu size={16} />
        </button>
      </div>

      {/* ── Nav ── */}
      <nav className="custom-scrollbar" style={{ flex: 1, minHeight: 0, padding: sidebarCollapsed ? '8px 6px' : '8px 8px', overflowY: 'auto', overflowX: 'hidden' }}>
        {NAV.map((group) => {
          const isOpen    = !!openGroups[group.label];
          const hasActive = group.children?.some((c) => location.pathname.startsWith(c.path)) ?? false;

          if (!group.children) {
            return (
              <NavLink
                key={group.label}
                to={group.path!}
                style={({ isActive }) => ({ ...S.navLink, ...(isActive ? S.navLinkActive : {}) })}
                title={sidebarCollapsed ? group.label : undefined}
              >
                <span style={S.navIcon}>{group.icon}</span>
                {!sidebarCollapsed && <span>{group.label}</span>}
              </NavLink>
            );
          }

          return (
            <div key={group.label}>
              <button
                onClick={() => !sidebarCollapsed && toggleGroup(group.label)}
                title={sidebarCollapsed ? group.label : undefined}
                style={{
                  ...S.groupBtn,
                  ...(hasActive && !isOpen ? S.groupBtnActive : {}),
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                }}
              >
                <span style={S.navIcon}>{group.icon}</span>
                {!sidebarCollapsed && (
                  <>
                    <span style={{ flex: 1, textAlign: 'left' }}>{group.label}</span>
                    {isOpen
                      ? <ChevronDown size={12} style={{ opacity: 0.45 }} />
                      : <ChevronRight size={12} style={{ opacity: 0.45 }} />}
                  </>
                )}
              </button>

              {!sidebarCollapsed && isOpen && (
                <div style={{ paddingLeft: '8px', marginBottom: '2px' }}>
                  {group.children.map((child) => (
                    <NavLink
                      key={child.path}
                      to={child.path}
                      style={({ isActive }) => ({ ...S.childLink, ...(isActive ? S.childLinkActive : {}) })}
                    >
                      <span style={{ opacity: 0.65, display: 'flex', alignItems: 'center' }}>{child.icon}</span>
                      <span>{child.label}</span>
                    </NavLink>
                  ))}
                </div>
              )}

              {sidebarCollapsed && hasActive && <div style={S.collapsedDot} />}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

const S: Record<string, React.CSSProperties> = {
  aside: {
    position:       'fixed',
    top:            0,
    left:           0,
    height:         '100vh',
    maxHeight:      '100vh',
    background:     'var(--color-surface)',
    borderRight:    '1px solid var(--color-border)',
    display:        'flex',
    flexDirection:  'column',
    zIndex:         200,
    transition:     'width 250ms cubic-bezier(0.2,0.8,0.2,1)',
    overflow:       'hidden',
  },
  brandRow: {
    height:       '60px',
    display:      'flex',
    alignItems:   'center',
    padding:      '0 12px',
    borderBottom: '1px solid var(--color-border)',
    flexShrink:   0,
    gap:          '8px',
  },
  logoMark: {
    width:          '30px',
    height:         '30px',
    borderRadius:   '8px',
    background:     'var(--color-primary-bg-soft)',
    border:         '1px solid var(--color-primary-border)',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  brandName: {
    fontSize:      '0.9rem',
    fontWeight:    700,
    color:         'var(--color-text-primary)',
    letterSpacing: '-0.02em',
    whiteSpace:    'nowrap',
    overflow:      'hidden',
  },
  hamburger: {
    display:        'inline-flex',
    alignItems:     'center',
    justifyContent: 'center',
    width:          '30px',
    height:         '30px',
    borderRadius:   'var(--radius-sm)',
    border:         '1px solid var(--color-border)',
    background:     'transparent',
    color:          'var(--color-text-muted)',
    cursor:         'pointer',
    flexShrink:     0,
    transition:     'background var(--duration-fast)',
  },
  navLink: {
    display:        'flex',
    alignItems:     'center',
    gap:            '9px',
    padding:        '7px 9px',
    borderRadius:   'var(--radius-sm)',
    textDecoration: 'none',
    color:          'var(--color-text-muted)',
    fontSize:       'var(--text-sm)',
    fontWeight:     500,
    marginBottom:   '1px',
    whiteSpace:     'nowrap',
    overflow:       'hidden',
    transition:     'background var(--duration-fast), color var(--duration-fast)',
  },
  navLinkActive: {
    background: 'var(--sidebar-link-active-bg)',
    color:      'var(--sidebar-link-active-color)',
    fontWeight: 600,
  },
  navIcon: {
    flexShrink:     0,
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    width:          '18px',
  },
  groupBtn: {
    display:      'flex',
    alignItems:   'center',
    gap:          '9px',
    padding:      '7px 9px',
    borderRadius: 'var(--radius-sm)',
    border:       'none',
    background:   'transparent',
    color:        'var(--color-text-muted)',
    fontSize:     'var(--text-sm)',
    fontWeight:   500,
    cursor:       'pointer',
    width:        '100%',
    marginBottom: '1px',
    whiteSpace:   'nowrap',
    overflow:     'hidden',
    fontFamily:   'var(--font-sans)',
    transition:   'background var(--duration-fast), color var(--duration-fast)',
  },
  groupBtnActive: {
    color:      'var(--color-primary)',
    background: 'var(--color-primary-bg-soft)',
  },
  childLink: {
    display:        'flex',
    alignItems:     'center',
    gap:            '7px',
    padding:        '5px 9px',
    borderRadius:   'var(--radius-sm)',
    textDecoration: 'none',
    color:          'var(--color-text-muted)',
    fontSize:       'var(--text-xs)',
    fontWeight:     500,
    marginBottom:   '1px',
    whiteSpace:     'nowrap',
    overflow:       'hidden',
    transition:     'background var(--duration-fast), color var(--duration-fast)',
  },
  childLinkActive: {
    background: 'var(--sidebar-link-active-bg)',
    color:      'var(--sidebar-link-active-color)',
    fontWeight: 700,
  },
  collapsedDot: {
    width:        '5px',
    height:       '5px',
    borderRadius: '50%',
    background:   'var(--color-primary)',
    margin:       '0 auto 3px',
  },
};