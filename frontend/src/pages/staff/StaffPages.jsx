import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { customerAPI, ownerAPI, staffAPI } from '../../services/api';
import { useStaffAuth } from '../../context/AuthContexts';

const STATUSES = ['placed','confirmed','packing','shipped','out_for_delivery','delivered','cancelled'];
const STATUS_LABEL = { placed:'Placed', confirmed:'Confirmed', packing:'Packing', shipped:'Shipped', out_for_delivery:'Out for Delivery', ready_for_pickup:'Ready for pickup', delivered:'Delivered', cancelled:'Cancelled' };
const PERM_LABELS = { manageProducts:'🪴 Products', manageOrders:'📦 Orders', manageStock:'📉 Stock', manageCoupons:'🎁 Coupons' };

// ─────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────
export function StaffDashboard() {
  const { staff } = useStaffAuth();
  const [stats, setStats] = useState({});

  useEffect(() => {
    if (staff?.permissions?.manageOrders)
      staffAPI.get('/orders/all?limit=5').then(r => setStats(s => ({
        ...s,
        recentOrders: r.data.orders,
        pendingOrders: r.data.orders?.filter(o => o.orderStatus === 'placed').length,
      })));
    if (staff?.permissions?.manageStock)
      staffAPI.get('/products/staff/all?stockAlert=low&limit=5').then(r => setStats(s => ({ ...s, lowStock: r.data.products })));
  }, [staff]);

  const QUICK = [
    staff?.permissions?.manageProducts && { to: '/staff/products', icon: '🪴', label: 'Products', sub: 'Add/Edit plants' },
    staff?.permissions?.manageOrders   && { to: '/staff/orders',   icon: '📦', label: 'Orders',   sub: stats.pendingOrders > 0 ? `${stats.pendingOrders} pending` : 'Manage orders', alert: stats.pendingOrders > 0 },
    staff?.permissions?.manageStock    && { to: '/staff/stock',    icon: '📉', label: 'Stock',    sub: stats.lowStock?.length > 0 ? `${stats.lowStock.length} low stock` : 'Check stock', alert: stats.lowStock?.length > 0 },
    staff?.permissions?.manageCoupons  && { to: '/staff/coupons',  icon: '🎁', label: 'Coupons',  sub: 'Manage offers' },
  ].filter(Boolean);

  return (
    <div style={{ padding: '0 8px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>
          Namaste, {staff?.name?.split(' ')[0]}! 👷
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Aaj ka kaam shuru karo</p>
      </div>

      {/* Permissions */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 28 }}>
        {Object.entries(staff?.permissions || {}).map(([k, v]) => (
          <span key={k} style={{
            padding: '6px 16px', borderRadius: 50, fontSize: 12, fontWeight: 600,
            background: v ? 'rgba(201,168,76,0.1)' : 'rgba(255,255,255,0.04)',
            color: v ? 'var(--gold)' : 'var(--text-dim)',
            border: `1px solid ${v ? 'rgba(201,168,76,0.3)' : 'var(--border)'}`,
            display: 'flex', alignItems: 'center', gap: 6
          }}>
            {v ? '✓' : '✗'} {PERM_LABELS[k] || k.replace('manage', '')}
          </span>
        ))}
      </div>

      {/* Quick Links */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 160px), 1fr))', gap: 16, marginBottom: 32 }}>
        {QUICK.map(q => (
          <Link key={q.to} to={q.to} style={{ textDecoration: 'none' }}>
            <div style={{
              background: 'var(--surface)', border: `1px solid ${q.alert ? 'rgba(255,152,0,0.4)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-lg)', padding: '24px 16px', textAlign: 'center',
              transition: 'all .3s ease', cursor: 'pointer', height: '100%',
              display: 'flex', flexDirection: 'column', justifyContent: 'center'
            }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.1)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              <div style={{ fontSize: 40, marginBottom: 12 }}>{q.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)', marginBottom: 6 }}>{q.label}</div>
              <div style={{ fontSize: 13, color: q.alert ? 'var(--warning)' : 'var(--text-muted)', fontWeight: q.alert ? 600 : 400 }}>{q.sub}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Orders */}
      {stats.recentOrders?.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(18px, 4vw, 22px)', color: 'var(--gold)', margin: 0 }}>📦 Recent Orders</h3>
            <Link to="/staff/orders" style={{ fontSize: 13, color: 'var(--gold)', textDecoration: 'none', fontWeight: 600, padding: '6px 12px', background: 'rgba(201,168,76,0.1)', borderRadius: 20 }}>Sab dekho →</Link>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '600px', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Order #</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Customer</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Items</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Total</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map(o => (
                  <tr key={o._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 16px' }}><strong style={{ color: 'var(--gold)' }}>{o.orderNumber}</strong></td>
                    <td style={{ padding: '14px 16px', fontSize: 14 }}>{o.customer?.name}</td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>{o.items?.length} items</td>
                    <td style={{ padding: '14px 16px' }}><strong style={{ color: 'var(--gold-light)', fontSize: 15 }}>₹{o.totalAmount}</strong></td>
                    <td style={{ padding: '14px 16px' }}><span className={`status-badge status-${o.orderStatus}`} style={{ padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>{o.fulfillment === 'pickup' && o.orderStatus === 'delivered' ? 'Collected' : STATUS_LABEL[o.orderStatus]}</span>
                      {api !== staffAPI && o.returnRequest?.status && <p style={{ marginTop: 8 }}>Return request: {o.returnRequest.status}</p>}</td>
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
// ORDERS
// ─────────────────────────────────────
export function StaffOrders({ api = staffAPI, listPath = '/orders/all', detailPrefix = '/orders' }) {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [updating, setUpdating] = useState('');
  const [tenders, setTenders] = useState({});
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get(listPath, { params: { status: filter, limit: 50 } }).then(r => setOrders(r.data.orders || []))
      .catch(err => setStatusError(err.response?.data?.message || 'Orders could not be loaded.'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter, api, listPath]);

  const [statusError, setStatusError] = useState('');
  const updateStatus = async (order, status) => {
    setStatusError('');
    const collected = status === 'delivered' && order.paymentMethod === 'cod';
    const collectedMethod = tenders[order._id] || 'cash';
    if (collected && !window.confirm('Confirm receipt of payment by ' + (collectedMethod === 'cash' ? 'cash' : 'offline UPI') + '?')) return;
    setUpdating(order._id);
    try {
      await api.put(`${detailPrefix}/${order._id}/status`, { status, collected, collectedMethod });
      load();
    } catch (error) {
      setStatusError(error.response?.data?.message || 'Order update failed');
    } finally {
      setUpdating('');
    }
  };

  const ALL_FILTERS = ['', ...STATUSES, 'ready_for_pickup'];
  const allowedStatuses = order => {
    const path = order.fulfillment === 'pickup' ? ['placed', 'confirmed', 'packing', 'ready_for_pickup', 'delivered'] : STATUSES;
    const index = path.indexOf(order.orderStatus);
    return path.slice(index, index + 2);
  };

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>📦 Orders</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{orders.length} orders</p>
      </div>

      {statusError && <p role="alert">{statusError}</p>}
      {/* Filter chips (Responsive wrapping) */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        {ALL_FILTERS.map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '8px 16px', borderRadius: 50, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            background: filter === s ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface)',
            border: `1px solid ${filter === s ? 'transparent' : 'var(--border)'}`,
            color: filter === s ? 'var(--bg)' : 'var(--text-muted)', transition: 'all .2s ease',
          }}>{s ? STATUS_LABEL[s] : '🌿 Sab Orders'}</button>
        ))}
      </div>

      {loading ? <div className="spinner-wrap" style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div> : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '850px', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Order #</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Customer</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Items</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Total</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Status</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Update Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <strong style={{ color: 'var(--gold)', fontSize: 15 }}>{o.orderNumber}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>{new Date(o.createdAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{o.customer?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{o.customer?.phone}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {o.items?.map(i => (
                          <div key={i._id} style={{ fontSize: 13, color: 'var(--text-muted)' }}>• {i.name} <strong style={{ color: 'var(--text)' }}>× {i.quantity}</strong></div>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}><strong style={{ color: 'var(--gold-light)', fontSize: 15 }}>₹{o.totalAmount}</strong></td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className={`status-badge status-${o.orderStatus}`} style={{ padding: '6px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-block', textAlign: 'center' }}>
                        {STATUS_LABEL[o.orderStatus]}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {o.paymentMethod === 'cod' && allowedStatuses(o)[1] === 'delivered' && <select aria-label="Payment collected by" value={tenders[o._id] || 'cash'}
                          disabled={updating === o._id} onChange={event => setTenders({ ...tenders, [o._id]: event.target.value })}>
                          <option value="cash">Cash</option><option value="offline_upi">Offline UPI</option>
                        </select>}
                        {!['delivered', 'cancelled'].includes(o.orderStatus) ? (
                          <select className="form-control" style={{ fontSize: 13, padding: '8px 12px', width: 170, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', cursor: 'pointer' }}
                            value={o.orderStatus}
                            onChange={e => updateStatus(o, e.target.value)}
                            disabled={updating === o._id}>
                            {allowedStatuses(o).map(s => <option key={s} value={s}>{o.fulfillment === 'pickup' && s === 'delivered' ? 'Collected' : STATUS_LABEL[s]}</option>)}
                            {['placed', 'confirmed'].includes(o.orderStatus) && <option value="cancelled">❌ Cancel karo</option>}
                          </select>
                        ) : (
                          <span style={{ fontSize: 13, color: 'var(--text-dim)', fontStyle: 'italic' }}>No action required</span>
                        )}
                        {updating === o._id && <span style={{ fontSize: 16 }}>⏳</span>}
                      </div>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-dim)', fontSize: 15 }}>Koi order nahi mila iss filter mein</td></tr>}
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
export function StaffStock() {
  const [outOfStock, setOutOfStock] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [updating, setUpdating] = useState('');
  const [stockVals, setStockVals] = useState({});
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [out, low] = await Promise.all([
      staffAPI.get('/products/staff/all?stockAlert=out&limit=50'),
      staffAPI.get('/products/staff/all?stockAlert=low&limit=50'),
    ]);
    setOutOfStock(out.data.products || []);
    setLowStock(low.data.products || []);
  };
  useEffect(() => { load(); }, []);

  const updateStock = async (id, name) => {
    const val = stockVals[id];
    if (!val) return;
    setUpdating(id);
    await staffAPI.patch(`/products/${id}/stock`, { stock: Number(val), expectedStock: [...outOfStock, ...lowStock].find(product => product._id === id)?.stock });
    setMsg(`✅ ${name} ka stock ${val} update ho gaya!`);
    setStockVals(v => ({ ...v, [id]: '' }));
    await load(); setUpdating('');
    setTimeout(() => setMsg(''), 3000);
  };

  const StockRow = ({ p }) => (
    <tr style={{ borderBottom: '1px solid var(--border)' }}>
      <td style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {p.images?.[0] ? <img src={p.images[0]} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} /> : <div style={{ width: 44, height: 44, borderRadius: 8, background: 'var(--surface2)' }} />}
          <div>
            <strong style={{ fontSize: 14 }}>{p.name}</strong>
            {p.nameHindi && <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>{p.nameHindi}</div>}
          </div>
        </div>
      </td>
      <td style={{ padding: '14px 16px', textTransform: 'capitalize', color: 'var(--gold)', fontSize: 13 }}>{p.category}</td>
      <td style={{ padding: '14px 16px' }}><strong style={{ color: p.stock === 0 ? 'var(--danger)' : 'var(--warning)', fontSize: 18 }}>{p.stock}</strong></td>
      <td style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>{p.stockThreshold} limit</td>
      <td style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'nowrap' }}>
          <input type="number" className="form-control" style={{ width: 100, fontSize: 13, padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}
            placeholder="New Qty" value={stockVals[p._id] || ''}
            onChange={e => setStockVals(v => ({ ...v, [p._id]: e.target.value }))} />
          <button className="btn btn-primary" style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', color: '#fff', cursor: 'pointer', fontWeight: 700 }} onClick={() => updateStock(p._id, p.name)} disabled={updating === p._id}>
            {updating === p._id ? '⏳' : '✓ Save'}
          </button>
        </div>
      </td>
    </tr>
  );

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>📉 Stock Management</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Products ka stock update karo</p>
      </div>

      {msg && <div className="alert alert-success" style={{ padding: 14, borderRadius: 8, background: 'rgba(76,175,80,0.1)', color: 'var(--success)', marginBottom: 20, fontSize: 14 }}>{msg}</div>}

      {/* Summary (Responsive Grid) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 16, marginBottom: 28 }}>
        {[['❌', 'Out of Stock', outOfStock.length, 'var(--danger)'], ['⚠️', 'Low Stock', lowStock.length, 'var(--warning)']].map(([icon, label, val, color]) => (
          <div key={label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderTop: `3px solid ${color}`, borderRadius: 'var(--radius-lg)', padding: '24px 20px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>{icon}</div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 36, fontWeight: 700, color, lineHeight: 1 }}>{val}</div>
            <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 8, fontWeight: 600 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Out of Stock Table */}
      {outOfStock.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid rgba(229,57,53,0.3)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: 24 }}>
          <div style={{ padding: '16px 20px', background: 'rgba(229,57,53,0.08)', borderBottom: '1px solid rgba(229,57,53,0.15)' }}>
            <h3 style={{ color: 'var(--danger)', fontSize: 16, fontWeight: 700, margin: 0 }}>❌ Out of Stock ({outOfStock.length})</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse' }}>
              <thead><tr style={{ background: 'var(--surface2)', textAlign: 'left' }}><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Plant</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Category</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Stock</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Limit</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Restock Action</th></tr></thead>
              <tbody>{outOfStock.map(p => <StockRow key={p._id} p={p} />)}</tbody>
            </table>
          </div>
        </div>
      )}

      {/* Low Stock Table */}
      {lowStock.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid rgba(255,152,0,0.3)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: 24 }}>
          <div style={{ padding: '16px 20px', background: 'rgba(255,152,0,0.08)', borderBottom: '1px solid rgba(255,152,0,0.15)' }}>
            <h3 style={{ color: 'var(--warning)', fontSize: 16, fontWeight: 700, margin: 0 }}>⚠️ Low Stock ({lowStock.length})</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse' }}>
              <thead><tr style={{ background: 'var(--surface2)', textAlign: 'left' }}><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Plant</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Category</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Stock</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Limit</th><th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Restock Action</th></tr></thead>
              <tbody>{lowStock.map(p => <StockRow key={p._id} p={p} />)}</tbody>
            </table>
          </div>
        </div>
      )}

      {outOfStock.length === 0 && lowStock.length === 0 && (
        <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div className="icon" style={{ fontSize: 60, marginBottom: 16 }}>✅</div>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, color: 'var(--gold)', marginBottom: 8 }}>Sab stock theek hai!</h3>
          <p style={{ color: 'var(--text-muted)' }}>Koi bhi product out of stock ya low stock nahi hai</p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────
// COUPONS
// ─────────────────────────────────────
const EMPTY_C = { code:'', discountType:'percentage', discountValue:'', minOrderAmount:'', maxDiscount:'', usageLimit:'100', validFrom:'', perCustomerLimit:'', firstOrderOnly:false, products:[], categories:[], validUntil:'', description:'', isActive:true };

export function StaffCoupons({ api = staffAPI, prefix = '/coupons' }) {
  const [coupons, setCoupons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [scopeSearch, setScopeSearch] = useState('');
  const [scopeProducts, setScopeProducts] = useState([]);
  const [form, setForm] = useState(EMPTY_C);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');

  const load = () => api.get(prefix).then(r => setCoupons(r.data.coupons || [])).catch(error => {
    setMsg(error.response?.data?.message || 'Could not load coupons.');
    setMsgType('error');
  });
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get('/categories', { signal: controller.signal }).then(({ data }) => setCategories(data.categories || [])).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!scopeSearch.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      customerAPI.get('/products', { params: { search: scopeSearch, limit: 12 }, signal: controller.signal })
        .then(({ data }) => setScopeProducts(data.products || [])).catch(() => {});
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [scopeSearch]);

  function toggleScope(field, value) {
    setForm(current => ({ ...current, [field]: current[field].includes(value)
      ? current[field].filter(item => item !== value) : [...current[field], value] }));
  }

  const handle = e => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const submit = async e => {
    e.preventDefault();
    try {
      const payload = { ...form, minOrderAmount: form.minOrderAmount || 0 };
      if (!payload.validFrom) delete payload.validFrom;
      if (editing) await api.put(`${prefix}/${editing}`, payload);
      else await api.post(prefix, payload);
      setMsg(editing ? '✅ Coupon update ho gaya!' : '✅ Naya coupon ban gaya!');
      setMsgType('success'); setForm(EMPTY_C); setEditing(null); load();
    } catch (err) { setMsg(err.response?.data?.message || 'Error'); setMsgType('error'); }
  };

  const del = async id => {
    if (!window.confirm('Disable this coupon?')) return;
    try { await api.delete(`${prefix}/${id}`); load(); }
    catch (error) { setMsg(error.response?.data?.message || 'Could not disable coupon.'); setMsgType('error'); }
  };

  const startEdit = c => {
    setEditing(c._id);
    setForm({ ...EMPTY_C, ...c,
      validFrom: c.validFrom ? c.validFrom.split('T')[0] : '',
      validUntil: c.validUntil ? c.validUntil.split('T')[0] : '',
    });
    setMsg('');
  };

  function exportUsage() {
    const quote = value => {
      const text = String(value ?? '');
      return `"${(/^[\s]*[=+@-]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`;
    };
    const lines = ['code,discount_type,uses,usage_limit,active', ...coupons.map(coupon =>
      [coupon.code, coupon.discountType, coupon.usedCount, coupon.usageLimit, coupon.isActive].map(quote).join(','))];
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'coupon-usage.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 700, marginBottom: 4 }}>🎁 Coupon Management</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{coupons.length} coupons</p>
        {coupons.length > 0 && <button className="btn btn-outline" type="button" onClick={exportUsage}>Export coupon usage</button>}
      </div>

      <div className="coupons-grid">
        {/* Form Container */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)' }}>
            {editing ? '✏️ Coupon Edit Karo' : '➕ Naya Coupon'}
          </h3>
          {msg && <div className={`alert alert-${msgType}`} style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14, background: msgType==='success'?'rgba(76,175,80,0.1)':'rgba(244,67,54,0.1)', color: msgType==='success'?'var(--success)':'var(--danger)' }}>{msg}</div>}
          
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Code *</label>
              <input className="form-control" name="code" value={form.code} onChange={handle} required placeholder="TULSI25" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 1 }} />
            </div>

            <div className="coupon-form-row">
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Type</label>
                <select className="form-control" name="discountType" value={form.discountType} onChange={handle} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', width: '100%', boxSizing: 'border-box' }}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (₹)</option>
                  {api === ownerAPI && <option value="free_delivery">Free delivery</option>}
                </select>
              </div>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Value *</label>
                <input className="form-control" name="discountValue" type="number" value={form.discountValue} onChange={handle} step="0.01" disabled={form.discountType === 'free_delivery'} required placeholder={form.discountType === 'percentage' ? '25' : '50'} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', width: '100%', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div className="coupon-form-row">
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Min Order (₹)</label>
                <input className="form-control" name="minOrderAmount" type="number" value={form.minOrderAmount} onChange={handle} placeholder="100" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', width: '100%', boxSizing: 'border-box' }} />
              </div>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Max Discount (₹)</label>
                <input className="form-control" name="maxDiscount" type="number" value={form.maxDiscount} onChange={handle} placeholder="50" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', width: '100%', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div className="coupon-form-row">
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Usage Limit</label>
                <input className="form-control" name="usageLimit" type="number" value={form.usageLimit} onChange={handle} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', width: '100%', boxSizing: 'border-box' }} />
              </div>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Valid Until</label>
                <input className="form-control" name="validUntil" type="date" value={form.validUntil} onChange={handle} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', width: '100%', boxSizing: 'border-box', colorScheme: 'dark' }} />
              </div>
            </div>

            <label>Available from<input className="form-control" type="date" name="validFrom" value={form.validFrom} onChange={handle} /></label>
            <label>Uses per customer<input className="form-control" type="number" min="1" step="1" name="perCustomerLimit"
              value={form.perCustomerLimit ?? ''} onChange={handle} placeholder="No per-customer limit" /></label>
            <label><input type="checkbox" name="firstOrderOnly" checked={form.firstOrderOnly} onChange={handle} /> First order only</label>
            <details>
              <summary>Limit to products or categories</summary>
              <p>Leave both lists empty to include the whole catalogue.</p>
              <label>Search products<input className="form-control" type="search" value={scopeSearch} onChange={event => setScopeSearch(event.target.value)} /></label>
              {scopeSearch.trim() && scopeProducts.map(product => <label key={product._id} style={{ display: 'block' }}>
                <input type="checkbox" checked={form.products.includes(product._id)} onChange={() => toggleScope('products', product._id)} /> {product.name}
              </label>)}
              {form.products.length > 0 && <button className="btn btn-outline" type="button" onClick={() => setForm(current => ({ ...current, products: [] }))}>Clear product selections ({form.products.length})</button>}
              <fieldset style={{ maxHeight: 160, overflowY: 'auto' }}>
                <legend>Eligible categories</legend>
                {categories.map(category => <label key={category.slug} style={{ display: 'block' }}>
                  <input type="checkbox" checked={form.categories.includes(category.slug)} onChange={() => toggleScope('categories', category.slug)} /> {category.name}
                </label>)}
              </fieldset>
            </details>

            <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, margin: '8px 0', cursor: 'pointer', color: 'var(--text)' }}>
              <input type="checkbox" name="isActive" checked={form.isActive} onChange={handle} style={{ accentColor: 'var(--gold)', width: 18, height: 18, cursor: 'pointer' }} />
              <strong>Active Coupon</strong>
            </label>

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="btn btn-primary" type="submit" style={{ flex: 1, padding: '12px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>💾 Save Karo</button>
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(EMPTY_C); setMsg(''); }} style={{ flex: 1, padding: '12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>}
            </div>
          </form>
        </div>

        {/* Coupons Table Container */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 20, color: 'var(--gold)', margin: 0 }}>All Coupons</h3>
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Code</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Discount</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Used</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Valid Till</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Active</th>
                  <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map(c => (
                  <tr key={c._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 16px' }}><strong style={{ color: 'var(--gold)', letterSpacing: 1, fontSize: 15, background: 'rgba(201,168,76,0.1)', padding: '4px 8px', borderRadius: 4 }}>{c.code}</strong></td>
                    <td style={{ padding: '14px 16px', fontWeight: 600, fontSize: 14 }}>
                      {c.discountType === 'free_delivery' ? 'Free delivery' : c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                      {c.maxDiscount ? <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>max ₹{c.maxDiscount}</div> : null}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ color: 'var(--text)', fontSize: 14, fontWeight: 600 }}>{c.usedCount}</span>
                      <span style={{ color: 'var(--text-dim)', fontSize: 13 }}> / {c.usageLimit}</span>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: 'var(--text-muted)' }}>{c.validUntil ? new Date(c.validUntil).toLocaleDateString('hi-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '4px 10px', borderRadius: 50, fontSize: 12, fontWeight: 700, background: c.isActive ? 'rgba(76,175,80,0.1)' : 'rgba(229,57,53,0.1)', color: c.isActive ? 'var(--success)' : 'var(--danger)', display: 'inline-block' }}>
                        {c.isActive ? '✓ On' : '✗ Off'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => startEdit(c)} style={{ padding: '6px 14px', borderRadius: 6, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Edit</button>
                        <button onClick={() => del(c._id)} style={{ padding: '6px 14px', borderRadius: 6, background: 'rgba(244,67,54,0.1)', border: '1px solid rgba(244,67,54,0.2)', color: 'var(--danger)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {coupons.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-dim)', fontSize: 15 }}>Koi coupon nahi hai</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      {/* Scope CSS for Responsive Grid Layouts */}
      <style>{`
        .coupons-grid { display: grid; grid-template-columns: 360px 1fr; gap: 24px; align-items: flex-start; }
        .coupon-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        
        @media(max-width: 1024px) { 
          .coupons-grid { grid-template-columns: 1fr; } 
        }
        @media(max-width: 480px) {
          .coupon-form-row { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}