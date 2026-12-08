import EmployeeLayout from '../../components/employee/EmployeeLayout';
import { useState } from 'react';
import { staffAPI } from '../../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { useStaffAuth } from '../../context/AuthContexts';

// ─────────────────────────────────────
// STAFF LOGIN PAGE
// ─────────────────────────────────────
export function StaffLoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useStaffAuth();
  const navigate = useNavigate();
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(form.email, form.password); navigate('/staff/tasks'); }
    catch (err) { setError(err.response?.data?.message || 'Email ya password galat hai'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 70% 30%, rgba(201,168,76,0.07) 0%, transparent 60%), var(--bg)',
      padding: 16, position: 'relative', overflow: 'hidden'
    }}>
      <style>{`
        .auth-card { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 36px 32px; box-shadow: 0 24px 64px rgba(0,0,0,0.4); }
        @media (max-width: 480px) {
          .auth-card { padding: 28px 20px; }
          .auth-title { font-size: 24px !important; }
        }
      `}</style>

      <div style={{ position: 'absolute', top: '5%', right: '5%', fontSize: 'clamp(70px, 12vw, 110px)', opacity: 0.03, transform: 'rotate(15deg)', pointerEvents: 'none' }}>🪴</div>
      <div style={{ position: 'absolute', bottom: '5%', left: '2%', fontSize: 'clamp(60px, 10vw, 90px)', opacity: 0.03, pointerEvents: 'none' }}>📦</div>

      <div style={{ width: '100%', maxWidth: 420, zIndex: 10 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>👷</div>
          <div className="auth-title" style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Staff Portal</div>
          <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>Kushwaha Baag Nursery</div>
        </div>

        <div className="auth-card">
          <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Wapas Aao!</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Staff dashboard mein login karo</p>
          
          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
          
          <form onSubmit={submit}>
            <div className="form-group"><label>Email</label>
              <input className="form-control" name="email" type="email" value={form.email} onChange={handle} required placeholder="staff@email.com" />
            </div>
            <div className="form-group"><label>Password</label>
              <input className="form-control" name="password" type="password" value={form.password} onChange={handle} required placeholder="••••••••" />
            </div>
            <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? '⏳ Login...' : '🔐 Login Karo'}
            </button>
          </form>
          
          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,var(--border),transparent)', margin: '24px 0' }} />
          
          <p style={{ textAlign: 'center', marginBottom: 12 }}>
            <Link to="/staff/forgot-password" style={{ color: 'var(--gold)', fontSize: 13, textDecoration: 'none', fontWeight: 600 }}>🔑 Password bhul gaye?</Link>
          </p>
          <div style={{ textAlign: 'center', fontSize: 13, display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
            <Link to="/login" style={{ color: 'var(--text-dim)', textDecoration: 'none' }}>← Customer Login</Link>
            <span style={{ color: 'var(--border)' }}>|</span>
            <Link to="/manager/login" style={{ color: 'var(--text-dim)', textDecoration: 'none' }}>Manager Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────
// NAV CONFIG
// ─────────────────────────────────────
const NAV_ITEMS = (perms, plantDoctor) => [
  ...(plantDoctor ? [{ to: '/staff/consultations', icon: '♧', label: 'Consultations' }] : []),
  { to: '/staff/tasks', icon: '✓', label: 'My work' },
  { to: '/staff/dashboard', icon: '📊', label: 'Dashboard' },
  ...(perms?.manageProducts ? [{ to: '/staff/products', icon: '🪴', label: 'Products' }] : []),
  ...(perms?.manageOrders   ? [{ to: '/staff/orders',   icon: '📦', label: 'Orders'   }] : []),
  ...(perms?.manageStock    ? [{ to: '/staff/stock',    icon: '📉', label: 'Stock'    }] : []),
  ...(perms?.manageCoupons  ? [{ to: '/staff/coupons',  icon: '🎁', label: 'Coupons'  }] : []),
];

// ─────────────────────────────────────
// STAFF LAYOUT (Responsive)
// ─────────────────────────────────────
export function StaffLayout() {
  const { staff, logout } = useStaffAuth();
  return <EmployeeLayout title="Staff workspace" account={staff} links={NAV_ITEMS(staff?.permissions, staff?.plantDoctor)} logout={logout} loginPath="/staff/login" />;
}

// ─────────────────────────────────────
// STAFF FORGOT PASSWORD
// ─────────────────────────────────────
export function StaffForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const sendOtp = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const { data } = await staffAPI.post('/staff/auth/forgot-password', { email });
      setMsg(data.message); setStep(2);
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
    finally { setLoading(false); }
  };

  const verifyOtp = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await staffAPI.post('/staff/auth/verify-otp', { email, otp });
      setStep(3);
    } catch (err) { setError(err.response?.data?.message || 'OTP galat hai'); }
    finally { setLoading(false); }
  };

  const resetPassword = async e => {
    e.preventDefault(); setError('');
    if (newPassword !== confirm) { setError('Password match nahi kar raha!'); return; }
    if (newPassword.length < 6) { setError('Min 6 characters chahiye'); return; }
    setLoading(true);
    try {
      const { data } = await staffAPI.post('/staff/auth/reset-password', { email, otp, newPassword });
      setMsg(data.message);
      setTimeout(() => navigate('/staff/login'), 2000);
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
    finally { setLoading(false); }
  };

  const STEPS = ['Email', 'OTP', 'New Password'];

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.07) 0%, transparent 60%), var(--bg)',
      padding: 16, position: 'relative', overflow: 'hidden'
    }}>
      <style>{`
        .auth-card { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 36px 32px; box-shadow: 0 24px 64px rgba(0,0,0,0.4); }
        @media (max-width: 480px) {
          .auth-card { padding: 28px 20px; }
          .auth-title { font-size: 24px !important; }
        }
      `}</style>

      <div style={{ width: '100%', maxWidth: 420, zIndex: 10 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>👷</div>
          <div className="auth-title" style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Staff Portal</div>
          <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>Kushwaha Baag Nursery</div>
        </div>

        <div className="auth-card">

          {/* Step indicator */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 28, flexWrap: 'wrap' }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 800, flexShrink: 0,
                  background: step > i+1 ? 'var(--gold)' : step === i+1 ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface2)',
                  color: step >= i+1 ? 'var(--bg)' : 'var(--text-dim)',
                  border: `2px solid ${step >= i+1 ? 'var(--gold)' : 'var(--border)'}`,
                }}>{step > i+1 ? '✓' : i+1}</div>
                {i < 2 && <div style={{ width: 20, height: 2, background: step > i+1 ? 'var(--gold)' : 'var(--border)', borderRadius: 2 }} />}
              </div>
            ))}
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

          {step === 1 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Password Bhul Gaye?</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Email daalo — OTP wahi pe aayega</p>
              {msg && <div className="alert alert-success">{msg}</div>}
              <form onSubmit={sendOtp}>
                <div className="form-group"><label>Email *</label>
                  <input className="form-control" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="staff@email.com" required />
                </div>
                <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading} style={{ marginTop: 8 }}>
                  {loading ? '⏳ Bhej raha hai...' : '📧 OTP Bhejo'}
                </button>
              </form>
            </>
          )}

          {step === 2 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>OTP Daalo</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24, wordBreak: 'break-all' }}><strong style={{color:'var(--gold)'}}>{email}</strong> pe OTP bheja hai</p>
              <form onSubmit={verifyOtp}>
                <div className="form-group"><label>6-Digit OTP *</label>
                  <input className="form-control" type="text" value={otp} onChange={e => setOtp(e.target.value)}
                    placeholder="000000" maxLength={6} style={{ letterSpacing: 8, fontSize: 22, textAlign: 'center', fontWeight: 800 }} required />
                </div>
                <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading} style={{ marginTop: 8 }}>
                  {loading ? '⏳ Verify ho raha hai...' : '✓ OTP Verify Karo'}
                </button>
                <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => { setStep(1); setError(''); }}>← Wapas</button>
              </form>
            </>
          )}

          {step === 3 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Naya Password</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Naya strong password set karo</p>
              {msg && <div className="alert alert-success">{msg}</div>}
              <form onSubmit={resetPassword}>
                <div className="form-group"><label>Naya Password *</label>
                  <input className="form-control" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" required />
                </div>
                <div className="form-group"><label>Confirm Password *</label>
                  <input className="form-control" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Dobara likho" required />
                </div>
                <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading} style={{ marginTop: 8 }}>
                  {loading ? '⏳ Reset ho raha hai...' : '🔐 Password Reset Karo'}
                </button>
              </form>
            </>
          )}

          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,var(--border),transparent)', margin: '24px 0' }} />
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Password yaad aa gaya?{' '}
            <Link to="/staff/login" style={{ color: 'var(--gold)', fontWeight: 700, textDecoration: 'none' }}>Login karo →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}