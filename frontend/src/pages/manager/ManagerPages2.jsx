import { useState, useEffect } from 'react';
import { managerAPI } from '../../services/api';

// ---- CUSTOMERS ----
export function ManagerCustomers() {
  const [customers, setCustomers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [blockForm, setBlockForm] = useState({ reason: '' });
  const [penaltyForm, setPenaltyForm] = useState({ amount: '', reason: '' });
  const [msg, setMsg] = useState('');

  const load = () => managerAPI.get(`/manager/customers?search=${search}&status=${statusFilter}`).then(r => setCustomers(r.data.customers));
  useEffect(() => { load(); }, [search, statusFilter]);

  const selectCustomer = async (c) => {
    setSelected(c); setMsg('');
    managerAPI.get(`/manager/customers/${c._id}`).then(r => { setSelected(r.data.customer); setSelectedOrders(r.data.orders); });
  };

  const block = async () => {
    if (!blockForm.reason) return;
    await managerAPI.put(`/manager/customers/${selected._id}/block`, blockForm);
    setMsg('Customer block ho gaya'); load();
    managerAPI.get(`/manager/customers/${selected._id}`).then(r => setSelected(r.data.customer));
  };
  const unblock = async () => {
    await managerAPI.put(`/manager/customers/${selected._id}/unblock`);
    setMsg('Customer unblock ho gaya'); load();
    managerAPI.get(`/manager/customers/${selected._id}`).then(r => setSelected(r.data.customer));
  };
  const issuePenalty = async () => {
    if (!penaltyForm.amount || !penaltyForm.reason) return;
    await managerAPI.post(`/manager/customers/${selected._id}/penalty`, penaltyForm);
    setMsg(`₹${penaltyForm.amount} penalty issue ho gaya`); setPenaltyForm({ amount: '', reason: '' });
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16, color: '#1a3a1f' }}>👥 Customers</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>
        {/* List */}
        <div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <input className="form-control" placeholder="Search naam/phone/email..." value={search} onChange={e => setSearch(e.target.value)} />
            <select className="form-control" style={{ width: 140 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">Sab</option><option value="active">Active</option><option value="blocked">Blocked</option>
            </select>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Naam</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Status</th></tr></thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c._id} onClick={() => selectCustomer(c)} style={{ cursor: 'pointer', background: selected?._id === c._id ? '#e8f5e9' : 'transparent' }}>
                      <td><strong>{c.name}</strong></td>
                      <td style={{ fontSize: 12 }}>{c.phone}</td>
                      <td>{c.totalOrders}</td>
                      <td>₹{c.totalSpent}</td>
                      <td><span style={{ padding: '3px 8px', borderRadius: 50, fontSize: 11, fontWeight: 600, background: c.isBlocked ? '#ffebee' : '#e8f5e9', color: c.isBlocked ? '#c62828' : '#2d6a35' }}>{c.isBlocked ? 'Blocked' : 'Active'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        {/* Detail Panel */}
        {selected && (
          <div>
            <div className="card" style={{ padding: '20px', marginBottom: 14 }}>
              <h3 style={{ marginBottom: 8, fontSize: 15 }}>{selected.name}</h3>
              <p style={{ fontSize: 12, color: '#6a8a6c', marginBottom: 12 }}>{selected.phone} {selected.email && `| ${selected.email}`}</p>
              {msg && <div className="alert alert-success" style={{ marginBottom: 10 }}>{msg}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                {[['Orders', selected.totalOrders], ['Spent', '₹' + selected.totalSpent], ['Points', selected.loyaltyPoints], ['Penalties', selected.penalties?.length || 0]].map(([l, v]) => (
                  <div key={l} style={{ background: '#f9fdf9', borderRadius: 8, padding: '10px', textAlign: 'center' }}><div style={{ fontWeight: 800, fontSize: 16, color: '#2d6a35' }}>{v}</div><div style={{ fontSize: 11, color: '#6a8a6c' }}>{l}</div></div>
                ))}
              </div>
              {selected.isBlocked ? (
                <div>
                  <div className="alert alert-error" style={{ fontSize: 12 }}>Blocked: {selected.blockReason}</div>
                  <button className="btn btn-primary btn-block btn-sm" onClick={unblock}>Unblock karo</button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    <input className="form-control" placeholder="Block reason..." value={blockForm.reason} onChange={e => setBlockForm({ reason: e.target.value })} style={{ fontSize: 12 }} />
                    <button className="btn btn-danger btn-sm" onClick={block}>Block</button>
                  </div>
                </div>
              )}
            </div>
            <div className="card" style={{ padding: '20px', marginBottom: 14 }}>
              <h4 style={{ marginBottom: 10, fontSize: 13 }}>Issue Penalty</h4>
              <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                <input className="form-control" placeholder="₹ Amount" type="number" value={penaltyForm.amount} onChange={e => setPenaltyForm(f => ({ ...f, amount: e.target.value }))} style={{ fontSize: 12 }} />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="form-control" placeholder="Reason..." value={penaltyForm.reason} onChange={e => setPenaltyForm(f => ({ ...f, reason: e.target.value }))} style={{ fontSize: 12 }} />
                <button className="btn btn-warning btn-sm" onClick={issuePenalty}>Issue</button>
              </div>
              {selected.penalties?.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  {selected.penalties.slice(-3).map((p, i) => (
                    <div key={i} style={{ fontSize: 11, padding: '4px 0', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{p.reason}</span><span style={{ fontWeight: 700, color: p.status === 'paid' ? '#2d6a35' : '#e65100' }}>₹{p.amount}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {selectedOrders.length > 0 && (
              <div className="card" style={{ padding: '20px' }}>
                <h4 style={{ marginBottom: 10, fontSize: 13 }}>Recent Orders</h4>
                {selectedOrders.slice(0, 5).map(o => (
                  <div key={o._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e8f5e9', fontSize: 12 }}>
                    <span><strong>{o.orderNumber}</strong></span>
                    <span style={{ fontWeight: 700 }}>₹{o.totalAmount}</span>
                    <span className={`status-badge status-${o.orderStatus}`}>{o.orderStatus}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- ORDERS (view only) ----
export function ManagerOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    managerAPI.get(`/orders/manager/all?status=${filter}&limit=50`).then(r => setOrders(r.data.orders)).finally(() => setLoading(false));
  }, [filter]);
  return (
    <div>
      <h2 style={{ marginBottom: 16, color: '#1a3a1f' }}>📦 All Orders</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {['','placed','confirmed','packing','shipped','out_for_delivery','delivered','cancelled'].map(s => (
          <button key={s} className={`btn btn-sm ${filter===s?'btn-primary':'btn-ghost'}`} onClick={() => setFilter(s)}>{s||'Sab'}</button>
        ))}
      </div>
      {loading ? <div className="spinner-wrap"><div className="spinner" /></div> : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td><div>{o.customer?.name}</div><div style={{fontSize:11,color:'#6a8a6c'}}>{o.customer?.phone}</div></td>
                    <td style={{fontSize:12}}>{o.items.length} items</td>
                    <td style={{fontWeight:700}}>₹{o.totalAmount}</td>
                    <td style={{fontSize:12}}>{new Date(o.createdAt).toLocaleDateString('hi-IN')}</td>
                    <td><span className={`status-badge status-${o.orderStatus}`}>{o.orderStatus}</span></td>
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

// ---- STOCK (view only) ----
export function ManagerStock() {
  const [analysis, setAnalysis] = useState(null);
  useEffect(() => { managerAPI.get('/manager/stock-analysis').then(r => setAnalysis(r.data)); }, []);
  if (!analysis) return <div className="spinner-wrap"><div className="spinner" /></div>;
  return (
    <div>
      <h2 style={{ marginBottom: 16, color: '#1a3a1f' }}>📉 Stock Analysis</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 24 }}>
        {[['❌','Out of Stock',analysis.summary.outOfStockCount,'#e53935'],['⚠️','Low Stock',analysis.summary.lowStockCount,'#e65100'],['✅','Healthy',analysis.summary.healthyCount,'#2d6a35']].map(([icon,label,val,color])=>(
          <div key={label} className="card" style={{padding:'20px',textAlign:'center',borderTop:`3px solid ${color}`}}><div style={{fontSize:24}}>{icon}</div><div style={{fontSize:24,fontWeight:800,color}}>{val}</div><div style={{fontSize:12,color:'#6a8a6c'}}>{label}</div></div>
        ))}
      </div>
      {analysis.suggestions.length > 0 && (
        <div className="card" style={{ padding: '20px', marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12, fontSize: 15 }}>💡 Suggestions</h3>
          {analysis.suggestions.map((s, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #e8f5e9', fontSize: 13 }}>
              <span style={{ color: s.type === 'critical' ? '#e53935' : s.type === 'warning' ? '#e65100' : '#1976d2', fontSize: 16 }}>{s.type === 'critical' ? '❌' : s.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
              <span>{s.message}</span>
            </div>
          ))}
        </div>
      )}
      {analysis.outOfStock.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ padding: '14px 20px', background: '#ffebee', borderBottom: '1px solid #ffcdd2' }}><h3 style={{ color: '#c62828', fontSize: 14 }}>❌ Out of Stock ({analysis.outOfStock.length})</h3></div>
          <div className="table-wrap"><table><thead><tr><th>Naam</th><th>Category</th><th>Bika</th><th>Price</th></tr></thead>
            <tbody>{analysis.outOfStock.map(p => (<tr key={p._id}><td><strong>{p.name}</strong></td><td style={{textTransform:'capitalize'}}>{p.category}</td><td>{p.sold}</td><td>₹{p.price}</td></tr>))}</tbody>
          </table></div>
        </div>
      )}
    </div>
  );
}

// ---- NOTIFICATIONS ----
export function ManagerNotifications() {
  const [notifs, setNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const load = () => managerAPI.get('/manager/notifications').then(r => { setNotifs(r.data.notifications); setUnreadCount(r.data.unreadCount); });
  useEffect(() => { load(); }, []);
  const markRead = async (id) => { await managerAPI.put(`/manager/notifications/${id}/read`); load(); };
  const markAll = async () => { await managerAPI.put('/manager/notifications/all/read'); load(); };
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ color: '#1a3a1f' }}>🔔 Notifications {unreadCount > 0 && <span style={{ background: '#e53935', color: '#fff', borderRadius: 50, padding: '2px 8px', fontSize: 13, marginLeft: 6 }}>{unreadCount}</span>}</h2>
        {unreadCount > 0 && <button className="btn btn-outline btn-sm" onClick={markAll}>Sab Read Mark karo</button>}
      </div>
      <div>
        {notifs.map(n => (
          <div key={n._id} className="card" style={{ padding: '16px 20px', marginBottom: 10, borderLeft: `4px solid ${n.priority === 'high' ? '#e53935' : n.priority === 'medium' ? '#e65100' : '#1976d2'}`, opacity: n.isRead ? 0.65 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>{n.title}</div>
                <div style={{ fontSize: 13, color: '#555' }}>{n.message}</div>
                <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>{new Date(n.createdAt).toLocaleString('hi-IN')}</div>
              </div>
              {!n.isRead && <button className="btn btn-ghost btn-sm" onClick={() => markRead(n._id)} style={{ whiteSpace: 'nowrap', fontSize: 11 }}>Read karo</button>}
            </div>
          </div>
        ))}
        {notifs.length === 0 && <div className="empty-state"><div className="icon">🔔</div><h3>Koi notification nahi hai</h3></div>}
      </div>
    </div>
  );
}
