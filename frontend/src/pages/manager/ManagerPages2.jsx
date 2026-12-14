import { useState, useEffect } from 'react';
import { managerAPI } from '../../services/api';

const STATUS_LABELS = { placed:'Placed', confirmed:'Confirmed', packing:'Packing', shipped:'Shipped', out_for_delivery:'Out for Delivery', delivered:'Delivered', cancelled:'Cancelled' };

// ─────────────────────────────────────
// CUSTOMERS
// ─────────────────────────────────────
export function ManagerCustomers() {
  const [customers, setCustomers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [blockReason, setBlockReason] = useState('');
  const [penaltyForm, setPenaltyForm] = useState({ amount: '', reason: '' });
  const [msg, setMsg] = useState('');

  const load = () => managerAPI.get(`/manager/customers?search=${search}&status=${statusFilter}`).then(r => setCustomers(r.data.customers || []));
  useEffect(() => { load(); }, [search, statusFilter]);

  const selectCustomer = async c => {
    setSelected(c); setMsg('');
    managerAPI.get(`/manager/customers/${c._id}`).then(r => { setSelected(r.data.customer); setSelectedOrders(r.data.orders || []); });
  };

  const block = async () => {
    if (!blockReason) return;
    await managerAPI.put(`/manager/customers/${selected._id}/block`, { reason: blockReason });
    setMsg('✅ Customer block ho gaya'); setBlockReason(''); load();
    managerAPI.get(`/manager/customers/${selected._id}`).then(r => setSelected(r.data.customer));
  };
  const unblock = async () => {
    await managerAPI.put(`/manager/customers/${selected._id}/unblock`);
    setMsg('✅ Customer unblock ho gaya'); load();
    managerAPI.get(`/manager/customers/${selected._id}`).then(r => setSelected(r.data.customer));
  };
  const issuePenalty = async () => {
    if (!penaltyForm.amount || !penaltyForm.reason) return;
    await managerAPI.post(`/manager/customers/${selected._id}/penalty`, penaltyForm);
    setMsg(`✅ ₹${penaltyForm.amount} penalty issue ho gaya`); setPenaltyForm({ amount: '', reason: '' });
  };

  return (
    <div className="manager-container">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 32, fontWeight: 700, marginBottom: 4 }}>👥 Customers</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{customers.length} customers</p>
      </div>

      {/* Filters */}
      <div className="filter-row" style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <input className="form-control" style={{ flex: '1 1 250px' }} placeholder="🔍 Search naam/phone/email..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-control status-select" style={{ width: 140, flex: '0 1 auto' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Sab</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      <div className="customer-layout" style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 360px' : '1fr', gap: 20, alignItems: 'flex-start' }}>
        {/* Table */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ minWidth: 600, width: '100%' }}>
              <thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Points</th><th>Status</th></tr></thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c._id} onClick={() => selectCustomer(c)} style={{ cursor: 'pointer', background: selected?._id === c._id ? 'rgba(201,168,76,0.06)' : 'transparent', transition: 'background 0.2s' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: c.isBlocked ? 'rgba(229,57,53,0.2)' : 'rgba(201,168,76,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: c.isBlocked ? 'var(--danger)' : 'var(--gold)', fontSize: 14, flexShrink: 0 }}>
                          {c.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name}</div>
                          {c.email && <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{c.email}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{c.phone}</td>
                    <td style={{ fontWeight: 700 }}>{c.totalOrders}</td>
                    <td style={{ color: 'var(--gold-light)', fontWeight: 700 }}>₹{c.totalSpent}</td>
                    <td style={{ color: 'var(--gold)' }}>⭐{c.loyaltyPoints}</td>
                    <td><span style={{ padding: '4px 12px', borderRadius: 50, fontSize: 11, fontWeight: 700, background: c.isBlocked ? 'rgba(229,57,53,0.15)' : 'rgba(76,175,80,0.15)', color: c.isBlocked ? 'var(--danger)' : 'var(--success)', whiteSpace: 'nowrap' }}>{c.isBlocked ? '⛔ Blocked' : '✓ Active'}</span></td>
                  </tr>
                ))}
                {customers.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Koi customer nahi mila</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="customer-detail" style={{ position: 'sticky', top: 20 }}>
            {/* Profile */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20, marginBottom: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--bg)', fontSize: 20, flexShrink: 0 }}>
                    {selected.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 17 }}>{selected.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{selected.phone}</div>
                    {selected.email && <div style={{ fontSize: 12, color: 'var(--gold)' }}>{selected.email}</div>}
                  </div>
                </div>
                <button onClick={() => setSelected(null)} style={{ background: 'var(--surface2)', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18, width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
              </div>

              {msg && <div className="alert alert-success" style={{ marginBottom: 12, padding: '8px 12px', borderRadius: 8, fontSize: 13 }}>{msg}</div>}

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10, marginBottom: 16 }}>
                {[['📦', 'Orders', selected.totalOrders], ['💰', 'Spent', '₹'+selected.totalSpent], ['⭐', 'Points', selected.loyaltyPoints], ['⚠️', 'Penalties', selected.penalties?.length||0]].map(([icon,l,v]) => (
                  <div key={l} style={{ background: 'var(--surface2)', borderRadius: 12, padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 20, marginBottom: 4 }}>{icon}</div>
                    <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--gold-light)' }}>{v}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{l}</div>
                  </div>
                ))}
              </div>

              {/* Block/Unblock */}
              {selected.isBlocked ? (
                <div>
                  <div className="alert alert-error" style={{ fontSize: 13, marginBottom: 10, background: 'rgba(229,57,53,0.1)', color: 'var(--danger)', padding: '10px', borderRadius: 8 }}>⛔ Blocked: {selected.blockReason}</div>
                  <button className="btn btn-primary btn-block" style={{ width: '100%', padding: '10px', borderRadius: 8 }} onClick={unblock}>✅ Unblock Karo</button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="form-control" placeholder="Block reason..." value={blockReason} onChange={e => setBlockReason(e.target.value)} style={{ fontSize: 13, flex: 1 }} />
                  <button className="btn btn-danger" style={{ padding: '8px 16px', borderRadius: 8 }} onClick={block}>Block</button>
                </div>
              )}
            </div>

            {/* Penalty */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20, marginBottom: 14 }}>
              <h4 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 18, marginBottom: 12, color: 'var(--warning)', fontWeight: 700 }}>⚠️ Penalty Issue Karo</h4>
              <div className="penalty-form" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input className="form-control" placeholder="₹ Amount" type="number" value={penaltyForm.amount} onChange={e => setPenaltyForm(f => ({ ...f, amount: e.target.value }))} style={{ fontSize: 13, width: '30%' }} />
                <input className="form-control" placeholder="Reason" value={penaltyForm.reason} onChange={e => setPenaltyForm(f => ({ ...f, reason: e.target.value }))} style={{ fontSize: 13, flex: 1 }} />
                <button className="btn" style={{ background: 'rgba(255,152,0,0.15)', border: '1px solid var(--warning)', color: 'var(--warning)', padding: '8px 12px', borderRadius: 8, fontWeight: 600 }} onClick={issuePenalty}>Issue</button>
              </div>
              {selected.penalties?.slice(-3).map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 0', borderBottom: i !== selected.penalties.slice(-3).length - 1 ? '1px solid var(--border)' : 'none', color: 'var(--text-muted)' }}>
                  <span>{p.reason}</span><span style={{ fontWeight: 700, color: 'var(--warning)' }}>₹{p.amount}</span>
                </div>
              ))}
            </div>

            {/* Recent Orders */}
            {selectedOrders.length > 0 && (
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <h4 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 18, marginBottom: 12, color: 'var(--gold)', fontWeight: 700 }}>📦 Recent Orders</h4>
                {selectedOrders.slice(0, 5).map(o => (
                  <div key={o._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                    <strong style={{ color: 'var(--gold)' }}>{o.orderNumber}</strong>
                    <span style={{ fontWeight: 700 }}>₹{o.totalAmount}</span>
                    <span className={`status-badge status-${o.orderStatus}`} style={{ fontSize: 11, padding: '4px 8px', borderRadius: 4 }}>{STATUS_LABELS[o.orderStatus]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @media(max-width:900px) {
          .customer-layout { grid-template-columns: 1fr !important; }
          .customer-detail { position: static !important; margin-top: 20px; }
        }
        @media(max-width:500px) {
          .filter-row { flex-direction: column; }
          .filter-row .status-select { width: 100% !important; }
          .penalty-form { flex-direction: column; }
          .penalty-form input { width: 100% !important; }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────
// ORDERS
// ─────────────────────────────────────
export function ManagerOrders() {
  const [returnMessage, setReturnMessage] = useState('');
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    managerAPI.get(`/orders/manager/all?status=${filter}&limit=50`).then(r => setOrders(r.data.orders || [])).finally(() => setLoading(false));
  }, [filter]);

  const FILTERS = ['', 'placed', 'confirmed', 'packing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

  const reviewReturn = async (orderId, status) => {
    const refundReference = status === 'refunded' ? window.prompt('Enter the completed refund reference') : undefined;
    if (status === 'refunded' && !refundReference?.trim()) return;
    setReturnMessage('');
    try {
      const { data } = await managerAPI.patch(`/orders/${orderId}/return`, { status, refundReference });
      setOrders(previous => previous.map(order => order._id === orderId ? { ...order, returnRequest: data.order.returnRequest } : order));
    } catch (error) {
      setReturnMessage(error.response?.data?.message || 'Return update failed.');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 32, fontWeight: 700, marginBottom: 4 }}>📦 All Orders</h1>
        {returnMessage && <p role="status">{returnMessage}</p>}
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{orders.length} orders</p>
      </div>

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {FILTERS.map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '8px 16px', borderRadius: 50, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            background: filter === s ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface)',
            border: `1px solid ${filter === s ? 'transparent' : 'var(--border)'}`,
            color: filter === s ? 'var(--bg)' : 'var(--text)',
            transition: 'all .2s',
            boxShadow: filter === s ? '0 4px 10px rgba(201,168,76,0.3)' : 'none'
          }}>{s ? STATUS_LABELS[s] : '🌿 Sab'}</button>
        ))}
      </div>

      {loading ? <div className="spinner-wrap" style={{ padding: '40px 0' }}><div className="spinner" /></div> : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ minWidth: 700, width: '100%' }}>
              <thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id} style={{ transition: 'background 0.2s' }}>
                    <td><strong style={{ color: 'var(--gold)', fontSize: 14 }}>{o.orderNumber}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{o.customer?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.customer?.phone}</div>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{o.items?.length} items</td>
                    <td><strong style={{ color: 'var(--gold-light)', fontSize: 14 }}>₹{o.totalAmount}</strong></td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{new Date(o.createdAt).toLocaleDateString('hi-IN')}</td>
                    <td><span className={`status-badge status-${o.orderStatus}`} style={{ padding: '6px 12px', borderRadius: 50, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{STATUS_LABELS[o.orderStatus]}</span>
                      {o.deliverySlot && <p>{o.deliveryDate && `${o.deliveryDate} · `}{o.deliverySlot}</p>}
                      {o.returnRequest?.status && <p>Return: {o.returnRequest.status} · {o.returnRequest.reason}</p>}
                      {o.returnRequest?.status === 'requested' && (
                        <div>
                          <button className="btn" onClick={() => reviewReturn(o._id, 'approved')}>Approve</button>
                          <button className="btn" onClick={() => reviewReturn(o._id, 'rejected')}>Reject</button>
                        </div>
                      )}
                      {o.returnRequest?.status === 'approved' && (
                        <button className="btn" onClick={() => reviewReturn(o._id, 'refunded')}>Record refund</button>
                      )}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 50, color: 'var(--text-dim)' }}>Koi order nahi mila</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────
// STOCK
// ─────────────────────────────────────
export function ManagerStock() {
  const [analysis, setAnalysis] = useState(null);
  useEffect(() => { managerAPI.get('/manager/stock-analysis').then(r => setAnalysis(r.data)); }, []);
  if (!analysis) return <div className="spinner-wrap" style={{ padding: '60px 0' }}><div className="spinner" /></div>;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 32, fontWeight: 700, marginBottom: 4 }}>📉 Stock Analysis</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Products ka stock overview</p>
      </div>

      {/* Summary Cards */}
      <div className="stock-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        {[['❌','Out of Stock', analysis.summary.outOfStockCount,'var(--danger)'],['⚠️','Low Stock', analysis.summary.lowStockCount,'var(--warning)'],['✅','Healthy', analysis.summary.healthyCount,'var(--success)']].map(([icon,label,val,color]) => (
          <div key={label} style={{ background: 'var(--surface)', border: `1px solid var(--border)`, borderTop: `4px solid ${color}`, borderRadius: 'var(--radius-lg)', padding: '24px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>{icon}</div>
            <div style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 36, fontWeight: 700, color }}>{val}</div>
            <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Suggestions */}
      {analysis.suggestions?.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 24, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 16, color: 'var(--gold)', fontWeight: 700 }}>💡 Suggestions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {analysis.suggestions.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '12px 16px', background: 'var(--surface2)', borderRadius: 8, fontSize: 14 }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{s.type === 'critical' ? '❌' : s.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
                <span style={{ color: s.type === 'critical' ? 'var(--danger)' : s.type === 'warning' ? 'var(--warning)' : 'var(--info)', fontWeight: 500 }}>{s.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Out of Stock Table */}
      {analysis.outOfStock?.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid rgba(229,57,53,0.3)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: 24 }}>
          <div style={{ padding: '16px 20px', background: 'rgba(229,57,53,0.08)', borderBottom: '1px solid rgba(229,57,53,0.2)' }}>
            <h3 style={{ color: 'var(--danger)', fontSize: 16, fontWeight: 700, margin: 0 }}>❌ Out of Stock ({analysis.outOfStock.length})</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ minWidth: 500, width: '100%' }}>
              <thead><tr><th>Naam</th><th>Category</th><th>Bika</th><th>Price</th></tr></thead>
              <tbody>
                {analysis.outOfStock.map(p => (
                  <tr key={p._id}>
                    <td><strong style={{ fontSize: 14 }}>{p.name}</strong></td>
                    <td><span style={{ textTransform: 'capitalize', color: 'var(--gold)', background: 'rgba(201,168,76,0.1)', padding: '4px 10px', borderRadius: 4, fontSize: 12 }}>{p.category}</span></td>
                    <td style={{ fontSize: 14 }}>{p.sold}</td>
                    <td style={{ color: 'var(--gold-light)', fontWeight: 700, fontSize: 14 }}>₹{p.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Low Stock Table */}
      {analysis.lowStock?.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid rgba(255,152,0,0.3)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', background: 'rgba(255,152,0,0.08)', borderBottom: '1px solid rgba(255,152,0,0.2)' }}>
            <h3 style={{ color: 'var(--warning)', fontSize: 16, fontWeight: 700, margin: 0 }}>⚠️ Low Stock ({analysis.lowStock.length})</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ minWidth: 600, width: '100%' }}>
              <thead><tr><th>Naam</th><th>Category</th><th>Stock</th><th>Threshold</th><th>Price</th></tr></thead>
              <tbody>
                {analysis.lowStock.map(p => (
                  <tr key={p._id}>
                    <td><strong style={{ fontSize: 14 }}>{p.name}</strong></td>
                    <td><span style={{ textTransform: 'capitalize', color: 'var(--gold)', background: 'rgba(201,168,76,0.1)', padding: '4px 10px', borderRadius: 4, fontSize: 12 }}>{p.category}</span></td>
                    <td><strong style={{ color: 'var(--bg)', background: 'var(--warning)', padding: '4px 10px', borderRadius: 50, fontSize: 12 }}>{p.stock}</strong></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{p.stockThreshold}</td>
                    <td style={{ color: 'var(--gold-light)', fontWeight: 700, fontSize: 14 }}>₹{p.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style>{`
        @media(max-width: 768px) {
          .stock-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media(max-width: 500px) {
          .stock-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────
export function ManagerNotifications() {
  const [notifs, setNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');

  const load = () => managerAPI.get('/manager/notifications').then(r => {
    setNotifs(r.data.notifications || []);
    setUnreadCount(r.data.unreadCount || 0);
  });

  useEffect(() => { load(); }, []);
  const markRead = async id => { await managerAPI.put(`/manager/notifications/${id}/read`); load(); };
  const markAll = async () => { await managerAPI.put('/manager/notifications/all/read'); load(); };

  const PRIORITY_COLORS = { high: 'var(--danger)', medium: 'var(--warning)', low: 'var(--info)' };
  const PRIORITY_BG = { high: 'rgba(229,57,53,0.08)', medium: 'rgba(255,152,0,0.08)', low: 'rgba(79,195,247,0.08)' };

  const filtered = filter === 'unread' ? notifs.filter(n => !n.isRead) : notifs;

  return (
    <div>
      <div className="notif-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 32, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center' }}>
            🔔 Notifications
            {unreadCount > 0 && <span style={{ background: 'var(--danger)', color: '#fff', borderRadius: 50, padding: '2px 10px', fontSize: 14, marginLeft: 12, fontFamily: "'DM Sans Variable',sans-serif", fontWeight: 800 }}>{unreadCount}</span>}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{notifs.length} total notifications</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, background: 'var(--surface2)', padding: 4, borderRadius: 50 }}>
            {['all','unread'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '8px 16px', borderRadius: 50, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                background: filter === f ? 'var(--surface)' : 'transparent',
                border: 'none',
                color: filter === f ? 'var(--gold)' : 'var(--text-muted)',
                boxShadow: filter === f ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                transition: 'all .2s',
              }}>{f === 'all' ? 'Sab' : 'Unread'}</button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button className="btn" style={{ background: 'rgba(76,175,80,0.1)', color: 'var(--success)', border: '1px solid rgba(76,175,80,0.3)', padding: '8px 16px', borderRadius: 50, fontWeight: 600, fontSize: 13 }} onClick={markAll}>✓ Sab Read Karo</button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map(n => (
          <div key={n._id} style={{
            background: n.isRead ? 'var(--surface)' : PRIORITY_BG[n.priority] || 'var(--surface2)',
            border: `1px solid ${n.isRead ? 'var(--border)' : PRIORITY_COLORS[n.priority] + '40'}`,
            borderLeft: `4px solid ${PRIORITY_COLORS[n.priority] || 'var(--border)'}`,
            borderRadius: 'var(--radius-lg)', padding: '20px',
            opacity: n.isRead ? 0.6 : 1,
            transition: 'transform .2s, opacity .2s',
            boxShadow: n.isRead ? 'none' : '0 4px 12px rgba(0,0,0,0.03)'
          }}>
            <div className="notif-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                  {!n.isRead && <div style={{ width: 10, height: 10, borderRadius: '50%', background: PRIORITY_COLORS[n.priority], flexShrink: 0, boxShadow: `0 0 8px ${PRIORITY_COLORS[n.priority]}` }} />}
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{n.title}</div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: '4px 10px', borderRadius: 50, background: PRIORITY_COLORS[n.priority] + '20', color: PRIORITY_COLORS[n.priority], textTransform: 'uppercase', letterSpacing: 0.5 }}>{n.priority}</span>
                </div>
                <div style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.5 }}>{n.message}</div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)', fontWeight: 500 }}>🕒 {new Date(n.createdAt).toLocaleString('hi-IN')}</div>
              </div>
              {!n.isRead && (
                <button onClick={() => markRead(n._id)} style={{
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '8px 16px', fontSize: 13, color: 'var(--text)',
                  cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.02)', transition: 'all 0.2s'
                }}>✓ Mark Read</button>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border)' }}>
            <div className="icon" style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>🔕</div>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 24, marginBottom: 8, color: 'var(--text)' }}>Koi notification nahi hai</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{filter === 'unread' ? 'Sab read kar liye! Ekdum clean inbux.' : 'Abhi tak koi nayi notification nahi aayi.'}</p>
          </div>
        )}
      </div>

      <style>{`
        @media(max-width: 600px) {
          .notif-header { flex-direction: column; alignItems: flex-start !important; }
          .notif-card { flex-direction: column; }
          .notif-card button { width: 100%; margin-top: 10px; }
        }
      `}</style>
    </div>
  );
}