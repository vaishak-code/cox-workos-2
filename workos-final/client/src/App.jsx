import { useState, useEffect, useCallback, useMemo } from 'react';
import { useStore } from './stores/useStore';
import { useSocket, getSocket } from './hooks/useSocket';
import * as api from './utils/api';

// ── Theme injection ────────────────────────────────────────────────────────
function useTheme() {
  const { theme, accentColor } = useStore();
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.setProperty('--accent', accentColor);
    root.style.setProperty('--accent-light', accentColor + '18');
    root.style.setProperty('--accent-border', accentColor + '44');
  }, [theme, accentColor]);
}

// ── Icons (inline SVG components) ─────────────────────────────────────────
const Ic = ({ name, size = 16, className = '' }) => {
  const icons = {
    dashboard: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    tasks: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    hr: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    mail: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
    chat: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z',
    sop: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z',
    files: 'M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
    finance: 'M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z',
    vendors: 'M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z',
    inventory: 'M20 6h-2.18c.07-.44.18-.87.18-1.33C18 2.99 16.54 1.5 14.67 1.5c-1.06 0-2.04.43-2.67 1.09L12 2.59l-.01-.01C11.37 1.93 10.4 1.5 9.33 1.5 7.46 1.5 6 2.99 6 4.67c0 .46.11.89.18 1.33H4c-1.11 0-2 .89-2 2v13c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2z',
    analytics: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z',
    settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.57 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    logout: 'M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z',
    bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
    search: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    x: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
    chevron_down: 'M7 10l5 5 5-5z',
    upload: 'M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z',
    folder: 'M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
    edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    attach: 'M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z',
    star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
    download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    warning: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
    info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
    person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    calendar: 'M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z',
  };
  const d = icons[name] || icons.info;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={d}/>
    </svg>
  );
};

// ── Reusable Components ────────────────────────────────────────────────────
const Avatar = ({ user, size = 36 }) => {
  const initials = (user?.name || '?').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  if (user?.avatar_url) return (
    <img src={user.avatar_url.startsWith('/') ? `http://localhost:3001${user.avatar_url}` : user.avatar_url}
      alt={user?.name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
  );
  const colors = ['#2a78d6','#1baf7a','#eda100','#e34948','#4a3aa7','#e87ba4'];
  const color = colors[(user?.name || '').charCodeAt(0) % colors.length];
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: color + '22', border: `1px solid ${color}44`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.35,
      fontWeight: 500, color, flexShrink: 0 }}>
      {initials}
    </div>
  );
};

const Badge = ({ children, type = 'default' }) => {
  const styles = {
    default: { background: 'var(--surface-1)', color: 'var(--text-secondary)', border: '1px solid var(--border)' },
    success: { background: '#1baf7a18', color: '#1baf7a', border: '1px solid #1baf7a33' },
    warning: { background: '#eda10018', color: '#eda100', border: '1px solid #eda10033' },
    danger:  { background: '#e3494818', color: '#e34948', border: '1px solid #e3494833' },
    info:    { background: 'var(--accent-light)', color: 'var(--accent)', border: '1px solid var(--accent-border)' },
    critical:{ background: '#7c000018', color: '#c00000', border: '1px solid #c0000033' },
  };
  return (
    <span style={{ ...styles[type], padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500 }}>
      {children}
    </span>
  );
};

const Btn = ({ children, onClick, variant = 'secondary', size = 'md', disabled = false, icon, className = '', ...rest }) => {
  const base = { display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'inherit',
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
    borderRadius: 8, fontWeight: 500, transition: 'all 0.15s', border: 'none', outline: 'none' };
  const sizes = { sm: { padding: '5px 12px', fontSize: 12 }, md: { padding: '8px 16px', fontSize: 13 }, lg: { padding: '10px 20px', fontSize: 14 } };
  const variants = {
    primary: { background: 'var(--accent)', color: '#fff', border: 'none' },
    secondary: { background: 'var(--surface-2)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' },
    ghost: { background: 'transparent', color: 'var(--text-secondary)', border: '1px solid transparent' },
    danger: { background: '#e3494818', color: '#e34948', border: '1px solid #e3494833' },
    success: { background: '#1baf7a18', color: '#1baf7a', border: '1px solid #1baf7a33' },
  };
  return (
    <button style={{ ...base, ...sizes[size], ...variants[variant] }} onClick={onClick} disabled={disabled} className={className} {...rest}>
      {icon && <Ic name={icon} size={14} />}
      {children}
    </button>
  );
};

const Input = ({ label, error, icon, ...props }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    {label && <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</label>}
    <div style={{ position: 'relative' }}>
      {icon && <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}><Ic name={icon} size={14}/></div>}
      <input style={{
        width: '100%', padding: icon ? '8px 10px 8px 32px' : '8px 12px',
        background: 'var(--surface-2)', border: `1px solid ${error ? '#e34948' : 'var(--border-strong)'}`,
        borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit',
        outline: 'none', transition: 'border-color 0.15s'
      }} {...props} />
    </div>
    {error && <p style={{ color: '#e34948', fontSize: 11, margin: 0 }}>{error}</p>}
  </div>
);

const Select = ({ label, options = [], ...props }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    {label && <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</label>}
    <select style={{ padding: '8px 12px', background: 'var(--surface-2)', border: '1px solid var(--border-strong)',
      borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none' }} {...props}>
      {options.map(o => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>
      )}
    </select>
  </div>
);

const Textarea = ({ label, ...props }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    {label && <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</label>}
    <textarea style={{ padding: '8px 12px', background: 'var(--surface-2)', border: '1px solid var(--border-strong)',
      borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
      resize: 'vertical', minHeight: 80, lineHeight: 1.6 }} {...props} />
  </div>
);

const Modal = ({ open, onClose, title, children, width = 520 }) => {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: 'var(--surface-2)', borderRadius: 12, border: '1px solid var(--border)',
        width: '100%', maxWidth: width, maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
            <Ic name="x" size={18}/>
          </button>
        </div>
        <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const Card = ({ children, padding = 20, style = {} }) => (
  <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 12, padding, ...style }}>
    {children}
  </div>
);

const KpiCard = ({ label, value, delta, deltaType = 'neutral', icon, color }) => (
  <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
      <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
      {icon && <div style={{ width: 32, height: 32, borderRadius: 8, background: (color || 'var(--accent)') + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', color: color || 'var(--accent)' }}>
        <Ic name={icon} size={16}/>
      </div>}
    </div>
    <p style={{ fontSize: 24, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>{value}</p>
    {delta && <p style={{ fontSize: 11, margin: 0, color: deltaType === 'up' ? '#1baf7a' : deltaType === 'down' ? '#e34948' : 'var(--text-muted)' }}>
      {deltaType === 'up' ? '↑' : deltaType === 'down' ? '↓' : '·'} {delta}
    </p>}
  </div>
);

// ── Sidebar ────────────────────────────────────────────────────────────────
const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', group: 'Workspace' },
  { id: 'tasks', label: 'Workflow', icon: 'tasks', group: 'Workspace' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', group: 'Workspace' },
  { id: 'hr', label: 'HR & People', icon: 'hr', group: 'People' },
  { id: 'leave', label: 'Leave', icon: 'calendar', group: 'People' },
  { id: 'mail', label: 'Internal Mail', icon: 'mail', group: 'Communications' },
  { id: 'chat', label: 'Messages', icon: 'chat', group: 'Communications' },
  { id: 'sop', label: 'SOPs', icon: 'sop', group: 'Documents' },
  { id: 'files', label: 'My Files', icon: 'files', group: 'Documents' },
  { id: 'vendors', label: 'Vendors', icon: 'vendors', group: 'Business' },
  { id: 'finance', label: 'Finance', icon: 'finance', group: 'Business' },
  { id: 'inventory', label: 'Inventory', icon: 'inventory', group: 'Business' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics', group: 'Insights' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'System' },
];

const EMP_NAV = [
  { id: 'dashboard', label: 'My Dashboard', icon: 'dashboard', group: 'Workspace' },
  { id: 'tasks', label: 'My Tasks', icon: 'tasks', group: 'Workspace' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', group: 'Workspace' },
  { id: 'mail', label: 'Mail', icon: 'mail', group: 'Communications' },
  { id: 'chat', label: 'Messages', icon: 'chat', group: 'Communications' },
  { id: 'sop', label: 'SOPs', icon: 'sop', group: 'Documents' },
  { id: 'files', label: 'My Files', icon: 'files', group: 'Documents' },
  { id: 'vendors', label: 'Vendors', icon: 'vendors', group: 'Business' },
  { id: 'leave', label: 'My Leave', icon: 'calendar', group: 'HR' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'Account' },
];

function Sidebar({ nav, activeModule, onNavigate, user, unreadMail, unreadMsgs, collapsed, onToggle }) {
  const groups = [...new Set(nav.map(n => n.group))];
  return (
    <div style={{
      width: collapsed ? 60 : 220, flexShrink: 0, background: 'var(--surface-1)',
      borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column',
      transition: 'width 0.25s', overflow: 'hidden', height: '100vh', position: 'sticky', top: 0
    }}>
      {/* Brand */}
      <div style={{ padding: collapsed ? '16px 12px' : '16px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="white"><rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/><rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5" opacity="0.6"/></svg>
          </div>
          {!collapsed && <div>
            <p style={{ fontSize: 13, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>WorkOS</p>
            <p style={{ fontSize: 10, margin: 0, color: 'var(--text-muted)' }}>Enterprise v1.0</p>
          </div>}
          <button onClick={onToggle} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, flexShrink: 0, display: collapsed ? 'none' : 'block' }}>
            <Ic name="menu" size={16}/>
          </button>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 6px' }}>
        {groups.map(group => (
          <div key={group}>
            {!collapsed && <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '10px 6px 4px', margin: 0, fontWeight: 600 }}>{group}</p>}
            {collapsed && <div style={{ height: 8 }}/>}
            {nav.filter(n => n.group === group).map(item => {
              const isActive = activeModule === item.id;
              const badge = item.id === 'mail' ? unreadMail : item.id === 'chat' ? unreadMsgs : 0;
              return (
                <button key={item.id} onClick={() => onNavigate(item.id)}
                  title={collapsed ? item.label : ''}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: collapsed ? '9px 12px' : '8px 10px', borderRadius: 8, marginBottom: 2,
                    background: isActive ? 'var(--accent-light)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                    border: isActive ? '1px solid var(--accent-border)' : '1px solid transparent',
                    cursor: 'pointer', textAlign: 'left', fontSize: 13, fontFamily: 'inherit',
                    transition: 'all 0.12s', fontWeight: isActive ? 500 : 400,
                    justifyContent: collapsed ? 'center' : 'flex-start',
                  }}>
                  <Ic name={item.icon} size={16} />
                  {!collapsed && <span style={{ flex: 1 }}>{item.label}</span>}
                  {!collapsed && badge > 0 && (
                    <span style={{ background: '#e34948', color: '#fff', fontSize: 10, padding: '1px 5px', borderRadius: 10, fontWeight: 700 }}>{badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User */}
      <div style={{ borderTop: '1px solid var(--border)', padding: collapsed ? '10px 8px' : '10px 12px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar user={user} size={28} />
          {!collapsed && <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 12, fontWeight: 500, margin: 0, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</p>
            <p style={{ fontSize: 10, margin: 0, color: 'var(--text-muted)' }}>{user?.role}</p>
          </div>}
        </div>
      </div>
    </div>
  );
}

// ── Topbar ─────────────────────────────────────────────────────────────────
function Topbar({ title, user, notifications, unreadCount, onLogout, onToggleSidebar, onNotifRead }) {
  const [showNotif, setShowNotif] = useState(false);
  const [showUser, setShowUser] = useState(false);

  return (
    <div style={{ height: 56, background: 'var(--surface-2)', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12, flexShrink: 0, position: 'sticky', top: 0, zIndex: 50 }}>
      <button onClick={onToggleSidebar} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
        <Ic name="menu" size={18}/>
      </button>
      <div style={{ flex: 1 }}>
        <h1 style={{ fontSize: 15, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>{title}</h1>
      </div>

      {/* Notifications */}
      <div style={{ position: 'relative' }}>
        <button onClick={() => { setShowNotif(!showNotif); setShowUser(false); }}
          style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', padding: '6px 8px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', position: 'relative' }}>
          <Ic name="bell" size={16}/>
          {unreadCount > 0 && <span style={{ position: 'absolute', top: -4, right: -4, background: '#e34948', color: '#fff', fontSize: 9, fontWeight: 700, padding: '1px 4px', borderRadius: 8, minWidth: 16, textAlign: 'center' }}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
        </button>
        {showNotif && (
          <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 8, width: 340, background: 'var(--surface-2)',
            border: '1px solid var(--border)', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 200, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: 13 }}>Notifications</p>
              <Btn size="sm" variant="ghost" onClick={() => { onNotifRead(); setShowNotif(false); }}>Mark all read</Btn>
            </div>
            <div style={{ maxHeight: 360, overflowY: 'auto' }}>
              {notifications.length === 0 && <p style={{ padding: 20, color: 'var(--text-muted)', fontSize: 13, margin: 0, textAlign: 'center' }}>All caught up</p>}
              {notifications.slice(0, 15).map(n => (
                <div key={n.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', background: n.is_read ? 'transparent' : 'var(--accent-light)', cursor: 'pointer' }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: n.is_read ? 400 : 600, color: 'var(--text-primary)' }}>{n.title}</p>
                  {n.body && <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{n.body.slice(0, 80)}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* User menu */}
      <div style={{ position: 'relative' }}>
        <button onClick={() => { setShowUser(!showUser); setShowNotif(false); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 4 }}>
          <Avatar user={user} size={30}/>
          <Ic name="chevron_down" size={14} />
        </button>
        {showUser && (
          <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 8, width: 200, background: 'var(--surface-2)',
            border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 200, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</p>
              <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{user?.email}</p>
            </div>
            <button onClick={onLogout} style={{ width: '100%', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, color: '#e34948', fontSize: 13, fontFamily: 'inherit' }}>
              <Ic name="logout" size={14}/> Sign out
            </button>
          </div>
        )}
      </div>

      {(showNotif || showUser) && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100 }} onClick={() => { setShowNotif(false); setShowUser(false); }}/>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
// ── MODULE PANELS ──────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════

// ── Dashboard (Admin) ──────────────────────────────────────────────────────
function AdminDashboard({ user }) {
  const [data, setData] = useState(null);
  const [anns, setAnns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.analytics.overview(), api.announcements.list()])
      .then(([ov, a]) => { setData(ov); setAnns(a); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Loading dashboard...</div>;

  const fmt = n => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(0)}K` : `₹${n}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Good morning, {user?.name?.split(' ')[0]} 👋</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <KpiCard label="Active employees" value={data?.totalUsers || 0} delta="This month" icon="hr" color="#2a78d6"/>
        <KpiCard label="Open tasks" value={data?.openTasks || 0} delta={`of ${data?.totalTasks || 0} total`} icon="tasks" color="#eda100"/>
        <KpiCard label="Today's attendance" value={`${data?.todayAttendance || 0}/${data?.totalUsers || 0}`} icon="person" color="#1baf7a"/>
        <KpiCard label="Pending leave" value={data?.pendingLeave || 0} delta="Needs approval" icon="calendar" color="#e34948" deltaType={data?.pendingLeave > 0 ? 'down' : 'neutral'}/>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <KpiCard label="Month income" value={fmt(data?.monthIncome || 0)} delta="Current month" icon="finance" color="#1baf7a" deltaType="up"/>
        <KpiCard label="Month expenses" value={fmt(data?.monthExpense || 0)} icon="finance" color="#e34948"/>
        <KpiCard label="Net position" value={fmt((data?.monthIncome || 0) - (data?.monthExpense || 0))} deltaType={(data?.monthIncome || 0) >= (data?.monthExpense || 0) ? 'up' : 'down'} delta="Income - Expenses" icon="finance" color="#2a78d6"/>
        <KpiCard label="Pending invoices" value={fmt(data?.pendingInvoices?.s || 0)} delta={`${data?.pendingInvoices?.c || 0} invoices`} icon="finance" color="#eda100"/>
      </div>

      {/* Middle row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16 }}>

        {/* Revenue chart */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Revenue vs expenses</h3>
            <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-muted)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: '#2a78d6', display: 'inline-block' }}/> Income</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: '#fca5a5', display: 'inline-block' }}/> Expense</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 160, paddingBottom: 20, position: 'relative' }}>
            {/* Simple bar chart */}
            {(data?.revenueByMonth || []).map((m, i) => {
              const maxV = Math.max(...(data?.revenueByMonth || []).map(x => Math.max(x.income, x.expense)), 1);
              return (
                <div key={i} style={{ flex: 1, display: 'flex', gap: 2, alignItems: 'flex-end', height: '100%' }}>
                  <div style={{ flex: 1, background: '#2a78d6', borderRadius: '3px 3px 0 0', height: `${(m.income / maxV) * 100}%`, minHeight: 2 }} title={`Income: ${fmt(m.income)}`}/>
                  <div style={{ flex: 1, background: '#fca5a5', borderRadius: '3px 3px 0 0', height: `${(m.expense / maxV) * 100}%`, minHeight: 2 }} title={`Expense: ${fmt(m.expense)}`}/>
                </div>
              );
            })}
            {/* X labels */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, display: 'flex' }}>
              {(data?.revenueByMonth || []).map((m, i) => (
                <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: 'var(--text-muted)' }}>{m.month?.slice(5)}</div>
              ))}
            </div>
          </div>
        </Card>

        {/* Dept workload */}
        <Card>
          <h3 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 600 }}>Department workload</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(data?.deptWorkload || []).map((d, i) => {
              const max = Math.max(...(data?.deptWorkload || []).map(x => x.tasks), 1);
              const pct = Math.round((d.tasks / max) * 100);
              const colors = ['#2a78d6','#1baf7a','#eda100','#4a3aa7','#e87ba4','#e34948'];
              return (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{d.department || 'Unassigned'}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.tasks} tasks</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--surface-0)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: colors[i % colors.length], borderRadius: 3, transition: 'width 0.5s' }}/>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>

        {/* Task status */}
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600 }}>Tasks by status</h3>
          {(data?.tasksByStatus || []).map(s => {
            const colors = { todo: '#eda100', in_progress: '#2a78d6', review: '#4a3aa7', done: '#1baf7a' };
            const total = (data?.tasksByStatus || []).reduce((a, b) => a + b.count, 0) || 1;
            return (
              <div key={s.status} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{s.status.replace('_', ' ')}</span>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{s.count}</span>
                </div>
                <div style={{ height: 5, background: 'var(--surface-0)', borderRadius: 3 }}>
                  <div style={{ height: '100%', width: `${(s.count / total) * 100}%`, background: colors[s.status] || '#888', borderRadius: 3 }}/>
                </div>
              </div>
            );
          })}
        </Card>

        {/* Top performers */}
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600 }}>Top performers</h3>
          {(data?.topPerformers || []).map((p, i) => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', width: 16 }}>#{i + 1}</span>
              <Avatar user={p} size={28}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
              </div>
              <Badge type="success">{p.done_tasks} done</Badge>
            </div>
          ))}
        </Card>

        {/* Announcements */}
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600 }}>Announcements</h3>
          {anns.slice(0, 4).map(a => (
            <div key={a.id} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                {a.is_pinned ? <Badge type="warning">Pinned</Badge> : null}
                <Badge type={a.priority === 'urgent' ? 'danger' : a.priority === 'important' ? 'warning' : 'default'}>{a.priority}</Badge>
              </div>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{a.title}</p>
              <p style={{ margin: '3px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{a.body?.slice(0, 80)}…</p>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── Employee Dashboard ──────────────────────────────────────────────────────
function EmployeeDashboard({ user }) {
  const [data, setData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    Promise.all([
      api.analytics.employee(user.id),
      api.tasks.list({ assignee_id: user.id, limit: 20 }),
      api.attendance.list({ user_id: user.id, date: today }),
    ]).then(([stats, t, att]) => {
      setData(stats);
      setTasks(t || []);
      setAttendance(att?.[0] || null);
    }).finally(() => setLoading(false));
  }, [user.id]);

  const [checkingIn, setCheckingIn] = useState(false);

  async function handleCheckIn() {
    setCheckingIn(true);
    try {
      const r = await api.attendance.checkIn();
      setAttendance(r);
    } catch (e) { alert(e.message); }
    setCheckingIn(false);
  }

  async function handleCheckOut() {
    setCheckingIn(true);
    try {
      const r = await api.attendance.checkOut();
      setAttendance(prev => ({ ...prev, check_out: r.check_out }));
    } catch (e) { alert(e.message); }
    setCheckingIn(false);
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Loading...</div>;

  const storageUsed = data?.storage?.used || 0;
  const storageLimit = data?.storage?.limit || 1;
  const storagePct = Math.round((storageUsed / storageLimit) * 100);
  const storageGB = (storageUsed / (1024 ** 3)).toFixed(2);

  const taskDone = (data?.tasks || []).find(t => t.status === 'done')?.count || 0;
  const taskOpen = (data?.tasks || []).filter(t => t.status !== 'done').reduce((a, b) => a + b.count, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Avatar user={user} size={52}/>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Welcome back, {user?.name?.split(' ')[0]}</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>{user?.designation} · {user?.department}</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          {!attendance?.check_in
            ? <Btn variant="success" icon="check" onClick={handleCheckIn} disabled={checkingIn}>Check In</Btn>
            : !attendance?.check_out
            ? <Btn variant="danger" onClick={handleCheckOut} disabled={checkingIn}>Check Out</Btn>
            : <Badge type="success">✓ Signed out today</Badge>
          }
          {attendance?.check_in && <span style={{ fontSize: 12, color: 'var(--text-muted)', alignSelf: 'center' }}>
            In: {new Date(attendance.check_in).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            {attendance.check_out && ` → Out: ${new Date(attendance.check_out).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
          </span>}
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <KpiCard label="Tasks done" value={taskDone} delta="Completed" icon="tasks" color="#1baf7a" deltaType="up"/>
        <KpiCard label="Open tasks" value={taskOpen} icon="tasks" color="#eda100"/>
        <KpiCard label="Storage used" value={`${storageGB}GB`} delta={`of 2GB · ${storagePct}%`} icon="files" color="#2a78d6" deltaType={storagePct > 80 ? 'down' : 'neutral'}/>
        <KpiCard label="Payslip" value={data?.payslip ? `₹${data.payslip.net_pay?.toLocaleString()}` : 'N/A'} delta="Last payroll" icon="finance" color="#4a3aa7"/>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>

        {/* Task kanban mini */}
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600 }}>My tasks</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            {['todo', 'in_progress', 'done'].map(status => (
              <div key={status}>
                <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 8 }}>
                  {status.replace('_', ' ')}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {tasks.filter(t => t.status === status).slice(0, 4).map(t => (
                    <div key={t.id} style={{ background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 10px' }}>
                      <p style={{ fontSize: 11, margin: 0, fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.4 }}>{t.title.slice(0, 40)}</p>
                      <Badge type={t.priority === 'high' ? 'danger' : t.priority === 'medium' ? 'warning' : 'default'}>{t.priority}</Badge>
                    </div>
                  ))}
                  {tasks.filter(t => t.status === status).length === 0 && (
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>None</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Storage */}
          <Card padding={16}>
            <h3 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600 }}>Storage</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>{storageGB} GB used</span><span>2 GB total</span>
            </div>
            <div style={{ height: 8, background: 'var(--surface-0)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${storagePct}%`, background: storagePct > 80 ? '#e34948' : storagePct > 60 ? '#eda100' : '#1baf7a', borderRadius: 4, transition: 'width 0.5s' }}/>
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '6px 0 0' }}>{storagePct}% of 2GB used · {(2 - storageUsed / 1024 ** 3).toFixed(2)}GB free</p>
          </Card>

          {/* Attendance this month */}
          <Card padding={16}>
            <h3 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600 }}>This month attendance</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {(data?.attendance || []).map(a => (
                <div key={a.status} style={{ background: 'var(--surface-1)', borderRadius: 6, padding: '8px 10px' }}>
                  <p style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{a.count}</p>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', textTransform: 'capitalize' }}>{a.status}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Leave balance */}
          <Card padding={16}>
            <h3 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600 }}>Leave requests</h3>
            {(data?.leave || []).slice(0, 4).map((l, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                <span style={{ color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{l.type} ({l.status})</span>
                <span style={{ fontWeight: 600 }}>{l.count}</span>
              </div>
            ))}
            {(!data?.leave?.length) && <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>No leave requests</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── Tasks Panel ─────────────────────────────────────────────────────────────
function TasksPanel({ user }) {
  const { tasks: storeTasks, setTasks, updateTask, removeTask, addTask } = useStore();
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [filter, setFilter] = useState({ status: '', priority: '', search: '' });
  const [form, setForm] = useState({ title: '', description: '', assignee_id: '', priority: 'medium', project: '', due_date: '', ai_label: '' });
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    const params = user.role === 'admin' ? {} : { assignee_id: user.id };
    api.tasks.list({ ...params, limit: 500 }).then(t => { setTasks(t || []); setLoading(false); });
    if (user.role === 'admin') api.users.list({ limit: 100 }).then(r => setAllUsers(r?.users || []));
  }, []);

  const filtered = storeTasks.filter(t =>
    (!filter.status || t.status === filter.status) &&
    (!filter.priority || t.priority === filter.priority) &&
    (!filter.search || t.title.toLowerCase().includes(filter.search.toLowerCase()))
  );

  const kanbanCols = ['todo', 'in_progress', 'review', 'done'];
  const [view, setView] = useState('kanban');

  async function createTask() {
    if (!form.title) return alert('Title required');
    try {
      const r = await api.tasks.create({ ...form, assignee_id: form.assignee_id || user.id });
      addTask({ ...form, id: r.id, assignee_id: form.assignee_id || user.id, status: 'todo', assignee_name: user.name, created_at: new Date().toISOString() });
      setModal(false);
      setForm({ title: '', description: '', assignee_id: '', priority: 'medium', project: '', due_date: '', ai_label: '' });
    } catch (e) { alert(e.message); }
  }

  async function changeStatus(id, status) {
    await api.tasks.update(id, { status });
    updateTask(id, { status });
  }

  const statusColor = { todo: '#eda100', in_progress: '#2a78d6', review: '#4a3aa7', done: '#1baf7a' };
  const priorityType = { low: 'default', medium: 'warning', high: 'danger', critical: 'critical' };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <Input icon="search" placeholder="Search tasks..." value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))} style={{ width: 220 }}/>
        <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}
          style={{ padding: '8px 12px', background: 'var(--surface-2)', border: '1px solid var(--border-strong)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit' }}>
          <option value="">All status</option>
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="review">Review</option>
          <option value="done">Done</option>
        </select>
        <select value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}
          style={{ padding: '8px 12px', background: 'var(--surface-2)', border: '1px solid var(--border-strong)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit' }}>
          <option value="">All priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <Btn variant={view === 'kanban' ? 'primary' : 'secondary'} size="sm" onClick={() => setView('kanban')}>Kanban</Btn>
          <Btn variant={view === 'list' ? 'primary' : 'secondary'} size="sm" onClick={() => setView('list')}>List</Btn>
          <Btn variant="primary" icon="plus" onClick={() => setModal(true)}>New task</Btn>
        </div>
      </div>

      {view === 'kanban' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, alignItems: 'start' }}>
          {kanbanCols.map(col => (
            <div key={col} style={{ background: 'var(--surface-1)', borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor[col] }}/>
                  <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>{col.replace('_', ' ')}</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{filtered.filter(t => t.status === col).length}</span>
              </div>
              <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6, minHeight: 80 }}>
                {filtered.filter(t => t.status === col).map(task => (
                  <div key={task.id} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
                    <p style={{ fontSize: 12, fontWeight: 500, margin: '0 0 8px', lineHeight: 1.4, color: 'var(--text-primary)' }}>{task.title}</p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <Badge type={priorityType[task.priority]}>{task.priority}</Badge>
                      {task.assignee_name && <Avatar user={{ name: task.assignee_name }} size={20}/>}
                    </div>
                    {task.due_date && <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '6px 0 0' }}>Due: {task.due_date}</p>}
                    <select value={task.status} onChange={e => changeStatus(task.id, e.target.value)}
                      style={{ marginTop: 8, width: '100%', padding: '4px 6px', fontSize: 10, background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-secondary)', fontFamily: 'inherit' }}>
                      {kanbanCols.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card padding={0}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface-1)', borderBottom: '1px solid var(--border)' }}>
                  {['Title', 'Assignee', 'Project', 'Priority', 'Status', 'Due date', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 500, maxWidth: 240 }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span></td>
                    <td style={{ padding: '10px 14px' }}><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Avatar user={{ name: t.assignee_name }} size={22}/><span style={{ fontSize: 12 }}>{t.assignee_name}</span></div></td>
                    <td style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-muted)' }}>{t.project || '—'}</td>
                    <td style={{ padding: '10px 14px' }}><Badge type={priorityType[t.priority]}>{t.priority}</Badge></td>
                    <td style={{ padding: '10px 14px' }}>
                      <select value={t.status} onChange={e => changeStatus(t.id, e.target.value)}
                        style={{ padding: '3px 6px', fontSize: 11, background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 4, color: statusColor[t.status], fontFamily: 'inherit', fontWeight: 600 }}>
                        {kanbanCols.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-muted)' }}>{t.due_date || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <Btn size="sm" variant="ghost" icon="trash" onClick={async () => { if (confirm('Delete task?')) { await api.tasks.delete(t.id); removeTask(t.id); } }}/>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Create task">
        <Input label="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title"/>
        <Textarea label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Detailed description..."/>
        {user.role === 'admin' && (
          <Select label="Assign to" value={form.assignee_id} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value }))}
            options={[{ value: '', label: 'Assign to myself' }, ...allUsers.map(u => ({ value: u.id, label: u.name + ' — ' + u.department }))]}/>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Select label="Priority" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} options={['low', 'medium', 'high', 'critical']}/>
          <Input label="Due date" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}/>
        </div>
        <Input label="Project" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))} placeholder="Project name"/>
        <Select label="AI label (Phase 1 data)" value={form.ai_label} onChange={e => setForm(f => ({ ...f, ai_label: e.target.value }))}
          options={[{ value: '', label: '— Unlabeled —' }, 'BD_OUTREACH', 'OPS_SETUP', 'RESEARCH_INTEL', 'MARKETING_CONTENT', 'LEGAL_COMPLIANCE', 'TECH_INFRA', 'FINANCE_ADMIN']}/>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={createTask}>Create task</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ── Mail Panel ──────────────────────────────────────────────────────────────
function MailPanel({ user }) {
  const [folder, setFolder] = useState('inbox');
  const [mails, setMails] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [compose, setCompose] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [form, setForm] = useState({ to_ids: [], subject: '', body: '', cc_ids: [] });
  const [toInput, setToInput] = useState('');

  useEffect(() => {
    loadMail();
    api.users.list({ limit: 200 }).then(r => setAllUsers(r?.users || []));
  }, [folder]);

  async function loadMail() {
    setLoading(true);
    try {
      const data = folder === 'inbox' ? await api.mail.inbox() : await api.mail.sent();
      setMails(Array.isArray(data) ? data : []);
    } catch { setMails([]); }
    setLoading(false);
  }

  async function readMail(m) {
    setSelected(m);
    if (!m.is_read && folder === 'inbox') {
      await api.mail.markRead(m.id);
      setMails(prev => prev.map(x => x.id === m.id ? { ...x, is_read: 1 } : x));
    }
  }

  async function sendMail() {
    if (!form.to_ids.length || !form.subject || !form.body) return alert('To, subject, and body required');
    try {
      await api.mail.send(form);
      setCompose(false);
      setForm({ to_ids: [], subject: '', body: '', cc_ids: [] });
      if (folder === 'sent') loadMail();
      alert('Mail sent!');
    } catch (e) { alert(e.message); }
  }

  function addRecipient(userId) {
    if (!form.to_ids.includes(userId)) setForm(f => ({ ...f, to_ids: [...f.to_ids, userId] }));
    setToInput('');
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 140px)', gap: 0, border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface-2)' }}>
      {/* Folder pane */}
      <div style={{ width: 160, borderRight: '1px solid var(--border)', padding: '12px 8px', background: 'var(--surface-1)', flexShrink: 0 }}>
        <Btn variant="primary" icon="plus" size="sm" onClick={() => setCompose(true)} style={{ width: '100%', marginBottom: 12, justifyContent: 'center' }}>Compose</Btn>
        {[{ id: 'inbox', label: 'Inbox' }, { id: 'sent', label: 'Sent' }].map(f => (
          <button key={f.id} onClick={() => setFolder(f.id)}
            style={{ width: '100%', padding: '8px 10px', textAlign: 'left', background: folder === f.id ? 'var(--accent-light)' : 'transparent',
              border: 'none', borderRadius: 6, fontSize: 13, color: folder === f.id ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: folder === f.id ? 500 : 400, marginBottom: 2 }}>
            {f.label}
            {f.id === 'inbox' && <span style={{ float: 'right', fontSize: 11, color: 'var(--text-muted)' }}>{mails.filter(m => !m.is_read).length || ''}</span>}
          </button>
        ))}
      </div>

      {/* Mail list */}
      <div style={{ width: 300, borderRight: '1px solid var(--border)', overflowY: 'auto', flexShrink: 0 }}>
        {loading ? <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 13 }}>Loading...</div>
        : mails.length === 0 ? <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 13 }}>No messages</div>
        : mails.map(m => (
          <div key={m.id} onClick={() => readMail(m)}
            style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
              background: selected?.id === m.id ? 'var(--accent-light)' : m.is_read ? 'transparent' : 'var(--surface-1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ fontSize: 12, fontWeight: m.is_read ? 400 : 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
                {folder === 'inbox' ? m.from_name : 'To: ' + (JSON.parse(m.to_ids || '[]').length) + ' recipients'}
              </span>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>{new Date(m.created_at).toLocaleDateString()}</span>
            </div>
            <p style={{ fontSize: 12, fontWeight: m.is_read ? 400 : 600, margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>{m.subject}</p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.body?.slice(0, 60)}</p>
          </div>
        ))}
      </div>

      {/* Read pane */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        {!selected ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 10, color: 'var(--text-muted)' }}>
            <Ic name="mail" size={40}/>
            <p style={{ margin: 0, fontSize: 14 }}>Select a message to read</p>
          </div>
        ) : (
          <div>
            <h2 style={{ fontSize: 18, margin: '0 0 12px', fontWeight: 600 }}>{selected.subject}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
              <Avatar user={{ name: selected.from_name }} size={36}/>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{selected.from_name}</p>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>{new Date(selected.created_at).toLocaleString()}</p>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <Btn size="sm" variant="secondary" icon="star" onClick={() => api.mail.star(selected.id)}>Star</Btn>
                <Btn size="sm" variant="primary" onClick={() => { setCompose(true); setForm(f => ({ ...f, subject: 'Re: ' + selected.subject })); }}>Reply</Btn>
                <Btn size="sm" variant="danger" icon="trash" onClick={async () => { await api.mail.trash(selected.id); setMails(prev => prev.filter(m => m.id !== selected.id)); setSelected(null); }}/>
              </div>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{selected.body}</div>
          </div>
        )}
      </div>

      {/* Compose modal */}
      <Modal open={compose} onClose={() => setCompose(false)} title="New message" width={600}>
        <div>
          <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>To</label>
          <div style={{ border: '1px solid var(--border-strong)', borderRadius: 8, padding: 6, background: 'var(--surface-2)', display: 'flex', flexWrap: 'wrap', gap: 4, minHeight: 42, cursor: 'text' }}>
            {form.to_ids.map(id => {
              const u = allUsers.find(x => x.id === id);
              return <span key={id} style={{ background: 'var(--accent-light)', color: 'var(--accent)', border: '1px solid var(--accent-border)', borderRadius: 4, padding: '2px 8px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                {u?.name || id}
                <button onClick={() => setForm(f => ({ ...f, to_ids: f.to_ids.filter(x => x !== id) }))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0, fontSize: 12 }}>×</button>
              </span>;
            })}
            <input value={toInput} onChange={e => setToInput(e.target.value)} placeholder="Search employee..."
              style={{ border: 'none', outline: 'none', fontSize: 13, background: 'transparent', color: 'var(--text-primary)', minWidth: 120, fontFamily: 'inherit' }}/>
          </div>
          {toInput && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, background: 'var(--surface-2)', marginTop: 4, maxHeight: 160, overflowY: 'auto' }}>
              {allUsers.filter(u => u.name.toLowerCase().includes(toInput.toLowerCase()) && !form.to_ids.includes(u.id)).slice(0, 8).map(u => (
                <div key={u.id} onClick={() => addRecipient(u.id)}
                  style={{ padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <Avatar user={u} size={24}/>{u.name} <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{u.department}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <Input label="Subject" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="Email subject"/>
        <Textarea label="Message" value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Write your message..." style={{ minHeight: 160 }}/>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn variant="secondary" onClick={() => setCompose(false)}>Cancel</Btn>
          <Btn variant="primary" icon="mail" onClick={sendMail}>Send</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ── Chat Panel ──────────────────────────────────────────────────────────────
function ChatPanel({ user }) {
  const socket = getSocket();
  const { channels, messages: storeMessages, setChannels, setMessages, prependMessages, addMessage, activeChannelId, setActiveChannel, typingUsers } = useStore();
  const [allUsers, setAllUsers] = useState([]);
  const [msgInput, setMsgInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [newChan, setNewChan] = useState(false);
  const [chanForm, setChanForm] = useState({ name: '', type: 'public', description: '' });
  const msgEndRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    api.chat.channels().then(c => setChannels(c || []));
    api.users.list({ limit: 200 }).then(r => setAllUsers(r?.users || []));
  }, []);

  useEffect(() => {
    if (activeChannelId) {
      socket?.emit('join:channel', activeChannelId);
      loadMessages(activeChannelId);
    }
  }, [activeChannelId]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [storeMessages[activeChannelId]?.length]);

  async function loadMessages(channelId) {
    setLoading(true);
    const msgs = await api.chat.messages(channelId);
    setMessages(channelId, msgs || []);
    setLoading(false);
  }

  async function sendMsg() {
    if (!msgInput.trim() || !activeChannelId) return;
    const text = msgInput;
    setMsgInput('');
    socket?.emit('typing:stop', { channel_id: activeChannelId });
    await api.chat.send(activeChannelId, text);
  }

  function handleTyping() {
    if (!socket || !activeChannelId) return;
    socket.emit('typing:start', { channel_id: activeChannelId });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => socket.emit('typing:stop', { channel_id: activeChannelId }), 2000);
  }

  async function startDM(userId) {
    const { id } = await api.chat.createDM(userId);
    const chans = await api.chat.channels();
    setChannels(chans);
    setActiveChannel(id);
  }

  const currentMsgs = storeMessages[activeChannelId] || [];
  const currentChannel = channels.find(c => c.id === activeChannelId);
  const typing = activeChannelId ? typingUsers[activeChannelId] || {} : {};
  const typingNames = Object.values(typing).filter(n => n !== user.name);

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 140px)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface-2)' }}>
      {/* Sidebar */}
      <div style={{ width: 240, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface-1)', flexShrink: 0 }}>
        <div style={{ padding: '12px 12px 8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Channels</span>
            <button onClick={() => setNewChan(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}><Ic name="plus" size={14}/></button>
          </div>
          {channels.filter(c => c.type !== 'direct').map(c => (
            <button key={c.id} onClick={() => setActiveChannel(c.id)}
              style={{ width: '100%', padding: '6px 8px', textAlign: 'left', background: activeChannelId === c.id ? 'var(--accent-light)' : 'transparent',
                border: 'none', borderRadius: 6, fontSize: 13, color: activeChannelId === c.id ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', marginBottom: 1 }}>
              # {c.name}
            </button>
          ))}
        </div>
        <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border)' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Direct messages</span>
          {allUsers.filter(u => u.id !== user.id).slice(0, 15).map(u => (
            <button key={u.id} onClick={() => startDM(u.id)}
              style={{ width: '100%', padding: '5px 8px', textAlign: 'left', background: 'transparent', border: 'none', borderRadius: 6,
                fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 1 }}>
              <Avatar user={u} size={18}/>{u.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Chat window */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {!activeChannelId ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexDirection: 'column', gap: 10 }}>
            <Ic name="chat" size={40}/><p style={{ margin: 0, fontSize: 14 }}>Select a channel or DM</p>
          </div>
        ) : (
          <>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface-2)' }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{currentChannel?.type === 'direct' ? '@ Direct message' : `# ${currentChannel?.name}`}</p>
              {currentChannel?.description && <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{currentChannel.description}</p>}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {loading && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading messages...</p>}
              {currentMsgs.map((m, i) => {
                const isMe = m.sender_id === user.id;
                const showAvatar = i === 0 || currentMsgs[i - 1]?.sender_id !== m.sender_id;
                return (
                  <div key={m.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexDirection: isMe ? 'row-reverse' : 'row' }}>
                    {showAvatar ? <Avatar user={{ name: m.sender_name }} size={30}/> : <div style={{ width: 30, flexShrink: 0 }}/>}
                    <div style={{ maxWidth: '70%' }}>
                      {showAvatar && <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 3px', textAlign: isMe ? 'right' : 'left' }}>{m.sender_name}</p>}
                      <div style={{ background: isMe ? 'var(--accent)' : 'var(--surface-1)', color: isMe ? '#fff' : 'var(--text-primary)',
                        padding: '8px 12px', borderRadius: isMe ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                        fontSize: 13, lineHeight: 1.55, border: `1px solid ${isMe ? 'transparent' : 'var(--border)'}` }}>
                        {m.body}
                      </div>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '3px 0 0', textAlign: isMe ? 'right' : 'left' }}>
                        {new Date(m.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
              {typingNames.length > 0 && <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>{typingNames.join(', ')} typing...</p>}
              <div ref={msgEndRef}/>
            </div>
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={msgInput}
                onChange={e => { setMsgInput(e.target.value); handleTyping(); }}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMsg()}
                placeholder={`Message ${currentChannel?.name || ''}...`}
                style={{ flex: 1, padding: '10px 14px', background: 'var(--surface-1)', border: '1px solid var(--border-strong)', borderRadius: 24,
                  color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none' }}/>
              <Btn variant="primary" onClick={sendMsg} size="md">Send</Btn>
            </div>
          </>
        )}
      </div>

      <Modal open={newChan} onClose={() => setNewChan(false)} title="New channel">
        <Input label="Channel name" value={chanForm.name} onChange={e => setChanForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. project-alpha"/>
        <Select label="Type" value={chanForm.type} onChange={e => setChanForm(f => ({ ...f, type: e.target.value }))} options={[{ value: 'public', label: 'Public' }, { value: 'private', label: 'Private' }]}/>
        <Input label="Description" value={chanForm.description} onChange={e => setChanForm(f => ({ ...f, description: e.target.value }))} placeholder="What is this channel for?"/>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn variant="secondary" onClick={() => setNewChan(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={async () => { await api.chat.createChannel(chanForm); const chans = await api.chat.channels(); setChannels(chans); setNewChan(false); }}>Create</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ── SOP Panel ───────────────────────────────────────────────────────────────
function SOPPanel({ user }) {
  const [sops, setSops] = useState([]);
  const [selected, setSelected] = useState(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: '', category: '', department: user.department || '', content: '', tags: [] });
  const [analyzing, setAnalyzing] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => { api.sops.list().then(s => setSops(s || [])); }, []);

  async function selectSop(s) {
    const full = await api.sops.get(s.id);
    setSelected(full);
  }

  async function saveSop() {
    if (!form.title) return alert('Title required');
    try {
      const r = await api.sops.create(form);
      const full = await api.sops.get(r.id);
      setSops(prev => [full, ...prev]);
      setSelected(full);
      setModal(false);
      setForm({ title: '', category: '', department: user.department || '', content: '', tags: [] });
    } catch (e) { alert(e.message); }
  }

  async function updateContent(content) {
    if (!selected) return;
    setSelected(s => ({ ...s, content, error_flags: '[]' }));
    await api.sops.update(selected.id, { content });
  }

  async function analyze() {
    if (!selected) return;
    setAnalyzing(true);
    try {
      const r = await api.sops.analyze(selected.id);
      setSelected(s => ({ ...s, error_flags: JSON.stringify(r.flags) }));
    } catch(e) { alert(e.message); }
    setAnalyzing(false);
  }

  async function updateStatus(status) {
    await api.sops.update(selected.id, { status });
    setSelected(s => ({ ...s, status }));
    setSops(prev => prev.map(s => s.id === selected.id ? { ...s, status } : s));
  }

  const filteredSops = sops.filter(s => s.title.toLowerCase().includes(search.toLowerCase()));
  const flags = selected ? (() => { try { return JSON.parse(selected.error_flags || '[]'); } catch { return []; } })() : [];
  const severityType = { critical: 'critical', error: 'danger', warning: 'warning', info: 'info' };

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 140px)', gap: 0, border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
      {/* SOP list */}
      <div style={{ width: 280, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface-1)', flexShrink: 0 }}>
        <div style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>
          <Btn variant="primary" icon="plus" onClick={() => setModal(true)} style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }}>New SOP</Btn>
          <Input icon="search" placeholder="Search SOPs..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filteredSops.map(s => {
            const f = (() => { try { return JSON.parse(s.error_flags || '[]'); } catch { return []; } })();
            const hasErrors = f.some(x => x.severity === 'error' || x.severity === 'critical');
            return (
              <div key={s.id} onClick={() => selectSop(s)}
                style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', cursor: 'pointer', background: selected?.id === s.id ? 'var(--accent-light)' : 'transparent' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {hasErrors && <span style={{ color: '#e34948', fontSize: 14 }}>⚠</span>}
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Badge type={s.status === 'approved' ? 'success' : s.status === 'review' ? 'warning' : 'default'}>{s.status}</Badge>
                  {s.department && <Badge>{s.department}</Badge>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Editor */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!selected ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexDirection: 'column', gap: 10 }}>
            <Ic name="sop" size={40}/><p style={{ margin: 0, fontSize: 14 }}>Select or create a SOP</p>
          </div>
        ) : (
          <>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{selected.title}</h3>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>v{selected.version} · {selected.author_name} · {selected.department}</p>
              </div>
              <Select value={selected.status} onChange={e => updateStatus(e.target.value)}
                options={[{ value: 'draft', label: 'Draft' }, { value: 'review', label: 'In Review' }, { value: 'approved', label: 'Approved' }, { value: 'archived', label: 'Archived' }]}/>
              <Btn size="sm" variant="secondary" onClick={analyze} disabled={analyzing}>
                {analyzing ? 'Analyzing...' : '🔍 Analyze errors'}
              </Btn>
            </div>

            {/* Error flags */}
            {flags.length > 0 && (
              <div style={{ padding: '8px 20px', borderBottom: '1px solid var(--border)', background: '#eda10008', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 160, overflowY: 'auto' }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#eda100', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>⚠ {flags.length} issue{flags.length !== 1 ? 's' : ''} found</p>
                {flags.map(f => (
                  <div key={f.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <Badge type={severityType[f.severity] || 'default'}>{f.severity}</Badge>
                    <div>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-primary)' }}>{f.message}</p>
                      {f.excerpt && <p style={{ margin: '1px 0 0', fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic' }}>Near: "{f.excerpt}"</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Content editor */}
            <textarea value={selected.content}
              onChange={e => updateContent(e.target.value)}
              placeholder={`Write your SOP content here...

Recommended structure:
1. Purpose
2. Scope
3. Definitions
4. Responsibilities
5. Procedure (numbered steps)
6. References`}
              style={{ flex: 1, padding: 20, background: 'var(--surface-2)', border: 'none', color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', lineHeight: 1.8, resize: 'none', outline: 'none' }}/>
          </>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="New SOP">
        <Input label="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="SOP title"/>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="e.g. Operations"/>
          <Input label="Department" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}/>
        </div>
        <Textarea label="Initial content (optional)" value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} style={{ minHeight: 120 }} placeholder="Start writing or leave blank to write in editor..."/>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={saveSop}>Create SOP</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ── Files Panel ─────────────────────────────────────────────────────────────
function FilesPanel({ user }) {
  const [data, setData] = useState({ files: [], folders: [], storage_used: 0, storage_limit: 2147483648 });
  const [path, setPath] = useState('/');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [newFolder, setNewFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [tab, setTab] = useState('mine');

  const load = useCallback(async (p = '/') => {
    setLoading(true);
    const d = await api.files.list(p, tab === 'shared');
    setData(d);
    setLoading(false);
  }, [tab]);

  useEffect(() => { load(path); }, [path, tab]);

  async function handleUpload(e) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      await api.files.upload(files, path);
      load(path);
    } catch(err) { alert(err.message); }
    setUploading(false);
    e.target.value = '';
  }

  async function createFolder() {
    if (!folderName) return;
    await api.files.createFolder(folderName, path);
    setNewFolder(false);
    setFolderName('');
    load(path);
  }

  const storageGB = (data.storage_used / 1024 ** 3).toFixed(2);
  const storagePct = Math.round((data.storage_used / data.storage_limit) * 100);
  const pathParts = path.split('/').filter(Boolean);

  const icons = { 'application/pdf': '📄', 'image/': '🖼️', 'video/': '🎬', 'audio/': '🎵', 'text/': '📝', 'application/zip': '📦' };
  function fileIcon(mime = '') { return Object.entries(icons).find(([k]) => mime.startsWith(k))?.[1] || '📎'; }
  function fmtSize(bytes) { if (bytes > 1024**2) return (bytes/1024**2).toFixed(1) + ' MB'; return Math.round(bytes/1024) + ' KB'; }

  return (
    <div>
      {/* Storage bar */}
      <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Storage used</span>
          <span style={{ color: storagePct > 80 ? '#e34948' : 'var(--text-muted)' }}>{storageGB} GB / 2 GB ({storagePct}%)</span>
        </div>
        <div style={{ height: 6, background: 'var(--surface-0)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${storagePct}%`, background: storagePct > 80 ? '#e34948' : storagePct > 60 ? '#eda100' : '#2a78d6', borderRadius: 3, transition: 'width 0.5s' }}/>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 1, background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
          {['mine', 'shared'].map(t => (
            <button key={t} onClick={() => { setTab(t); setPath('/'); }}
              style={{ padding: '7px 14px', background: tab === t ? 'var(--accent)' : 'transparent', color: tab === t ? '#fff' : 'var(--text-secondary)', border: 'none', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', fontWeight: tab === t ? 500 : 400 }}>
              {t === 'mine' ? 'My files' : 'Shared with me'}
            </button>
          ))}
        </div>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
          <button onClick={() => setPath('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)', fontSize: 12, fontFamily: 'inherit' }}>Root</button>
          {pathParts.map((p, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>/</span>
              <button onClick={() => setPath('/' + pathParts.slice(0, i + 1).join('/'))}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: i === pathParts.length - 1 ? 'var(--text-primary)' : 'var(--accent)', fontSize: 12, fontFamily: 'inherit' }}>{p}</button>
            </span>
          ))}
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <Btn size="sm" variant="secondary" icon="folder" onClick={() => setNewFolder(true)}>New folder</Btn>
          <label style={{ cursor: 'pointer' }}>
            <input type="file" multiple style={{ display: 'none' }} onChange={handleUpload} disabled={uploading}/>
            <Btn size="sm" variant="primary" icon="upload" disabled={uploading}>{uploading ? 'Uploading...' : 'Upload files'}</Btn>
          </label>
        </div>
      </div>

      {loading ? <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading...</p> :
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
        {/* Back */}
        {path !== '/' && (
          <div onClick={() => setPath(path.split('/').slice(0, -1).join('/') || '/')}
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 28 }}>⬆️</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Back</span>
          </div>
        )}
        {/* Folders */}
        {data.folders?.map(f => (
          <div key={f.id} onClick={() => setPath(f.path)}
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transition: 'border-color 0.15s' }}>
            <span style={{ fontSize: 28 }}>📁</span>
            <span style={{ fontSize: 12, fontWeight: 500, textAlign: 'center', color: 'var(--text-primary)', wordBreak: 'break-word' }}>{f.name}</span>
          </div>
        ))}
        {/* Files */}
        {data.files?.map(f => (
          <div key={f.id}
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 28 }}>{fileIcon(f.mime_type)}</span>
            <span style={{ fontSize: 11, fontWeight: 500, textAlign: 'center', color: 'var(--text-primary)', wordBreak: 'break-word', width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.original_name}>{f.original_name}</span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{fmtSize(f.size)}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <a href={`http://localhost:3001${f.path}`} download target="_blank" rel="noreferrer">
                <Btn size="sm" variant="ghost" icon="download"/>
              </a>
              <Btn size="sm" variant="ghost" icon="trash" onClick={async () => { if (confirm('Delete file?')) { await api.files.delete(f.id); load(path); } }}/>
            </div>
          </div>
        ))}
        {data.folders?.length === 0 && data.files?.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 13 }}>
            <Ic name="folder" size={36}/><br/>Empty folder. Upload files or create a folder.
          </div>
        )}
      </div>}

      <Modal open={newFolder} onClose={() => setNewFolder(false)} title="New folder">
        <Input label="Folder name" value={folderName} onChange={e => setFolderName(e.target.value)} placeholder="Folder name"/>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn variant="secondary" onClick={() => setNewFolder(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={createFolder}>Create</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ── Settings Panel ──────────────────────────────────────────────────────────
function SettingsPanel({ user }) {
  const { theme, accentColor, setTheme, setAccentColor, updateUser } = useStore();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '', designation: user?.designation || '' });
  const [pwForm, setPwForm] = useState({ current: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const ACCENTS = ['#2a78d6','#1baf7a','#eda100','#e34948','#4a3aa7','#e87ba4','#eb6834','#008300'];

  async function saveProfile() {
    setSaving(true);
    try {
      await api.users.update(user.id, form);
      updateUser(form);
      alert('Profile saved');
    } catch(e) { alert(e.message); }
    setSaving(false);
  }

  async function savePassword() {
    if (pwForm.newPassword !== pwForm.confirm) return alert('Passwords do not match');
    if (pwForm.newPassword.length < 6) return alert('Minimum 6 characters');
    try {
      await api.auth.changePassword(pwForm.current, pwForm.newPassword);
      alert('Password changed');
      setPwForm({ current: '', newPassword: '', confirm: '' });
    } catch(e) { alert(e.message); }
  }

  async function handleAvatarChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    try {
      const r = await api.users.uploadAvatar(user.id, file);
      updateUser({ avatar_url: r.url });
    } catch(e) { alert(e.message); }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 900 }}>

      {/* Profile */}
      <Card>
        <h3 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 600 }}>Profile</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
          <div style={{ position: 'relative' }}>
            <Avatar user={{ ...user, avatar_url: avatarPreview || user?.avatar_url }} size={64}/>
            <label style={{ position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid var(--surface-2)' }}>
              <Ic name="edit" size={11} style={{ color: '#fff' }}/>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange}/>
            </label>
          </div>
          <div>
            <p style={{ margin: 0, fontWeight: 600, fontSize: 15 }}>{user?.name}</p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{user?.email}</p>
            <Badge type="info">{user?.role}</Badge>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}/>
          <Input label="Phone" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 ..."/>
          <Input label="Designation" value={form.designation || ''} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))}/>
          <Textarea label="Bio" value={form.bio || ''} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Tell us about yourself..."/>
          <Btn variant="primary" onClick={saveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</Btn>
        </div>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Appearance */}
        <Card>
          <h3 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 600 }}>Appearance</h3>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 8px' }}>Theme</p>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {['light', 'dark'].map(t => (
              <button key={t} onClick={() => setTheme(t)}
                style={{ flex: 1, padding: '10px', borderRadius: 8, border: `2px solid ${theme === t ? 'var(--accent)' : 'var(--border)'}`, background: t === 'dark' ? '#1a1a2e' : '#fff', color: t === 'dark' ? '#fff' : '#000', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: theme === t ? 600 : 400 }}>
                {t === 'light' ? '☀️ Light' : '🌙 Dark'}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 8px' }}>Accent color</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ACCENTS.map(c => (
              <button key={c} onClick={() => setAccentColor(c)}
                style={{ width: 32, height: 32, borderRadius: '50%', background: c, border: `3px solid ${accentColor === c ? c : 'transparent'}`, outline: `2px solid ${accentColor === c ? c : 'transparent'}`, outlineOffset: 2, cursor: 'pointer' }}/>
            ))}
          </div>
        </Card>

        {/* Password */}
        <Card>
          <h3 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 600 }}>Change password</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Input label="Current password" type="password" value={pwForm.current} onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))}/>
            <Input label="New password" type="password" value={pwForm.newPassword} onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}/>
            <Input label="Confirm new password" type="password" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}/>
            <Btn variant="primary" onClick={savePassword}>Update password</Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── Placeholder panels ──────────────────────────────────────────────────────
function PlaceholderPanel({ title, icon, description }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 400, gap: 12, color: 'var(--text-muted)' }}>
      <Ic name={icon} size={48}/>
      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500 }}>{title}</h3>
      <p style={{ margin: 0, fontSize: 13 }}>{description}</p>
    </div>
  );
}

// ── Login Screen ────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    if (!form.email || !form.password) return setError('Email and password required');
    setLoading(true); setError('');
    try {
      const r = await api.auth.login(form.email, form.password);
      api.setToken(r.token);
      onLogin(r.user, r.token);
    } catch(e) { setError(e.message || 'Login failed'); }
    setLoading(false);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-0)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px', width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 48, height: 48, background: 'var(--accent)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><rect x="2" y="2" width="9" height="9" rx="2"/><rect x="13" y="2" width="9" height="9" rx="2"/><rect x="2" y="13" width="9" height="9" rx="2"/><rect x="13" y="13" width="9" height="9" rx="2" opacity="0.6"/></svg>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>WorkOS</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Corridor One X — Company Operating System</p>
        </div>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="you@corridoronex.com" icon="person"/>
          <Input label="Password" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" icon="eye"/>
          {error && <p style={{ color: '#e34948', fontSize: 12, margin: 0, background: '#e3494810', padding: '8px 12px', borderRadius: 6 }}>{error}</p>}
          <Btn variant="primary" size="lg" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in →'}
          </Btn>
        </form>
        <div style={{ marginTop: 20, padding: 14, background: 'var(--surface-1)', borderRadius: 8 }}>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 8px', fontWeight: 600 }}>Demo accounts</p>
          {[['vaishak@corridoronex.com', 'CEO / Admin'], ['ruban@corridoronex.com', 'Co-Director'], ['bd@corridoronex.com', 'BD Associate']].map(([email, label]) => (
            <button key={email} onClick={() => setForm({ email, password: 'c1x2025' })}
              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '5px 8px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--accent)', fontFamily: 'inherit', borderRadius: 4 }}>
              {label} — {email}
            </button>
          ))}
          <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '6px 0 0' }}>Password: c1x2025</p>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
// ── ROOT APP ───────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════
export default function App() {
  useTheme();
  const { user, token, setAuth, logout, sidebarCollapsed, setSidebarCollapsed, activeModule, setActiveModule, notifications, unreadCount, markAllRead } = useStore();
  const [ready, setReady] = useState(false);

  // Initialize socket
  useSocket();

  // Restore session
  useEffect(() => {
    const savedToken = localStorage.getItem('workos_token');
    if (savedToken && !user) {
      api.setToken(savedToken);
      api.auth.me().then(u => {
        setAuth(u, savedToken);
        setReady(true);
      }).catch(() => {
        localStorage.removeItem('workos_token');
        setReady(true);
      });
    } else {
      setReady(true);
    }
  }, []);

  // Load notifications
  useEffect(() => {
    if (!user) return;
    api.notifications.list().then(r => {
      if (r) {
        const { setNotifications } = useStore.getState();
        setNotifications(r.notifications || [], r.unread || 0);
      }
    });
  }, [user]);

  if (!ready) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-0)' }}>
      <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading WorkOS...</div>
    </div>
  );

  if (!user || !token) return (
    <LoginScreen onLogin={(u, t) => { api.setToken(t); setAuth(u, t); }}/>
  );

  const isAdmin = user.role === 'admin';
  const nav = isAdmin ? ADMIN_NAV : EMP_NAV;

  const moduleLabels = {
    dashboard: isAdmin ? 'Admin Dashboard' : 'My Dashboard',
    tasks: 'Workflow', hr: 'HR & People', mail: 'Internal Mail',
    chat: 'Messages', sop: 'Standard Operating Procedures',
    files: 'File Storage', vendors: 'Vendors & Partners',
    finance: 'Finance & Treasury', inventory: 'Inventory',
    analytics: 'Analytics', settings: 'Settings', leave: 'Leave Management', calendar: 'Calendar',
  };

  function renderModule() {
    switch (activeModule) {
      case 'dashboard': return isAdmin ? <AdminDashboard user={user}/> : <EmployeeDashboard user={user}/>;
      case 'tasks': return <TasksPanel user={user}/>;
      case 'mail': return <MailPanel user={user}/>;
      case 'chat': return <ChatPanel user={user}/>;
      case 'sop': return <SOPPanel user={user}/>;
      case 'files': return <FilesPanel user={user}/>;
      case 'settings': return <SettingsPanel user={user}/>;
      case 'hr': return <PlaceholderPanel title="HR & People" icon="hr" description="Employee database, attendance, payroll — backend fully connected"/>;
      case 'vendors': return <PlaceholderPanel title="Vendors & Partners" icon="vendors" description="Third-party coordination — API at /api/vendors"/>;
      case 'finance': return <PlaceholderPanel title="Finance & Treasury" icon="finance" description="Transactions, invoices, payroll — API at /api/finance"/>;
      case 'inventory': return <PlaceholderPanel title="Inventory" icon="inventory" description="Stock management — API at /api/inventory"/>;
      case 'analytics': return <PlaceholderPanel title="Analytics" icon="analytics" description="System-wide insights — API at /api/analytics"/>;
      case 'leave': return <PlaceholderPanel title="Leave Management" icon="calendar" description="Submit and manage leave — API at /api/leave"/>;
      case 'calendar': return <PlaceholderPanel title="Calendar" icon="calendar" description="Team scheduling — connect to Google Calendar or build with /api/tasks"/>;
      default: return <PlaceholderPanel title={activeModule} icon="info" description="Module available"/>;
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--surface-0)', color: 'var(--text-primary)' }}>
      <Sidebar nav={nav} activeModule={activeModule} onNavigate={setActiveModule} user={user}
        unreadMail={useStore.getState().unreadMail} unreadMsgs={0}
        collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}/>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Topbar title={moduleLabels[activeModule] || activeModule} user={user}
          notifications={notifications} unreadCount={unreadCount}
          onLogout={logout} onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
          onNotifRead={() => { api.notifications.readAll(); markAllRead(); }}/>
        <main style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
          {renderModule()}
        </main>
      </div>
    </div>
  );
}
