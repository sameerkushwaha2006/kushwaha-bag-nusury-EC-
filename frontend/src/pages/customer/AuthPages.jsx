import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../../context/AuthContexts';

export function RegisterPage() {
  const [form, setForm] = useState({ name:'', phone:'', email:'', password:'', confirm:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useCustomerAuth();
  const navigate = useNavigate();
  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setError('');
    if (form.password !== form.confirm) return setError('Password match nahi kar raha');
    setLoading(true);
    try { await register(form); navigate('/'); }
    catch (err) { setError(err.response?.data?.message || 'Error aaya'); }
    finally { setLoading(false); }
  };
  return (
    <div style={{minHeight:'80vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}>
      <div className="card" style={{width:'100%',maxWidth:460,padding:'32px'}}>
        <h2 style={{marginBottom:4,color:'#1a3a1f'}}>🌿 Register karo</h2>
        <p style={{color:'#6a8a6c',fontSize:13,marginBottom:20}}>Naya account banao</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group"><label>Naam *</label><input className="form-control" name="name" value={form.name} onChange={handle} placeholder="Apna naam likho" required /></div>
          <div className="form-group"><label>Phone Number *</label><input className="form-control" name="phone" value={form.phone} onChange={handle} placeholder="10 digit number" required /></div>
          <div className="form-group"><label>Email (optional)</label><input className="form-control" name="email" type="email" value={form.email} onChange={handle} placeholder="email@example.com" /></div>
          <div className="form-row">
            <div className="form-group"><label>Password *</label><input className="form-control" name="password" type="password" value={form.password} onChange={handle} placeholder="6+ characters" required /></div>
            <div className="form-group"><label>Confirm Password *</label><input className="form-control" name="confirm" type="password" value={form.confirm} onChange={handle} placeholder="Dobara likho" required /></div>
          </div>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>{loading ? 'Register ho raha hai...' : 'Register karo'}</button>
        </form>
        <p style={{textAlign:'center',marginTop:16,fontSize:13}}>Pehle se account hai? <Link to="/login" style={{color:'#2d6a35',fontWeight:600}}>Login karo</Link></p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const [form, setForm] = useState({ phone:'', password:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useCustomerAuth();
  const navigate = useNavigate();
  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setError('');
    setLoading(true);
    try { await login(form.phone, form.password); navigate('/'); }
    catch (err) { setError(err.response?.data?.message || 'Phone ya password galat hai'); }
    finally { setLoading(false); }
  };
  return (
    <div style={{minHeight:'80vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}>
      <div className="card" style={{width:'100%',maxWidth:420,padding:'32px'}}>
        <h2 style={{marginBottom:4,color:'#1a3a1f'}}>🌿 Login karo</h2>
        <p style={{color:'#6a8a6c',fontSize:13,marginBottom:20}}>Apne account mein jaao</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group"><label>Phone Number</label><input className="form-control" name="phone" value={form.phone} onChange={handle} placeholder="Registered phone number" required /></div>
          <div className="form-group"><label>Password</label><input className="form-control" name="password" type="password" value={form.password} onChange={handle} placeholder="Password" required /></div>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>{loading ? 'Login ho raha hai...' : 'Login karo'}</button>
        </form>
        <p style={{textAlign:'center',marginTop:16,fontSize:13}}>Account nahi hai? <Link to="/register" style={{color:'#2d6a35',fontWeight:600}}>Register karo</Link></p>
        <div style={{marginTop:16,padding:'12px',background:'#f0f0f0',borderRadius:8,fontSize:12,color:'#666',textAlign:'center'}}>
          Staff/Manager login? <Link to="/staff/login" style={{color:'#2d6a35'}}>Staff</Link> | <Link to="/manager/login" style={{color:'#7b1fa2'}}>Manager</Link>
        </div>
      </div>
    </div>
  );
}
