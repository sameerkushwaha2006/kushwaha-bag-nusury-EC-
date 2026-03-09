import { useState, useEffect } from 'react';
import { staffAPI } from '../../services/api';

const STATUSES = ['placed','confirmed','packing','shipped','out_for_delivery','delivered','cancelled'];
const STATUS_LABEL = { placed:'Placed',confirmed:'Confirmed',packing:'Packing',shipped:'Shipped',out_for_delivery:'Out for Delivery',delivered:'Delivered',cancelled:'Cancelled' };

// ---- ORDERS ----
export function StaffOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [updating, setUpdating] = useState('');
  const [loading, setLoading] = useState(true);
  const load = () => { setLoading(true); staffAPI.get(`/orders/all?status=${filter}&limit=50`).then(r => setOrders(r.data.orders)).finally(() => setLoading(false)); };
  useEffect(load, [filter]);
  const updateStatus = async (id, status) => {
    setUpdating(id);
    await staffAPI.put(`/orders/${id}/status`, { status });
    await load(); setUpdating('');
  };
  return (
    <div>
      <h2 style={{ marginBottom: 16, color: '#1a3a1f' }}>📦 Orders</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button className={`btn btn-sm ${!filter ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter('')}>Sab</button>
        {STATUSES.map(s => <button key={s} className={`btn btn-sm ${filter===s?'btn-primary':'btn-ghost'}`} onClick={() => setFilter(s)}>{STATUS_LABEL[s]}</button>)}
      </div>
      {loading ? <div className="spinner-wrap"><div className="spinner" /></div> : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id}>
                    <td><strong>{o.orderNumber}</strong><br /><span style={{ fontSize: 11, color: '#6a8a6c' }}>{new Date(o.createdAt).toLocaleDateString('hi-IN')}</span></td>
                    <td><div>{o.customer?.name}</div><div style={{ fontSize: 11, color: '#6a8a6c' }}>{o.customer?.phone}</div></td>
                    <td>{o.items.map(i => <div key={i._id} style={{ fontSize: 12 }}>{i.name} × {i.quantity}</div>)}</td>
                    <td style={{ fontWeight: 700 }}>₹{o.totalAmount}</td>
                    <td><span className={`status-badge status-${o.orderStatus}`}>{STATUS_LABEL[o.orderStatus]}</span></td>
                    <td>
                      {!['delivered','cancelled'].includes(o.orderStatus) && (
                        <select className="form-control" style={{ fontSize: 12, padding: '5px', width: 150 }} value={o.orderStatus} onChange={e => updateStatus(o._id, e.target.value)} disabled={updating===o._id}>
                          {STATUSES.filter(s => s !== 'cancelled').map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                          <option value="cancelled">Cancel karo</option>
                        </select>
                      )}
                    </td>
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

// ---- STOCK ----
export function StaffStock() {
  const [outOfStock, setOutOfStock] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [updating, setUpdating] = useState('');
  const [stockVals, setStockVals] = useState({});
  const load = async () => {
    const [out, low] = await Promise.all([
      staffAPI.get('/products/staff/all?stockAlert=out&limit=50'),
      staffAPI.get('/products/staff/all?stockAlert=low&limit=50')
    ]);
    setOutOfStock(out.data.products); setLowStock(low.data.products);
  };
  useEffect(() => { load(); }, []);
  const updateStock = async (id) => {
    const val = stockVals[id];
    if (!val) return;
    setUpdating(id);
    await staffAPI.patch(`/products/${id}/stock`, { stock: Number(val) });
    await load(); setUpdating('');
  };
  const StockRow = ({ p }) => (
    <tr>
      <td><strong>{p.name}</strong>{p.nameHindi && <div style={{ fontSize: 11, color: '#6a8a6c' }}>{p.nameHindi}</div>}</td>
      <td style={{ textTransform: 'capitalize' }}>{p.category}</td>
      <td style={{ color: p.stock === 0 ? '#e53935' : '#e65100', fontWeight: 700 }}>{p.stock}</td>
      <td>{p.stockThreshold}</td>
      <td>
        <div style={{ display: 'flex', gap: 6 }}>
          <input type="number" className="form-control" style={{ width: 90, fontSize: 12 }} placeholder="New stock" value={stockVals[p._id] || ''} onChange={e => setStockVals(v => ({ ...v, [p._id]: e.target.value }))} />
          <button className="btn btn-primary btn-sm" onClick={() => updateStock(p._id)} disabled={updating === p._id}>{updating === p._id ? '...' : 'Update'}</button>
        </div>
      </td>
    </tr>
  );
  return (
    <div>
      <h2 style={{ marginBottom: 16, color: '#1a3a1f' }}>📉 Stock Management</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
        <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid #e53935' }}><div style={{ fontSize: 28, fontWeight: 800, color: '#e53935' }}>{outOfStock.length}</div><div style={{ color: '#6a8a6c', fontSize: 13 }}>Out of Stock</div></div>
        <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid #e65100' }}><div style={{ fontSize: 28, fontWeight: 800, color: '#e65100' }}>{lowStock.length}</div><div style={{ color: '#6a8a6c', fontSize: 13 }}>Low Stock</div></div>
      </div>
      {outOfStock.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ padding: '16px 20px', background: '#ffebee', borderBottom: '1px solid #ffcdd2' }}><h3 style={{ color: '#c62828', fontSize: 15 }}>❌ Out of Stock ({outOfStock.length})</h3></div>
          <div className="table-wrap"><table><thead><tr><th>Naam</th><th>Category</th><th>Stock</th><th>Limit</th><th>Restock karo</th></tr></thead><tbody>{outOfStock.map(p => <StockRow key={p._id} p={p} />)}</tbody></table></div>
        </div>
      )}
      {lowStock.length > 0 && (
        <div className="card">
          <div style={{ padding: '16px 20px', background: '#fff3e0', borderBottom: '1px solid #ffe0b2' }}><h3 style={{ color: '#e65100', fontSize: 15 }}>⚠️ Low Stock ({lowStock.length})</h3></div>
          <div className="table-wrap"><table><thead><tr><th>Naam</th><th>Category</th><th>Stock</th><th>Limit</th><th>Restock karo</th></tr></thead><tbody>{lowStock.map(p => <StockRow key={p._id} p={p} />)}</tbody></table></div>
        </div>
      )}
    </div>
  );
}

// ---- COUPONS ----
const EMPTY_C = { code:'', discountType:'percentage', discountValue:'', minOrderAmount:'', maxDiscount:'', usageLimit:'100', validUntil:'', description:'', isActive:true };
export function StaffCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY_C);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => staffAPI.get('/coupons').then(r => setCoupons(r.data.coupons));
  useEffect(() => { load(); }, []);
  const handle = e => { const { name, value, type, checked } = e.target; setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value })); };
  const submit = async e => {
    e.preventDefault();
    try {
      if (editing) await staffAPI.put(`/coupons/${editing}`, form);
      else await staffAPI.post('/coupons', form);
      setMsg('Coupon save ho gaya ✓'); setForm(EMPTY_C); setEditing(null); load();
    } catch (err) { setMsg(err.response?.data?.message || 'Error'); }
  };
  const del = async id => { if (!window.confirm('Delete?')) return; await staffAPI.delete(`/coupons/${id}`); load(); };
  const startEdit = c => { setEditing(c._id); setForm({ ...c, validUntil: c.validUntil ? c.validUntil.split('T')[0] : '' }); };
  return (
    <div>
      <h2 style={{ marginBottom: 20, color: '#1a3a1f' }}>🎁 Coupon Management</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20 }}>
        <div className="card" style={{ padding: '20px', height: 'fit-content' }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>{editing ? 'Edit Coupon' : 'Naya Coupon'}</h3>
          {msg && <div className="alert alert-success">{msg}</div>}
          <form onSubmit={submit}>
            <div className="form-group"><label>Code *</label><input className="form-control" name="code" value={form.code} onChange={handle} required style={{ textTransform: 'uppercase' }} /></div>
            <div className="form-group"><label>Type</label><select className="form-control" name="discountType" value={form.discountType} onChange={handle}><option value="percentage">Percentage (%)</option><option value="fixed">Fixed (₹)</option></select></div>
            <div className="form-group"><label>Value *</label><input className="form-control" name="discountValue" type="number" value={form.discountValue} onChange={handle} required /></div>
            <div className="form-row">
              <div className="form-group"><label>Min Order</label><input className="form-control" name="minOrderAmount" type="number" value={form.minOrderAmount} onChange={handle} /></div>
              <div className="form-group"><label>Max Discount</label><input className="form-control" name="maxDiscount" type="number" value={form.maxDiscount} onChange={handle} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>Usage Limit</label><input className="form-control" name="usageLimit" type="number" value={form.usageLimit} onChange={handle} /></div>
              <div className="form-group"><label>Valid Until</label><input className="form-control" name="validUntil" type="date" value={form.validUntil} onChange={handle} /></div>
            </div>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, marginBottom: 12 }}><input type="checkbox" name="isActive" checked={form.isActive} onChange={handle} />Active</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-block" type="submit">Save</button>
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(EMPTY_C); }}>Cancel</button>}
            </div>
          </form>
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Valid Till</th><th>Active</th><th>Actions</th></tr></thead>
              <tbody>
                {coupons.map(c => (
                  <tr key={c._id}>
                    <td><strong style={{ color: '#2d6a35' }}>{c.code}</strong></td>
                    <td>{c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}{c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ''}</td>
                    <td>{c.usedCount}/{c.usageLimit}</td>
                    <td style={{ fontSize: 12 }}>{c.validUntil ? new Date(c.validUntil).toLocaleDateString('hi-IN') : '—'}</td>
                    <td><span style={{ color: c.isActive ? '#2d6a35' : '#999', fontWeight: 700 }}>{c.isActive ? '✓' : '✗'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => startEdit(c)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => del(c._id)}>Del</button>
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
