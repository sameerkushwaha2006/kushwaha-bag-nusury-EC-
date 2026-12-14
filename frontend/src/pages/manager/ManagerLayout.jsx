import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useManagerAuth } from '../../context/AuthContexts';

// ─────────────────────────────────────
// MANAGER LOGIN PAGE
// ─────────────────────────────────────
export function ManagerLoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useManagerAuth();
  const navigate = useNavigate();
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(form.email, form.password); navigate('/manager/dashboard'); }
    catch (err) { setError(err.response?.data?.message || 'Login fail hua'); }
    finally { setLoading(false); }
  };

  return (
    <div className="access-page" style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 30% 50%, rgba(201,168,76,0.08) 0%, transparent 60%), var(--bg)',
      padding: 16, position: 'relative', overflow: 'hidden'
    }}>
      <style>{`
        .login-container { width: 100%; max-width: 420px; z-index: 10; }
        .login-card { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 36px 32px; box-shadow: 0 24px 64px rgba(0,0,0,0.4); }
        @media (max-width: 480px) {
          .login-card { padding: 28px 20px; }
          .login-emoji { font-size: 40px !important; }
          .login-title { font-size: 24px !important; }
        }
      `}</style>

      {/* Decorative Elements */}
      <div style={{ position: 'absolute', top: '5%', left: '0%', fontSize: 'clamp(80px, 15vw, 120px)', opacity: 0.03, transform: 'rotate(-20deg)', pointerEvents: 'none' }}>🌿</div>
      <div style={{ position: 'absolute', bottom: '5%', right: '0%', fontSize: 'clamp(60px, 12vw, 100px)', opacity: 0.03, pointerEvents: 'none' }}>📊</div>

      <div className="login-container access-panel">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div className="login-emoji" style={{ fontSize: 48, marginBottom: 8 }}>👨‍💼</div>
          <div className="login-title" style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Manager Portal</div>
          <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>Kushwaha Baag Nursery</div>
        </div>

        <div className="login-card access-card">
          <h2 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Wapas Aao!</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Manager dashboard mein login karo</p>
          
          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
          
          <form onSubmit={submit}>
            <div className="form-group"><label>Email</label>
              <input className="form-control" name="email" type="email" value={form.email} onChange={handle} required placeholder="manager@email.com" />
            </div>
            <div className="form-group"><label>Password</label>
              <input className="form-control" name="password" type="password" value={form.password} onChange={handle} required placeholder="••••••••" />
            </div>
            <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? '⏳ Login...' : '🔐 Login Karo'}
            </button>
          </form>

          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,var(--border),transparent)', margin: '24px 0' }} />
          
          <div style={{ textAlign: 'center', fontSize: 13, display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
            <Link to="/login" style={{ color: 'var(--text-dim)', textDecoration: 'none' }}>← Customer Login</Link>
            <span style={{ color: 'var(--border)' }}>|</span>
            <Link to="/staff/login" style={{ color: 'var(--text-dim)', textDecoration: 'none' }}>Staff Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────
// NAV CONFIG
// ─────────────────────────────────────
const NAV = [
  { to: '/manager/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/manager/staff', icon: '👷', label: 'Staff' },
  { to: '/manager/orders', icon: '📦', label: 'Orders' },
  { to: '/manager/customers', icon: '👥', label: 'Customers' },
  { to: '/manager/analytics', icon: '📈', label: 'Analytics' },
  { to: '/manager/stock', icon: '📉', label: 'Stock' },
  { to: '/manager/notifications', icon: '🔔', label: 'Notifications' },
];

// ─────────────────────────────────────
// MANAGER LAYOUT (Responsive)
// ─────────────────────────────────────
export function ManagerLayout() {
  const { manager, logout } = useManagerAuth();
  const navigate = useNavigate();
  // Hum is state ko desktop mein collapse karne aur mobile mein menu open/close karne dono ke liye use karenge
  const [collapsed, setCollapsed] = useState(false); 
  const doLogout = async () => { if (await logout()) navigate('/manager/login'); };

  return (
    <div className="portal-shell" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg)' }}>
      {/* CSS For Responsiveness - Pure CSS Logic without breaking React state */}
      <style>{`
        .sidebar {
          background: linear-gradient(180deg, #0d1f0f 0%, #0a1a0c 100%);
          border-right: 1px solid rgba(201,168,76,0.15);
          display: flex; flex-direction: column; position: fixed;
          top: 0; left: 0; height: 100vh; z-index: 100;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          overflow: hidden;
        }
        .main-content {
          flex: 1; transition: margin-left 0.3s ease; min-width: 0;
        }
        .mobile-header { display: none; }
        .mobile-overlay { display: none; }

        /* --- DESKTOP VIEW --- */
        @media (min-width: 769px) {
          .sidebar { width: ${collapsed ? '64px' : '220px'}; }
          .main-content { margin-left: ${collapsed ? '64px' : '220px'}; padding: 28px; }
          .desktop-hide { display: none !important; }
          .nav-text { opacity: ${collapsed ? 0 : 1}; display: ${collapsed ? 'none' : 'block'}; }
          .nav-link-item { padding: ${collapsed ? '12px 0' : '12px 20px'}; justify-content: ${collapsed ? 'center' : 'flex-start'}; }
        }

        /* --- MOBILE VIEW --- */
        @media (max-width: 768px) {
          .sidebar {
            width: 280px;
            /* Mobile par default state (false) me hidden rakhenge via transform CSS trick */
            transform: translateX(${collapsed ? '0' : '-100%'});
            box-shadow: ${collapsed ? '4px 0 24px rgba(0,0,0,0.6)' : 'none'};
          }
          .main-content { margin-left: 0; padding: 16px; margin-top: 60px; }
          .mobile-header {
            display: flex; align-items: center; justify-content: space-between;
            position: fixed; top: 0; left: 0; right: 0; height: 60px;
            background: linear-gradient(180deg, #0d1f0f 0%, #0a1a0c 100%);
            border-bottom: 1px solid rgba(201,168,76,0.15);
            padding: 0 16px; z-index: 90;
          }
          .mobile-overlay {
            display: block; position: fixed; inset: 0; background: rgba(0,0,0,0.6);
            backdrop-filter: blur(2px); z-index: 95;
            opacity: ${collapsed ? 1 : 0}; pointer-events: ${collapsed ? 'auto' : 'none'};
            transition: opacity 0.3s ease;
          }
          .mobile-hide { display: none !important; }
          .nav-text { display: block; opacity: 1; }
          .nav-link-item { padding: 14px 20px; justify-content: flex-start; }
        }
      `}</style>

      {/* Mobile Top Navigation Bar */}
      <div className="mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => setCollapsed(!collapsed)} style={{ background: 'transparent', border: 'none', color: 'var(--gold)', fontSize: 24, padding: '4px', cursor: 'pointer' }}>
            ☰
          </button>
          <div style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>🌿 Kushwaha Baag</div>
        </div>
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--bg)', fontSize: 13 }}>
          {manager?.name?.charAt(0).toUpperCase()}
        </div>
      </div>

      {/* Blur Overlay for Mobile when menu is open */}
      <div className="mobile-overlay" onClick={() => setCollapsed(false)} />

      {/* Sidebar */}
      <aside className="sidebar">
        {/* Logo Section */}
        <div style={{ padding: '20px', borderBottom: '1px solid rgba(201,168,76,0.1)', flexShrink: 0, position: 'relative' }}>
          
          {/* Mobile Close Button inside Sidebar */}
          <button className="desktop-hide" onClick={() => setCollapsed(false)} style={{ position: 'absolute', top: 16, right: 16, background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer' }}>✕</button>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className={collapsed ? 'mobile-hide' : ''} style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 17, fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>🌿 Kushwaha Baag</div>
            <div className={collapsed ? 'mobile-hide' : ''} style={{ fontSize: 10, color: 'var(--gold)', letterSpacing: 2, textTransform: 'uppercase' }}>Manager Portal</div>
            
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, justifyContent: collapsed ? 'center' : 'flex-start' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--bg)', fontSize: 13, flexShrink: 0 }}>
                {manager?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="nav-text" style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{manager?.name}</div>
                <div style={{ fontSize: 10, color: 'var(--gold)' }}>Manager</div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} title={n.label} 
              onClick={() => { if(window.innerWidth <= 768) setCollapsed(false); }} // Mobile click pe menu close karega
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 12,
                color: isActive ? 'var(--gold)' : 'rgba(240,237,230,0.6)',
                background: isActive ? 'rgba(201,168,76,0.1)' : 'transparent',
                textDecoration: 'none', fontSize: 13, fontWeight: isActive ? 700 : 400,
                borderLeft: `3px solid ${isActive ? 'var(--gold)' : 'transparent'}`,
                transition: 'all .2s', whiteSpace: 'nowrap',
              })}
              className="nav-link-item"
            >
              <span style={{ fontSize: 18, flexShrink: 0 }}>{n.icon}</span>
              <span className="nav-text">{n.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer Actions */}
        <div style={{ padding: '12px', borderTop: '1px solid rgba(201,168,76,0.1)', flexShrink: 0 }}>
          
          <button className="mobile-hide" onClick={() => setCollapsed(!collapsed)} style={{
            width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.15)',
            borderRadius: 8, padding: '10px 8px', color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: 13, marginBottom: 8, transition: 'all .2s', display: 'flex', justifyContent: 'center', gap: 8
          }} title="Toggle sidebar">
            {collapsed ? '→' : '← Collapse'}
          </button>
          
          <button onClick={doLogout} style={{
            width: '100%', background: 'rgba(229,57,53,0.08)', border: '1px solid rgba(229,57,53,0.2)',
            borderRadius: 8, padding: '10px 8px', color: '#ef9a9a', cursor: 'pointer', 
            fontSize: 13, transition: 'all .2s', display: 'flex', justifyContent: 'center', gap: 8
          }} title="Logout">
            <span>🚪</span>
            <span className="nav-text">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}