import { useState, useEffect } from 'react';
import { managerAPI } from '../../services/api';

// ---- DASHBOARD ----
export function ManagerDashboard() {
  const [stats, setStats] = useState(null);
  const [chart, setChart] = useState([]);
  const [days, setDays] = useState(7);
  const [topProducts, setTopProducts] = useState([]);
  useEffect(() => {
    managerAPI.get('/manager/dashboard').then(r => setStats(r.data.stats));
    managerAPI.get('/manager/top-products').then(r => setTopProducts(r.data.products));
  }, []);
  useEffect(() => { managerAPI.get(`/manager/revenue?days=${days}`).then(r => setChart(r.data.chart)); }, [days]);
  if (!stats) return <div className="spinner-wrap"><div className="spinner" /></div>;
  const maxRev = Math.max(...chart.map(c => c.revenue), 1);
  const STAT_CARDS = [
    { label: 'Aaj ke Orders', value: stats.todayOrders, color: '#1976d2', icon: '📦' },
    { label: 'Aaj ki Kamai', value: '₹' + stats.todayRevenue, color: '#2d6a35', icon: '💰' },
    { label: 'Is Hafte Orders', value: stats.weekOrders, color: '#7b1fa2', icon: '📊' },
    { label: 'Is Hafte Kamai', value: '₹' + stats.weekRevenue, color: '#e65100', icon: '💹' },
    { label: 'Total Revenue', value: '₹' + stats.totalRevenue, color: '#c62828', icon: '🏦' },
    { label: 'Pending Orders', value: stats.pendingOrders, color: '#f57c00', icon: '⏳' },
    { label: 'Total Products', value: stats.totalProducts, color: '#2d6a35', icon: '🪴' },
    { label: 'Low Stock', value: stats.lowStock, color: '#e65100', icon: '⚠️' },
    { label: 'Out of Stock', value: stats.outOfStock, color: '#e53935', icon: '❌' },
    { label: 'Total Customers', value: stats.totalCustomers, color: '#1976d2', icon: '👥' },
    { label: 'Blocked', value: stats.blockedCustomers, color: '#e53935', icon: '⛔' },
    { label: 'Notifications', value: stats.unreadNotifs, color: '#7b1fa2', icon: '🔔' },
  ];
  return (
    <div>
      <h2 style={{ marginBottom: 20, color: '#1a3a1f' }}>📊 Manager Dashboard</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 14, marginBottom: 28 }}>
        {STAT_CARDS.map(s => (
          <div key={s.label} className="card" style={{ padding: '18px', borderTop: `3px solid ${s.color}` }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{s.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: '#6a8a6c' }}>{s.label}</div>
          </div>
        ))}
      </div>
      {/* Chart */}
      <div className="card" style={{ padding: '20px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 15 }}>Revenue Chart</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {[7, 14, 30].map(d => <button key={d} className={`btn btn-sm ${days===d?'btn-primary':'btn-ghost'}`} onClick={() => setDays(d)}>{d} din</button>)}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 160, overflow: 'hidden' }}>
          {chart.map((d, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{ fontSize: 10, color: '#2d6a35', fontWeight: 700 }}>{d.revenue > 0 ? '₹' + d.revenue : ''}</div>
              <div style={{ width: '100%', background: '#2d6a35', borderRadius: '4px 4px 0 0', height: `${Math.max((d.revenue / maxRev) * 120, d.revenue > 0 ? 4 : 0)}px`, transition: 'height .3s' }} />
              <div style={{ fontSize: 9, color: '#999', whiteSpace: 'nowrap', transform: 'rotate(-30deg)', transformOrigin: 'top left' }}>{d.date}</div>
            </div>
          ))}
        </div>
      </div>
      {/* Top Products */}
      {topProducts.length > 0 && (
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>🏆 Top Selling Plants</h3>
          <div className="table-wrap">
            <table><thead><tr><th>#</th><th>Naam</th><th>Bika</th><th>Stock</th><th>Rating</th></tr></thead>
              <tbody>
                {topProducts.map((p, i) => (
                  <tr key={p._id}>
                    <td style={{ fontWeight: 700, color: i < 3 ? '#e8b84b' : '#999' }}>{i + 1}</td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><img src={p.images?.[0] || ''} alt="" style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover', background: '#e8f5e9' }} /><div><div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div><div style={{ fontSize: 11, color: '#6a8a6c', textTransform: 'capitalize' }}>{p.category}</div></div></div></td>
                    <td><strong style={{ color: '#2d6a35' }}>{p.sold}</strong></td>
                    <td><span style={{ color: p.stock === 0 ? '#e53935' : p.stock <= 10 ? '#e65100' : '#2d6a35', fontWeight: 700 }}>{p.stock}</span></td>
                    <td><span style={{ color: '#e8b84b' }}>{'★'.repeat(Math.round(p.ratings || 0))}</span> {p.ratings?.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- ANALYTICS ----
export function ManagerAnalytics() {
  const [catData, setCatData] = useState([]);
  const [orders, setOrders] = useState({ statuses: {}, payments: {} });
  useEffect(() => {
    managerAPI.get('/manager/category-sales').then(r => setCatData(r.data.categories));
    managerAPI.get('/orders/manager/all?limit=200').then(r => {
      const statuses = {}; const payments = {};
      r.data.orders.forEach(o => { statuses[o.orderStatus] = (statuses[o.orderStatus] || 0) + 1; payments[o.paymentMethod] = (payments[o.paymentMethod] || 0) + 1; });
      setOrders({ statuses, payments });
    });
  }, []);
  const maxRev = Math.max(...catData.map(c => c.revenue), 1);
  return (
    <div>
      <h2 style={{ marginBottom: 20, color: '#1a3a1f' }}>📈 Analytics</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Category Sales */}
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>Category Revenue</h3>
          {catData.map(c => (
            <div key={c._id} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span style={{ textTransform: 'capitalize' }}>{c._id || 'Other'}</span><span style={{ fontWeight: 700 }}>₹{c.revenue} ({c.totalSold} sold)</span></div>
              <div style={{ height: 8, background: '#e8f5e9', borderRadius: 4, overflow: 'hidden' }}><div style={{ height: '100%', background: '#2d6a35', width: `${(c.revenue / maxRev) * 100}%`, borderRadius: 4 }} /></div>
            </div>
          ))}
        </div>
        {/* Order Status Dist */}
        <div>
          <div className="card" style={{ padding: '20px', marginBottom: 16 }}>
            <h3 style={{ marginBottom: 14, fontSize: 15 }}>Order Status</h3>
            {Object.entries(orders.statuses).map(([s, c]) => (
              <div key={s} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e8f5e9', fontSize: 13 }}>
                <span className={`status-badge status-${s}`}>{s}</span>
                <strong>{c}</strong>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ marginBottom: 14, fontSize: 15 }}>Payment Methods</h3>
            {Object.entries(orders.payments).map(([p, c]) => (
              <div key={p} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e8f5e9', fontSize: 13 }}>
                <span style={{ textTransform: 'capitalize' }}>{p}</span><strong>{c}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- STAFF MANAGEMENT ----
const EMPTY_S = { name:'', email:'', password:'', phone:'', permissions:{manageProducts:true,manageOrders:true,manageStock:true,manageCoupons:false} };
export function ManagerStaff() {
  const [staffList, setStaffList] = useState([]);
  const [form, setForm] = useState(EMPTY_S);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => managerAPI.get('/manager/staff').then(r => setStaffList(r.data.staff));
  useEffect(() => { load(); }, []);
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const handlePerm = e => setForm(f => ({ ...f, permissions: { ...f.permissions, [e.target.name]: e.target.checked } }));
  const submit = async e => {
    e.preventDefault();
    try {
      if (editing) await managerAPI.put(`/manager/staff/${editing}`, { name: form.name, phone: form.phone, permissions: form.permissions, isActive: form.isActive });
      else await managerAPI.post('/manager/staff', form);
      setMsg(editing ? 'Staff update ho gaya ✓' : 'Staff add ho gaya ✓'); setForm(EMPTY_S); setEditing(null); load();
    } catch (err) { setMsg(err.response?.data?.message || 'Error'); }
  };
  const del = async id => { if (!window.confirm('Staff delete karna chahte ho?')) return; await managerAPI.delete(`/manager/staff/${id}`); load(); };
  const toggleActive = async (id, val) => { await managerAPI.put(`/manager/staff/${id}`, { isActive: val }); load(); };
  const startEdit = s => { setEditing(s._id); setForm({ ...s, password: '' }); };

  return (
    <div>
      <h2 style={{ marginBottom: 20, color: '#1a3a1f' }}>👷 Staff Management</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20 }}>
        <div className="card" style={{ padding: '20px', height: 'fit-content' }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>{editing ? 'Staff Edit karo' : 'Naya Staff Add karo'}</h3>
          {msg && <div className="alert alert-success">{msg}</div>}
          <form onSubmit={submit}>
            <div className="form-group"><label>Naam *</label><input className="form-control" name="name" value={form.name} onChange={handle} required /></div>
            {!editing && <div className="form-group"><label>Email *</label><input className="form-control" name="email" type="email" value={form.email} onChange={handle} required /></div>}
            {!editing && <div className="form-group"><label>Password *</label><input className="form-control" name="password" type="password" value={form.password} onChange={handle} required /></div>}
            <div className="form-group"><label>Phone</label><input className="form-control" name="phone" value={form.phone} onChange={handle} /></div>
            <div style={{ background: '#f9fdf9', borderRadius: 8, padding: '12px', marginBottom: 14 }}>
              <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: '#1a3a1f' }}>PERMISSIONS:</p>
              {Object.keys(form.permissions).map(k => (
                <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6, cursor: 'pointer' }}>
                  <input type="checkbox" name={k} checked={form.permissions[k]} onChange={handlePerm} />
                  {k.replace('manage', '')}
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-block" type="submit">Save karo</button>
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(EMPTY_S); }}>Cancel</button>}
            </div>
          </form>
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Naam</th><th>Email</th><th>Permissions</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {staffList.map(s => (
                  <tr key={s._id}>
                    <td><strong>{s.name}</strong></td>
                    <td style={{ fontSize: 12 }}>{s.email}</td>
                    <td>
                      {Object.entries(s.permissions).map(([k, v]) => (
                        <span key={k} style={{ display: 'inline-block', padding: '2px 7px', borderRadius: 50, fontSize: 10, fontWeight: 600, background: v ? '#e8f5e9' : '#f5f5f5', color: v ? '#2d6a35' : '#999', margin: '1px' }}>{k.replace('manage', '')}</span>
                      ))}
                    </td>
                    <td><button onClick={() => toggleActive(s._id, !s.isActive)} style={{ padding: '3px 10px', borderRadius: 50, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 11, background: s.isActive ? '#e8f5e9' : '#ffebee', color: s.isActive ? '#2d6a35' : '#e53935' }}>{s.isActive ? 'Active' : 'Inactive'}</button></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => startEdit(s)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => del(s._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
