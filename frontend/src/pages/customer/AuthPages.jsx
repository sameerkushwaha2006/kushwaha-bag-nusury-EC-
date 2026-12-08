import GoogleCustomerSignIn from './GoogleCustomerSignIn';
import { useId, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../../context/AuthContexts';
import { customerAPI } from '../../services/api';

function InputField({ label, type = 'text', value, onChange, placeholder, required }) {
  const id = useId();
  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} className="form-control" value={value} onChange={onChange} placeholder={placeholder} required={required} />
    </div>
  );
}

export function LoginPage() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, saveAuth } = useCustomerAuth();
  const navigate = useNavigate();

  const { state } = useLocation();
  const destination = typeof state?.returnTo === 'string' &&
    /^\/(checkout|plant-guide|support|garden-projects|consultations|bookings|orders(?:\/[a-f0-9]{24}\/receipt)?|profile|wishlist|order-success\/[a-f0-9]{24})$/.test(state.returnTo)
    ? state.returnTo : '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(phone, password);
      navigate(destination, { replace: true });
    } catch (error) {
      setError(error.response?.data?.message || 'Sign-in is temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 30% 50%, rgba(201,168,76,0.06) 0%, transparent 60%), var(--bg)',
      padding: '20px',
    }}>
      {/* Decorative */}
      <div style={{ position: 'fixed', top: '10%', left: '5%', fontSize: 120, opacity: 0.03, transform: 'rotate(-20deg)', pointerEvents: 'none' }}>🌿</div>
      <div style={{ position: 'fixed', bottom: '10%', right: '5%', fontSize: 100, opacity: 0.03, transform: 'rotate(15deg)', pointerEvents: 'none' }}>🌱</div>

      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>🌿</div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Kushwaha Baag</div>
            <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 2 }}>Premium Nursury</div>
          </Link>
        </div>

        {/* Card */}
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 20, padding: '36px 32px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
        }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 600, marginBottom: 4 }}>Wapas Aao!</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 28 }}>Apne account mein login karo</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <InputField label="Email or phone number" type="text" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Email or 10-digit phone" required />
            <InputField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? '⏳ Login ho raha hai...' : '🔐 Login Karo'}
            </button>
          </form>
          <GoogleCustomerSignIn onSuccess={({ token, customer }) => {
            saveAuth(token, customer);
            navigate(destination, { replace: true });
          }} />

          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,var(--border),transparent)', margin: '24px 0' }} />

          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Account nahi hai?{' '}
            <Link to="/register" style={{ color: 'var(--gold)', fontWeight: 700, textDecoration: 'none' }}>Register karo →</Link>
          </p>
          <p style={{ textAlign: 'center', fontSize: 13, marginTop: 8 }}>
            <Link to="/forgot-password" style={{ color: 'var(--text-dim)', textDecoration: 'none' }}>🔑 Password bhul gaye?</Link>
          </p>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-dim)' }}>
          <Link to="/staff/login" style={{ color: 'var(--text-dim)', textDecoration: 'none', marginRight: 16 }}>Staff Login</Link>
          <Link to="/manager/login" style={{ color: 'var(--text-dim)', textDecoration: 'none' }}>Manager Login</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const [step, setStep] = useState(1); // 1=form, 2=otp
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', confirm: '' });
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { saveAuth } = useCustomerAuth();
  const navigate = useNavigate();
  const set = (key) => (e) => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError('Valid email daalo (e.g. name@gmail.com)');
    if (!/^\d{10}$/.test(form.phone)) return setError('Phone number 10 digit ka hona chahiye');
    if (form.password !== form.confirm) return setError('Password match nahi kar raha!');
    if (form.password.length < 6) return setError('Password kam se kam 6 characters ka hona chahiye');
    setLoading(true);
    try {
      const { data } = await customerAPI.post('/customer/auth/register', { name: form.name, phone: form.phone, email: form.email, password: form.password });
      setStep(2);
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
    finally { setLoading(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const { data } = await customerAPI.post('/customer/auth/verify-reg-otp', { email: form.email, otp });
      saveAuth(data.token, data.customer);
      navigate('/');
    } catch (err) { setError(err.response?.data?.message || 'OTP galat hai'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 70% 50%, rgba(201,168,76,0.06) 0%, transparent 60%), var(--bg)',
      padding: '20px',
    }}>
      <div style={{ position: 'fixed', top: '10%', right: '5%', fontSize: 120, opacity: 0.03, transform: 'rotate(20deg)', pointerEvents: 'none' }}>🌳</div>
      <div style={{ position: 'fixed', bottom: '10%', left: '5%', fontSize: 100, opacity: 0.03, transform: 'rotate(-15deg)', pointerEvents: 'none' }}>🌸</div>

      <div style={{ width: '100%', maxWidth: 460 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>🌿</div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Kushwaha Baag</div>
            <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 2 }}>Premium Nursury</div>
          </Link>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: '36px 32px', boxShadow: '0 24px 64px rgba(0,0,0,0.4)' }}>

          {step === 1 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 600, marginBottom: 4 }}>Naya Account Banao</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 28 }}>Hamare saath apna garden shuru karo 🌱</p>
              {error && <div className="alert alert-error">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <InputField label="Aapka Naam *" value={form.name} onChange={set('name')} placeholder="Sameer Kushwaha" required />
                  <InputField label="Phone Number *" type="tel" value={form.phone} onChange={set('phone')} placeholder="10 digit" required />
                </div>
                <InputField label="Email *" type="email" value={form.email} onChange={set('email')} placeholder="aapka@email.com" required />
                <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: -10, marginBottom: 14 }}>📧 Email verify hogi — OTP aayega</p>
                <div className="form-row">
                  <InputField label="Password *" type="password" value={form.password} onChange={set('password')} placeholder="Min 6 characters" required />
                  <InputField label="Confirm Password *" type="password" value={form.confirm} onChange={set('confirm')} placeholder="Dobara likho" required />
                </div>
                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 8 }}>
                  {loading ? '⏳ OTP bhej raha hai...' : '📧 OTP Bhejo'}
                </button>
              </form>
            </>
          )}

          {step === 2 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 600, marginBottom: 4 }}>Email Verify Karo</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>
                <strong style={{ color: 'var(--gold)' }}>{form.email}</strong> pe OTP bheja hai
              </p>
              {error && <div className="alert alert-error">{error}</div>}
              <form onSubmit={verifyOtp}>
                <div className="form-group">
                  <label>6-Digit OTP *</label>
                  <input className="form-control" type="text" value={otp} onChange={e => setOtp(e.target.value)}
                    placeholder="000000" maxLength={6}
                    style={{ letterSpacing: 8, fontSize: 28, textAlign: 'center', fontWeight: 900 }} required />
                </div>
                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
                  {loading ? '⏳ Verify ho raha hai...' : '✅ Account Banao'}
                </button>
                <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => { setStep(1); setError(''); }}>
                  ← Wapas Jaao
                </button>
              </form>
            </>
          )}

          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,var(--border),transparent)', margin: '24px 0' }} />
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Pehle se account hai?{' '}
            <Link to="/login" style={{ color: 'var(--gold)', fontWeight: 700, textDecoration: 'none' }}>Login karo →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────
// FORGOT PASSWORD PAGE
// ─────────────────────────────────────
export function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1=phone, 2=otp, 3=new password
  const [phone, setPhone] = useState('');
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
      const { data } = await customerAPI.post('/customer/auth/forgot-password', { phone });
      setMsg(data.message); setStep(2);
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
    finally { setLoading(false); }
  };

  const verifyOtp = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await customerAPI.post('/customer/auth/verify-otp', { phone, otp });
      setStep(3);
    } catch (err) { setError(err.response?.data?.message || 'OTP galat hai'); }
    finally { setLoading(false); }
  };

  const resetPassword = async e => {
    e.preventDefault(); setError('');
    if (newPassword !== confirm) { setError('Password match nahi kar raha!'); return; }
    if (newPassword.length < 6) { setError('Password kam se kam 6 characters ka hona chahiye'); return; }
    setLoading(true);
    try {
      const { data } = await customerAPI.post('/customer/auth/reset-password', { phone, otp, newPassword });
      setMsg(data.message);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
    finally { setLoading(false); }
  };

  const STEPS = ['Phone', 'OTP', 'New Password'];

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.08) 0%, transparent 60%), var(--bg)',
      padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>🌿</div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>Kushwaha Baag</div>
          </Link>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: '36px 32px', boxShadow: '0 24px 64px rgba(0,0,0,0.4)' }}>

          {/* Step indicator */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 28 }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 800,
                  background: step > i + 1 ? 'var(--gold)' : step === i + 1 ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface2)',
                  color: step >= i + 1 ? 'var(--bg)' : 'var(--text-dim)',
                  border: `2px solid ${step >= i + 1 ? 'var(--gold)' : 'var(--border)'}`,
                }}>{step > i + 1 ? '✓' : i + 1}</div>
                {i < 2 && <div style={{ width: 24, height: 2, background: step > i + 1 ? 'var(--gold)' : 'var(--border)', borderRadius: 2 }} />}
              </div>
            ))}
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {msg && step !== 3 && <div className="alert alert-success">{msg}</div>}

          {/* Step 1: Phone */}
          {step === 1 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Password Bhul Gaye?</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Phone number daalo — OTP email pe aayega</p>
              <form onSubmit={sendOtp}>
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input className="form-control" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="10 digit phone" required />
                </div>
                <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
                  {loading ? '⏳ Bhej raha hai...' : '📧 OTP Bhejo'}
                </button>
              </form>
            </>
          )}

          {/* Step 2: OTP */}
          {step === 2 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>OTP Daalo</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Email pe 6-digit OTP aaya hoga</p>
              <form onSubmit={verifyOtp}>
                <div className="form-group">
                  <label>6-Digit OTP *</label>
                  <input className="form-control" type="text" value={otp} onChange={e => setOtp(e.target.value)}
                    placeholder="000000" maxLength={6} style={{ letterSpacing: 8, fontSize: 22, textAlign: 'center', fontWeight: 800 }} required />
                </div>
                <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
                  {loading ? '⏳ Verify ho raha hai...' : '✓ OTP Verify Karo'}
                </button>
                <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => { setStep(1); setError(''); setMsg(''); }}>
                  ← Wapas Jaao
                </button>
              </form>
            </>
          )}

          {/* Step 3: New Password */}
          {step === 3 && (
            <>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Naya Password</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Ab apna naya password set karo</p>
              {msg && <div className="alert alert-success">{msg}</div>}
              <form onSubmit={resetPassword}>
                <div className="form-group">
                  <label>Naya Password *</label>
                  <input className="form-control" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" required />
                </div>
                <div className="form-group">
                  <label>Confirm Password *</label>
                  <input className="form-control" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Dobara likho" required />
                </div>
                <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
                  {loading ? '⏳ Reset ho raha hai...' : '🔐 Password Reset Karo'}
                </button>
              </form>
            </>
          )}

          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,var(--border),transparent)', margin: '24px 0' }} />
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Password yaad aa gaya?{' '}
            <Link to="/login" style={{ color: 'var(--gold)', fontWeight: 700, textDecoration: 'none' }}>Login karo →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}