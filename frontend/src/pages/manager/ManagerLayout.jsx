import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useManagerAuth } from '../../context/AuthContexts';

export function ManagerLoginPage() {
  const [form, setForm] = useState({ email:'', password:'' });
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
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#f3e5f5,#ede7f6)',padding:20}}>
      <div className="card" style={{width:'100%',maxWidth:420,padding:'32px'}}>
        <h2 style={{marginBottom:4,color:'#4a1f7a'}}>👨‍💼 Manager Login</h2>
        <p style={{color:'#6a8a6c',fontSize:13,marginBottom:20}}>Manager portal mein jaao</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group"><label>Email</label><input className="form-control" name="email" type="email" value={form.email} onChange={handle} required /></div>
          <div className="form-group"><label>Password</label><input className="form-control" name="password" type="password" value={form.password} onChange={handle} required /></div>
          <button className="btn btn-block btn-lg" type="submit" disabled={loading} style={{background:'#7b1fa2',color:'#fff',border:'none',borderRadius:10,fontWeight:700,fontSize:15,cursor:'pointer',padding:'13px'}}>{loading ? 'Login...' : 'Login karo'}</button>
        </form>
        <div style={{marginTop:16,textAlign:'center'}}>
          <Link to="/login" style={{fontSize:13,color:'#6a8a6c'}}>← Customer Login</Link>
          {' | '}
          <Link to="/staff/login" style={{fontSize:13,color:'#2d6a35'}}>Staff Login</Link>
        </div>
      </div>
    </div>
  );
}

const NAV = [
  { to: '/manager/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/manager/staff', icon: '👷', label: 'Staff' },
  { to: '/manager/orders', icon: '📦', label: 'Orders' },
  { to: '/manager/customers', icon: '👥', label: 'Customers' },
  { to: '/manager/analytics', icon: '📈', label: 'Analytics' },
  { to: '/manager/stock', icon: '📉', label: 'Stock' },
  { to: '/manager/notifications', icon: '🔔', label: 'Notifications' },
];

export function ManagerLayout() {
  const { manager, logout } = useManagerAuth();
  const navigate = useNavigate();
  const doLogout = () => { logout(); navigate('/manager/login'); };
  return (
    <div style={{display:'flex',minHeight:'100vh',background:'#f9fdf9'}}>
      <aside style={{width:220,background:'#2d1b4a',color:'#fff',display:'flex',flexDirection:'column',position:'fixed',top:0,left:0,height:'100vh'}}>
        <div style={{padding:'20px',borderBottom:'1px solid rgba(255,255,255,.1)'}}>
          <div style={{fontSize:16,fontWeight:800,color:'#ce93d8',marginBottom:4}}>🌿 Kushwaha Baag</div>
          <div style={{fontSize:12,opacity:.7}}>Manager Portal</div>
          <div style={{marginTop:8,fontSize:13,fontWeight:600}}>{manager?.name}</div>
        </div>
        <nav style={{flex:1,padding:'12px 0',overflowY:'auto'}}>
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} style={({isActive}) => ({display:'flex',alignItems:'center',gap:10,padding:'12px 20px',color:isActive?'#ce93d8':'rgba(255,255,255,.8)',background:isActive?'rgba(255,255,255,.08)':'none',textDecoration:'none',fontSize:14,fontWeight:isActive?600:400,borderLeft:`3px solid ${isActive?'#ce93d8':'transparent'}`,transition:'all .15s'})}>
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
