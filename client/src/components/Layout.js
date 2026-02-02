import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
  },
  sidebar: {
    width: '240px',
    background: '#1e293b',
    borderRight: '1px solid #334155',
    display: 'flex',
    flexDirection: 'column',
    padding: '1.5rem 0',
    flexShrink: 0,
  },
  logo: {
    padding: '0 1.5rem',
    marginBottom: '2rem',
  },
  logoTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#f1f5f9',
    margin: 0,
  },
  logoSub: {
    fontSize: '0.75rem',
    color: '#64748b',
    margin: 0,
  },
  nav: {
    flex: 1,
  },
  navLink: (active) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1.5rem',
    color: active ? '#3b82f6' : '#94a3b8',
    background: active ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
    borderLeft: active ? '3px solid #3b82f6' : '3px solid transparent',
    textDecoration: 'none',
    fontSize: '0.9rem',
    fontWeight: active ? 600 : 400,
    transition: 'all 0.15s',
  }),
  userSection: {
    padding: '1rem 1.5rem',
    borderTop: '1px solid #334155',
  },
  userEmail: {
    fontSize: '0.8rem',
    color: '#94a3b8',
    marginBottom: '0.25rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  userRole: {
    fontSize: '0.7rem',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  logoutBtn: {
    marginTop: '0.75rem',
    background: 'none',
    border: '1px solid #334155',
    color: '#94a3b8',
    padding: '0.4rem 0.8rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    cursor: 'pointer',
    width: '100%',
  },
  main: {
    flex: 1,
    overflow: 'auto',
  },
};

function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div style={styles.container} className="layout-container">
      <aside style={styles.sidebar} className="layout-sidebar" role="navigation" aria-label="Main navigation">
        <div style={styles.logo} className="sidebar-logo">
          <h1 style={styles.logoTitle}>Battle Cards</h1>
          <p style={styles.logoSub}>{user?.clientName || 'Competitive Intel'}</p>
        </div>

        <nav style={styles.nav} aria-label="Primary">
          <Link to="/" style={styles.navLink(location.pathname === '/')} aria-current={location.pathname === '/' ? 'page' : undefined}>
            <span aria-hidden="true">💬</span> Ask Questions
          </Link>
          {user?.role === 'admin' && (
            <Link to="/documents" style={styles.navLink(location.pathname === '/documents')} aria-current={location.pathname === '/documents' ? 'page' : undefined}>
              <span aria-hidden="true">📄</span> Documents
            </Link>
          )}
          <Link to="/history" style={styles.navLink(location.pathname === '/history')} aria-current={location.pathname === '/history' ? 'page' : undefined}>
            <span aria-hidden="true">📋</span> History
          </Link>
        </nav>

        <div style={styles.userSection} className="user-section">
          <div style={styles.userEmail}>{user?.email}</div>
          <div style={styles.userRole}>{user?.role === 'admin' ? 'Admin' : 'Sales Rep'}</div>
          <button style={styles.logoutBtn} onClick={logout}>
            Sign Out
          </button>
        </div>
      </aside>

      <main style={styles.main}>{children}</main>
    </div>
  );
}

export default Layout;
