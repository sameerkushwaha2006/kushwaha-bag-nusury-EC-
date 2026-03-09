import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useStaffAuth } from '../../context/AuthContexts';

export function StaffLoginPage() {
  const [form, setForm] = useState({ email:'', password:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useStaffAuth();
  const navigate = useNavigate();
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(form.email, form.password); navigate('/staff/dashboard'); }
    catch (err) { setError(err.response?.data?.message || 'Email ya password galat'); }
    finally { setLoading(false); }
  };
  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#e8f5e9,#f9fdf9)',padding:20}}>
      <div className="card" style={{width:'100%',maxWidth:420,padding:'32px'}}>
        <h2 style={{marginBottom:4,color:'#1a3a1f'}}>👷 Staff Login</h2>
        <p style={{color:'#6a8a6c',fontSize:13,marginBottom:20}}>Staff portal mein jaao</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group"><label>Email</label><input className="form-control" name="email" type="email" value={form.email} onChange={handle} required /></div>
          <div className="form-group"><label>Password</label><input className="form-control" name="password" type="password" value={form.password} onChange={handle} required /></div>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>{loading ? 'Login...' : 'Login karo'}</button>
        </form>
        <div style={{marginTop:16,textAlign:'center'}}>
          <Link to="/login" style={{fontSize:13,color:'#6a8a6c'}}>← Customer Login</Link>
          {' | '}
          <Link to="/manager/login" style={{fontSize:13,color:'#7b1fa2'}}>Manager Login</Link>
        </div>
      </div>
    </div>
  );
}

const NAV_ITEMS = (perms) => [
  { to: '/staff/dashboard', icon: '📊', label: 'Dashboard' },
  ...(perms?.manageProducts ? [{ to: '/staff/products', icon: '🪴', label: 'Products' }] : []),
  ...(perms?.manageOrders ? [{ to: '/staff/orders', icon: '📦', label: 'Orders' }] : []),
  ...(perms?.manageStock ? [{ to: '/staff/stock', icon: '📉', label: 'Stock' }] : []),
  ...(perms?.manageCoupons ? [{ to: '/staff/coupons', icon: '🎁', label: 'Coupons' }] : []),
];

export function StaffLayout() {
  const { staff, logout } = useStaffAuth();
  const navigate = useNavigate();
  const doLogout = () => { logout(); navigate('/staff/login'); };
  const navs = NAV_ITEMS(staff?.permissions);
  return (
    <div style={{display:'flex',minHeight:'100vh',background:'#f9fdf9'}}>
      <aside style={{width:220,background:'#1a3a1f',color:'#fff',display:'flex',flexDirection:'column',position:'fixed',top:0,left:0,height:'100vh'}}>
        <div style={{padding:'20px',borderBottom:'1px solid rgba(255,255,255,.1)'}}>
          <div style={{fontSize:16,fontWeight:800,color:'#e8b84b',marginBottom:4}}>🌿 Kushwaha Baag</div>
          <div style={{fontSize:12,opacity:.7}}>Staff Portal</div>
          <div style={{marginTop:8,fontSize:13,fontWeight:600}}>{staff?.name}</div>
        </div>
        <nav style={{flex:1,padding:'12px 0',overflowY:'auto'}}>
          {navs.map(n => (
            <NavLink key={n.to} to={n.to} style={({ isActive }) => ({display:'flex',alignItems:'center',gap:10,padding:'12px 20px',color:isActive?'#e8b84b':'rgba(255,255,255,.8)',background:isActive?'rgba(255,255,255,.08)':'none',textDecoration:'none',fontSize:14,fontWeight:isActive?600:400,borderLeft:`3px solid ${isActive?'#e8b84b':'transparent'}`,transition:'all .15s'})}>
              <span>{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>
        <div style={{padding:'16px'}}>
          <button onClick={doLogout} className="btn btn-ghost btn-block" style={{color:'rgba(255,255,255,.7)',border:'1px solid rgba(255,255,255,.2)'}}>Logout</button>
        </div>
      </aside>
      <main style={{marginLeft:220,flex:1,padding:'24px'}}>
        <Outlet />
      </main>
    </div>
  );
}
