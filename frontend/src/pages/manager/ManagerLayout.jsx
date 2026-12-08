import EmployeeLayout from '../../components/employee/EmployeeLayout';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
    <div style={{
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

      <div className="login-container">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div className="login-emoji" style={{ fontSize: 48, marginBottom: 8 }}>👨‍💼</div>
          <div className="login-title" style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Manager Portal</div>
          <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>Kushwaha Baag Nursery</div>
        </div>

        <div className="login-card">
          <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Wapas Aao!</h2>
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
  { to: '/manager/dashboard', icon: '📊', label: 'Dashboard', permissions: ['reports'] },
  { to: '/manager/coupons', icon: '🎁', label: 'Coupons', permissions: ['coupons'] },
  { to: '/manager/pos', icon: '₹', label: 'Point of sale', permissions: ['pos'] },
  { to: '/manager/consultations', icon: '♧', label: 'Plant Doctor', permissions: ['plantDoctor'], explicit: true },
  { to: '/manager/garden-projects', icon: '♧', label: 'Garden projects', permissions: ['gardenProjects'], explicit: true },
  { to: '/manager/support', icon: '☏', label: 'Support', permissions: ['support'], explicit: true },
  { to: '/manager/accounting', icon: '₹', label: 'Accounting', permissions: ['accounting'], explicit: true },
  { to: '/manager/bookings', icon: '♧', label: 'Mali bookings', permissions: ['bookings'], explicit: true },
  { to: '/manager/tasks', icon: '✓', label: 'Assignments', permissions: ['tasks'] },
  { to: '/manager/staff', icon: '👷', label: 'Staff' },
  { to: '/manager/orders', icon: '📦', label: 'Orders', permissions: ['orders'] },
  { to: '/manager/customers', icon: '👥', label: 'Customers', permissions: ['customers'] },
  { to: '/manager/demand', icon: '📈', label: 'Demand and restocking', permissions: ['reports'], explicit: true },
  { to: '/manager/analytics', icon: '📈', label: 'Analytics', permissions: ['reports', 'orders'] },
  { to: '/manager/inventory', icon: '📋', label: 'Inventory ledger', permissions: ['inventory'] },
  { to: '/manager/stock', icon: '📉', label: 'Stock', permissions: ['inventory'] },
  { to: '/manager/products', icon: '🪴', label: 'Products', permissions: ['catalogue'] },
  { to: '/manager/categories', icon: '🌿', label: 'Categories', permissions: ['catalogue'] },
  { to: '/manager/notifications', icon: '🔔', label: 'Notifications', permissions: ['notifications'] },
];

// ─────────────────────────────────────
// MANAGER LAYOUT (Responsive)
// ─────────────────────────────────────
export function ManagerLayout() {
  const { manager, logout } = useManagerAuth();
  const { pathname } = useLocation();
  const links = NAV.filter(link => link.explicit
    ? link.permissions.every(permission => manager?.permissions?.[permission] === true)
    : !manager?.permissions || !link.permissions || link.permissions.every(permission => manager.permissions[permission] === true));
  const accessPath = /^\/manager\/(add-product|edit-product)(\/|$)/.test(pathname) ? '/manager/products' : pathname;
  const selected = NAV.find(link => accessPath === link.to || accessPath.startsWith(link.to + '/'));
  const restricted = selected && !links.includes(selected);
  return <EmployeeLayout title="Manager workspace" account={manager} links={links} logout={logout} loginPath="/manager/login">
    {restricted && <p role="status">This workspace section requires permission from the Owner.</p>}
  </EmployeeLayout>;
}
