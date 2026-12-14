import { useState, useEffect } from 'react';
import { managerAPI } from '../../services/api';

// ─────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────
export function ManagerDashboard() {
  const [stats, setStats] = useState(null);
  const [chart, setChart] = useState([]);
  const [days, setDays] = useState(7);
  const [top, setTop] = useState([]);

  useEffect(() => {
    managerAPI.get('/manager/dashboard').then(r => setStats(r.data.stats));
    managerAPI.get('/manager/top-products').then(r => setTop(r.data.products));
  }, []);

  useEffect(() => {
    managerAPI.get(`/manager/revenue?days=${days}`).then(r => setChart(r.data.chart));
  }, [days]);

  if (!stats) return <div className="spinner-wrap" style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>;

  const maxRev = Math.max(...chart.map(c => c.revenue), 1);

  const STATS = [
    { label: 'Aaj ke Orders', value: stats.todayOrders, icon: '📦', color: 'var(--info)' },
    { label: 'Aaj ki Kamai', value: '₹' + stats.todayRevenue, icon: '💰', color: 'var(--gold)' },
    { label: 'Hafte ke Orders', value: stats.weekOrders, icon: '📊', color: '#745084' },
    { label: 'Hafte ki Kamai', value: '₹' + stats.weekRevenue, icon: '💹', color: 'var(--gold-light)' },
    { label: 'Total Revenue', value: '₹' + stats.totalRevenue, icon: '🏦', color: 'var(--success)' },
    { label: 'Pending Orders', value: stats.pendingOrders, icon: '⏳', color: 'var(--warning)' },
    { label: 'Total Products', value: stats.totalProducts, icon: '🪴', color: 'var(--gold)' },
    { label: 'Low Stock', value: stats.lowStock, icon: '⚠️', color: 'var(--warning)' },
    { label: 'Out of Stock', value: stats.outOfStock, icon: '❌', color: 'var(--danger)' },
    { label: 'Total Customers', value: stats.totalCustomers, icon: '👥', color: 'var(--info)' },
    { label: 'Blocked', value: stats.blockedCustomers, icon: '⛔', color: 'var(--danger)' },
    { label: 'Notifications', value: stats.unreadNotifs, icon: '🔔', color: '#745084' },
  ];

  return (
    <div style={{ padding: '0 8px' }}>
      {/* Header */}
      <div className="portal-heading" style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>Nursery overview</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Orders, sales and inventory at a glance</p>
      </div>

      {/* Stat Cards - Responsive Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 140px), 1fr))', gap: 16, marginBottom: 28 }}>
        {STATS.map(s => (
          <div key={s.label} className="portal-stat-card" style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)', padding: '20px 16px',
            borderTop: `3px solid ${s.color}`, transition: 'all .3s ease',
            display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
          >
            <div className="portal-stat-icon" aria-hidden="true" style={{ marginBottom: 12 }}>{s.icon}</div>
            <div style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 'clamp(22px, 4vw, 26px)', fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Revenue Chart */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 3vw, 24px)', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 'clamp(18px, 4vw, 20px)', color: 'var(--gold)', margin: 0 }}>📈 Revenue Chart</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[7, 14, 30].map(d => (
              <button key={d} onClick={() => setDays(d)} style={{
                padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer',
                background: days === d ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface2)',
                border: `1px solid ${days === d ? 'transparent' : 'var(--border)'}`,
                color: days === d ? 'var(--bg)' : 'var(--text-muted)',
                transition: 'all .2s ease', flex: '1 1 auto'
              }}>{d} Din</button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 200, overflowX: 'auto', paddingBottom: 32, WebkitOverflowScrolling: 'touch' }}>
          {chart.map((d, i) => (
            <div key={i} style={{ flex: 1, minWidth: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              {d.revenue > 0 && <div style={{ fontSize: 10, color: 'var(--gold)', fontWeight: 700, whiteSpace: 'nowrap' }}>₹{d.revenue}</div>}
              <div style={{
                width: '100%', maxWidth: '30px', borderRadius: '4px 4px 0 0',
                background: `linear-gradient(180deg, var(--gold) 0%, var(--gold-dark) 100%)`,
                height: `${Math.max((d.revenue / maxRev) * 150, d.revenue > 0 ? 4 : 0)}px`,
                transition: 'height .4s ease', opacity: d.revenue > 0 ? 1 : 0.1,
              }} />
              <div style={{ fontSize: 10, color: 'var(--text-dim)', whiteSpace: 'nowrap', transform: 'rotate(-45deg)', transformOrigin: 'top left', marginLeft: 12 }}>{d.date}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Products Table */}
      {top.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 'clamp(18px, 4vw, 20px)', color: 'var(--gold)', margin: 0 }}>🏆 Top Selling Plants</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '550px', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>#</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Plant</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Bika</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Stock</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Rating</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Price</th>
                </tr>
              </thead>
              <tbody>
                {top.map((p, i) => (
                  <tr key={p._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px' }}><strong style={{ color: i < 3 ? 'var(--gold)' : 'var(--text-muted)', fontSize: 16 }}>{i < 3 ? ['🥇','🥈','🥉'][i] : i+1}</strong></td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={p.images?.[0] || ''} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', background: 'var(--bg3)' }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--gold)', textTransform: 'capitalize' }}>{p.category}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}><strong style={{ color: 'var(--success)', fontSize: 14 }}>{p.sold}</strong></td>
                    <td style={{ padding: '12px 16px' }}><span style={{ padding: '4px 8px', borderRadius: 4, background: p.stock === 0 ? 'rgba(255,0,0,0.1)' : 'transparent', color: p.stock === 0 ? 'var(--danger)' : p.stock <= 10 ? 'var(--warning)' : 'var(--success)', fontWeight: 700, fontSize: 13 }}>{p.stock}</span></td>
                    <td style={{ padding: '12px 16px' }}><span style={{ color: 'var(--gold)' }}>{'★'.repeat(Math.round(p.ratings||0))}</span> <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.ratings?.toFixed(1)}</span></td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--gold-light)' }}>₹{p.discountPrice > 0 ? p.discountPrice : p.price}</td>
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

// ─────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────
export function ManagerAnalytics() {
  const [catData, setCatData] = useState([]);
  const [orders, setOrders] = useState({ statuses: {}, payments: {} });

  useEffect(() => {
    managerAPI.get('/manager/category-sales').then(r => setCatData(r.data.categories || []));
    managerAPI.get('/orders/manager/all?limit=200').then(r => {
      const statuses = {}, payments = {};
      (r.data.orders || []).forEach(o => {
        statuses[o.orderStatus] = (statuses[o.orderStatus] || 0) + 1;
        payments[o.paymentMethod] = (payments[o.paymentMethod] || 0) + 1;
      });
      setOrders({ statuses, payments });
    });
  }, []);

  const maxRev = Math.max(...catData.map(c => c.revenue), 1);
  const STATUS_COLORS = { placed:'var(--info)', confirmed:'#ce93d8', packing:'var(--warning)', shipped:'var(--info)', out_for_delivery:'#ffd54f', delivered:'var(--success)', cancelled:'var(--danger)' };

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>📈 Analytics</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Sales aur orders ka analysis</p>
      </div>

      {/* Auto-fitting grid for mobile responsiveness */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24 }}>
        
        {/* Category Revenue */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 24, color: 'var(--gold)' }}>Category Revenue</h3>
          {catData.map((c, i) => (
            <div key={c._id} style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}>
                <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{c._id || 'Other'}</span>
                <span style={{ color: 'var(--gold)', fontWeight: 700 }}>₹{c.revenue} <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: 12 }}>({c.totalSold} sold)</span></span>
              </div>
              <div style={{ height: 8, background: 'var(--surface2)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: `linear-gradient(90deg,var(--gold),var(--gold-dark))`, width: `${(c.revenue / maxRev) * 100}%`, borderRadius: 4, transition: 'width .8s ease-out' }} />
              </div>
            </div>
          ))}
          {catData.length === 0 && <p style={{ color: 'var(--text-dim)', fontSize: 14, textAlign: 'center', padding: 20 }}>Data nahi hai abhi</p>}
        </div>

        {/* Right Column (Status & Payment) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Order Status */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)' }}>Order Status</h3>
            {Object.entries(orders.statuses).map(([s, c]) => (
              <div key={s} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--surface2)' }}>
                <span style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', padding: '4px 10px', borderRadius: 20, background: 'var(--surface2)', color: 'var(--text)' }}>{s.replace('_', ' ')}</span>
                <strong style={{ fontSize: 16, color: STATUS_COLORS[s] || 'var(--text)' }}>{c}</strong>
              </div>
            ))}
            {Object.keys(orders.statuses).length === 0 && <p style={{ color: 'var(--text-dim)', fontSize: 14 }}>Orders nahi hain</p>}
          </div>

          {/* Payment */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)' }}>Payment Methods</h3>
            {Object.entries(orders.payments).map(([p, c]) => (
              <div key={p} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--surface2)' }}>
                <span style={{ textTransform: 'uppercase', fontWeight: 600, fontSize: 14 }}>💵 {p}</span>
                <strong style={{ fontSize: 16, color: 'var(--gold)' }}>{c}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────
// STAFF MANAGEMENT
// ─────────────────────────────────────
const EMPTY_S = { name:'', email:'', password:'', phone:'', permissions:{manageProducts:true,manageOrders:true,manageStock:true,manageCoupons:false} };
const PERM_LABELS = { manageProducts:'🪴 Products', manageOrders:'📦 Orders', manageStock:'📉 Stock', manageCoupons:'🎁 Coupons' };

export function ManagerStaff() {
  const [staffList, setStaffList] = useState([]);
  const [form, setForm] = useState(EMPTY_S);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');

  const load = () => managerAPI.get('/manager/staff').then(r => setStaffList(r.data.staff || []));
  useEffect(() => { load(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const handlePerm = e => setForm(f => ({ ...f, permissions: { ...f.permissions, [e.target.name]: e.target.checked } }));

  const submit = async e => {
    e.preventDefault();
    try {
      if (editing) await managerAPI.put(`/manager/staff/${editing}`, { name: form.name, phone: form.phone, permissions: form.permissions });
      else await managerAPI.post('/manager/staff', form);
      setMsg(editing ? '✅ Staff update ho gaya!' : '✅ Naya staff add ho gaya!');
      setMsgType('success'); setForm(EMPTY_S); setEditing(null); load();
    } catch (err) { setMsg(err.response?.data?.message || 'Error'); setMsgType('error'); }
  };

  const del = async id => {
    if (!window.confirm('Staff delete karna chahte ho?')) return;
    await managerAPI.delete(`/manager/staff/${id}`); load();
  };

  const toggleActive = async (id, val) => {
    await managerAPI.put(`/manager/staff/${id}`, { isActive: val }); load();
  };

  const startEdit = s => { setEditing(s._id); setForm({ ...s, password: '' }); setMsg(''); };

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>👷 Staff Management</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{staffList.length} staff members</p>
      </div>

      <div className="staff-grid" style={{ display: 'grid', gap: 24, alignItems: 'flex-start' }}>
        
        {/* Form Container */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)' }}>
            {editing ? '✏️ Staff Edit Karo' : '➕ Naya Staff Add Karo'}
          </h3>
          {msg && <div className={`alert alert-${msgType}`} style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14, background: msgType==='success'?'rgba(76,175,80,0.1)':'rgba(244,67,54,0.1)', color: msgType==='success'?'var(--success)':'var(--danger)' }}>{msg}</div>}
          
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Naam *</label>
              <input className="form-control" name="name" value={form.name} onChange={handle} required placeholder="Staff ka naam" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>
            {!editing && <>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Email *</label>
                <input className="form-control" name="email" type="email" value={form.email} onChange={handle} required placeholder="email@example.com" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
              </div>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Password *</label>
                <input className="form-control" name="password" type="password" value={form.password} onChange={handle} required placeholder="Min 6 characters" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
              </div>
            </>}
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Phone</label>
              <input className="form-control" name="phone" value={form.phone} onChange={handle} placeholder="10 digit" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>

            {/* Permissions */}
            <div style={{ background: 'var(--surface2)', borderRadius: 12, padding: '16px', marginTop: 8 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 16 }}>Permissions</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                {Object.keys(form.permissions).map(k => (
                  <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, cursor: 'pointer', color: 'var(--text)', flex: '1 1 45%' }}>
                    <input type="checkbox" name={k} checked={form.permissions[k]} onChange={handlePerm} style={{ accentColor: 'var(--gold)', width: 18, height: 18, cursor: 'pointer' }} />
                    {PERM_LABELS[k]}
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <button className="btn btn-primary" type="submit" style={{ flex: 1, padding: '12px', borderRadius: 8, background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}>💾 Save Karo</button>
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(EMPTY_S); setMsg(''); }} style={{ flex: 1, padding: '12px', borderRadius: 8, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text)', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>}
            </div>
          </form>
        </div>

        {/* Staff Table Container */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 20, color: 'var(--gold)', margin: 0 }}>Staff List</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '650px', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Naam</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Email</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Permissions</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Status</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map(s => (
                  <tr key={s._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', fontSize: 14, flexShrink: 0 }}>
                          {s.name?.charAt(0).toUpperCase()}
                        </div>
                        <strong style={{ fontSize: 14 }}>{s.name}</strong>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: 'var(--text-muted)' }}>{s.email}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {Object.entries(s.permissions).map(([k, v]) => (
                          <span key={k} style={{
                            padding: '4px 10px', borderRadius: 50, fontSize: 11, fontWeight: 600,
                            background: v ? 'rgba(201,168,76,0.1)' : 'rgba(150,150,150,0.1)',
                            color: v ? 'var(--gold)' : 'var(--text-dim)',
                            border: `1px solid ${v ? 'rgba(201,168,76,0.3)' : 'var(--border)'}`,
                          }}>{k.replace('manage', '')}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <button onClick={() => toggleActive(s._id, !s.isActive)} style={{
                        padding: '6px 14px', borderRadius: 50, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 12, transition: 'all .2s',
                        background: s.isActive ? 'rgba(76,175,80,0.1)' : 'rgba(229,57,53,0.1)',
                        color: s.isActive ? 'var(--success)' : 'var(--danger)',
                      }}>{s.isActive ? '● Active' : '● Inactive'}</button>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => startEdit(s)} style={{ padding: '6px 12px', borderRadius: 6, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Edit</button>
                        <button onClick={() => del(s._id)} style={{ padding: '6px 12px', borderRadius: 6, background: 'rgba(244,67,54,0.1)', border: '1px solid rgba(244,67,54,0.2)', color: 'var(--danger)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {staffList.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)', fontSize: 14 }}>Koi staff nahi hai abhi</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      {/* Scope CSS for Manager Staff Layout Grid */}
      <style>{`
        .staff-grid { grid-template-columns: 340px 1fr; }
        @media(max-width: 950px) { .staff-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}