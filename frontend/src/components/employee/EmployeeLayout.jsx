import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import './employeeLayout.css';

export default function EmployeeLayout({ title, account, links, logout, loginPath, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const menuButton = useRef(null);
  const main = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  function closeWithEscape(event) {
    if (event.key === 'Escape' && mobileOpen && menuButton.current.getClientRects().length) {
      setMobileOpen(false);
      menuButton.current.focus();
    }
  }

  return (
    <div className={`employee-shell${compact ? ' employee-compact' : ''}`} onKeyDown={closeWithEscape}>
      <a className="employee-skip" href="#employee-content">Skip to content</a>
      <header className="employee-mobile-header">
        <button type="button" ref={menuButton} aria-expanded={mobileOpen} aria-controls="employee-sidebar"
          onClick={() => setMobileOpen(open => !open)}>{mobileOpen ? 'Close menu' : 'Menu'}</button>
        <span>{title}</span>
      </header>
      <aside className={`employee-sidebar${mobileOpen ? ' employee-open' : ''}`} id="employee-sidebar">
        <div className="employee-identity">
          <strong>{title}</strong>
          <span>{account?.name}</span>
        </div>
        <nav aria-label={`${title} navigation`}>
          {links.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} aria-label={label} title={label} onClick={() => {
              if (mobileOpen) {
                setMobileOpen(false);
                main.current.focus();
              }
            }}>
              <span aria-hidden="true">{icon}</span><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="employee-actions">
          <button type="button" className="employee-collapse" aria-expanded={!compact} aria-controls="employee-sidebar"
            aria-label={compact ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCompact(value => !value)}>
            {compact ? '→' : 'Collapse'}
          </button>
          <button type="button" aria-label="Sign out" onClick={() => { logout(); navigate(loginPath); }}>
            <span aria-hidden="true">↪</span><span>Sign out</span>
          </button>
        </div>
      </aside>
      <main id="employee-content" className="employee-content" ref={main} tabIndex={-1}>
        {children || <Outlet />}
      </main>
    </div>
  );
}
