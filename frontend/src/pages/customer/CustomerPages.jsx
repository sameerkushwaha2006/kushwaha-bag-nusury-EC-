import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import { useCustomerAuth } from '../../context/AuthContexts';
import ProductCard from '../../components/product/ProductCard';

// ---- ORDER SUCCESS ----
export function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  useEffect(() => { customerAPI.get(`/orders/${id}`).then(r => setOrder(r.data.order)); }, [id]);
  if (!order) return <div className="spinner-wrap"><div className="spinner"/></div>;
  return (
    <div className="container page-wrap" style={{maxWidth:560,textAlign:'center'}}>
      <div className="card" style={{padding:'40px'}}>
        <div style={{fontSize:64,marginBottom:16}}>✅</div>
        <h2 style={{color:'#2d6a35',marginBottom:8}}>Order Ho Gaya!</h2>
        <p style={{color:'#6a8a6c',marginBottom:20}}>Order Number: <strong style={{color:'#1a3a1f'}}>{order.orderNumber}</strong></p>
        <div style={{background:'#f9fdf9',borderRadius:10,padding:'16px',textAlign:'left',marginBottom:20}}>
          {order.items.map(i => <div key={i._id} style={{display:'flex',justifyContent:'space-between',fontSize:13,padding:'4px 0',borderBottom:'1px solid #e8f5e9'}}><span>{i.name} × {i.quantity}</span><span>₹{i.price*i.quantity}</span></div>)}
          <div style={{display:'flex',justifyContent:'space-between',fontWeight:700,marginTop:8}}>Total: <span style={{color:'#2d6a35'}}>₹{order.totalAmount}</span></div>
        </div>
        <p style={{fontSize:13,color:'#6a8a6c',marginBottom:20}}>💵 Cash on Delivery — delivery pe cash dena hoga</p>
        <div style={{display:'flex',gap:10,justifyContent:'center'}}>
          <Link to="/orders" className="btn btn-primary">My Orders</Link>
          <Link to="/shop" className="btn btn-outline">Shopping jaari rakho</Link>
        </div>
      </div>
    </div>
  );
}

// ---- MY ORDERS ----
const STATUS_MAP = { placed:'Placed',confirmed:'Confirmed',packing:'Packing',shipped:'Shipped',out_for_delivery:'Out for Delivery',delivered:'Delivered ✓',cancelled:'Cancelled ✗' };
export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState('');
  useEffect(() => { customerAPI.get('/orders/my').then(r => setOrders(r.data.orders)).finally(() => setLoading(false)); }, []);
  const cancel = async (id) => {
    if (!window.confirm('Order cancel karna chahte ho?')) return;
    setCancelling(id);
    await customerAPI.put(`/orders/${id}/cancel`, { reason: 'Customer ne cancel kiya' });
    const r = await customerAPI.get('/orders/my'); setOrders(r.data.orders); setCancelling('');
  };
  if (loading) return <div className="spinner-wrap"><div className="spinner"/></div>;
  if (orders.length === 0) return <div className="container page-wrap"><div className="empty-state"><div className="icon">📦</div><h3>Koi order nahi hai</h3><Link to="/shop" className="btn btn-primary" style={{marginTop:16}}>Pehla order do</Link></div></div>;
  return (
    <div className="container page-wrap">
      <h2 style={{marginBottom:20,color:'#1a3a1f'}}>📦 Mere Orders</h2>
      {orders.map(o => (
        <div key={o._id} className="card" style={{padding:'20px',marginBottom:16}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:8,marginBottom:12}}>
            <div>
              <strong style={{fontSize:15}}>{o.orderNumber}</strong>
              <p style={{fontSize:12,color:'#6a8a6c'}}>{new Date(o.createdAt).toLocaleDateString('hi-IN')}</p>
            </div>
            <div style={{textAlign:'right'}}>
              <span className={`status-badge status-${o.orderStatus}`}>{STATUS_MAP[o.orderStatus]||o.orderStatus}</span>
              <p style={{fontSize:15,fontWeight:800,color:'#2d6a35',marginTop:4}}>₹{o.totalAmount}</p>
            </div>
          </div>
          {o.items.map(i => <div key={i._id} style={{fontSize:13,color:'#555',padding:'3px 0'}}>• {i.name} × {i.quantity}</div>)}
          <div style={{display:'flex',gap:8,marginTop:12}}>
            {['placed','confirmed'].includes(o.orderStatus) && <button className="btn btn-danger btn-sm" onClick={() => cancel(o._id)} disabled={cancelling===o._id}>{cancelling===o._id?'...':'Cancel'}</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---- PROFILE ----
export function ProfilePage() {
  const { user, refreshUser } = useCustomerAuth();
  const [form, setForm] = useState({ name: user?.name||'', email: user?.email||'' });
  const [pwForm, setPwForm] = useState({ currentPassword:'', newPassword:'', confirm:'' });
  const [msg, setMsg] = useState(''); const [pwMsg, setPwMsg] = useState('');
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const save = async e => { e.preventDefault(); await customerAPI.put('/customer/auth/profile', form); await refreshUser(); setMsg('Profile update ho gaya ✓'); };
  const changePw = async e => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) return setPwMsg('Password match nahi karta');
    try { await customerAPI.put('/customer/auth/password', pwForm); setPwMsg('Password change ho gaya ✓'); setPwForm({currentPassword:'',newPassword:'',confirm:''}); }
    catch (err) { setPwMsg(err.response?.data?.message||'Error'); }
  };
  if (!user) return null;
  return (
    <div className="container page-wrap" style={{maxWidth:700}}>
      <h2 style={{marginBottom:20,color:'#1a3a1f'}}>👤 My Profile</h2>
      {/* Stats */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14,marginBottom:24}}>
        {[['📦',user.totalOrders,'Total Orders'],['💰','₹'+user.totalSpent,'Total Spent'],['⭐',user.loyaltyPoints,'Loyalty Points']].map(([icon,val,label])=>(
          <div key={label} className="card" style={{padding:'18px',textAlign:'center'}}><div style={{fontSize:28}}>{icon}</div><div style={{fontSize:20,fontWeight:800,color:'#2d6a35'}}>{val}</div><div style={{fontSize:11,color:'#6a8a6c'}}>{label}</div></div>
        ))}
      </div>
      {/* Block warning */}
      {user.isBlocked && <div className="alert alert-error">⛔ Account block hai: {user.blockReason}</div>}
      {user.penalties?.filter(p=>p.status==='pending').length > 0 && (
        <div className="alert alert-warning">⚠️ {user.penalties.filter(p=>p.status==='pending').length} pending penalty(ies) hain. Please resolve karein.</div>
      )}
      <div className="card" style={{padding:'24px',marginBottom:20}}>
        <h3 style={{marginBottom:16,fontSize:15}}>Profile Edit karo</h3>
        {msg && <div className="alert alert-success">{msg}</div>}
        <form onSubmit={save}>
          <div className="form-row">
            <div className="form-group"><label>Naam</label><input className="form-control" name="name" value={form.name} onChange={handle} /></div>
            <div className="form-group"><label>Phone</label><input className="form-control" value={user.phone} disabled style={{background:'#f5f5f5'}} /></div>
          </div>
          <div className="form-group"><label>Email</label><input className="form-control" name="email" value={form.email} onChange={handle} /></div>
          <button className="btn btn-primary" type="submit">Save karo</button>
        </form>
      </div>
      <div className="card" style={{padding:'24px'}}>
        <h3 style={{marginBottom:16,fontSize:15}}>Password Change karo</h3>
        {pwMsg && <div className={`alert ${pwMsg.includes('✓')?'alert-success':'alert-error'}`}>{pwMsg}</div>}
        <form onSubmit={changePw}>
          <div className="form-group"><label>Current Password</label><input className="form-control" type="password" value={pwForm.currentPassword} onChange={e=>setPwForm(f=>({...f,currentPassword:e.target.value}))} required /></div>
          <div className="form-row">
            <div className="form-group"><label>New Password</label><input className="form-control" type="password" value={pwForm.newPassword} onChange={e=>setPwForm(f=>({...f,newPassword:e.target.value}))} required /></div>
            <div className="form-group"><label>Confirm</label><input className="form-control" type="password" value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} required /></div>
          </div>
          <button className="btn btn-primary" type="submit">Change karo</button>
        </form>
      </div>
    </div>
  );
}

// ---- WISHLIST ----
export function WishlistPage() {
  const { user, refreshUser } = useCustomerAuth();
  const handleRemove = async (id) => { await customerAPI.post(`/customer/auth/wishlist/${id}`); await refreshUser(); };
  const items = user?.wishlist || [];
  if (items.length === 0) return <div className="container page-wrap"><div className="empty-state"><div className="icon">❤️</div><h3>Wishlist khali hai</h3><Link to="/shop" className="btn btn-primary" style={{marginTop:16}}>Plants dekhne jao</Link></div></div>;
  return (
    <div className="container page-wrap">
      <h2 style={{marginBottom:20,color:'#1a3a1f'}}>❤️ Meri Wishlist ({items.length})</h2>
      <div className="products-grid">{items.map(p => <div key={p._id} style={{position:'relative'}}><ProductCard product={p} /><button onClick={() => handleRemove(p._id)} style={{position:'absolute',top:8,right:8,background:'#fff',border:'none',borderRadius:'50%',width:28,height:28,cursor:'pointer',fontSize:14}}>✕</button></div>)}</div>
    </div>
  );
}
