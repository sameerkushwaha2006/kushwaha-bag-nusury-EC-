import SandboxPayment from '../../components/common/SandboxPayment';
import { useSandboxPayments } from '../../services/sandboxPayments';
import GoogleCustomerSignIn from './GoogleCustomerSignIn';
import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCustomerAuth } from '../../context/AuthContexts';
import { customerAPI } from '../../services/api';

// ──────────────────────────────
// PRODUCT CARD (WISHLIST)
// ──────────────────────────────
export function ProductCardWishlist({ product: p }) {
  const price = Number(p.discountPrice) > 0 ? Number(p.discountPrice) : Number(p.price);
  return (
    <a href={'/product/' + p._id} style={{ textDecoration: 'none', display: 'block' }}>
      <div style={{ 
        background: 'var(--surface)', border: '1px solid var(--border)', 
        borderRadius: 'var(--radius-lg)', overflow: 'hidden', transition: 'all .3s ease',
        display: 'flex', flexDirection: 'column', height: '100%'
      }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(201,168,76,0.5)'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)'; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
        <div style={{ aspectRatio: '1', background: 'var(--bg3)', overflow: 'hidden', position: 'relative' }}>
          {p.images?.[0] ? 
            <img src={p.images[0]} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform .5s ease' }} onMouseEnter={e => e.currentTarget.style.transform='scale(1.05)'} onMouseLeave={e => e.currentTarget.style.transform='scale(1)'} /> : 
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, opacity: .3 }}>🌿</div>
          }
        </div>
        <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 'clamp(14px, 3vw, 16px)', marginBottom: 4, color: 'var(--text)' }}>{p.name}</div>
          <div style={{ color: 'var(--gold)', fontSize: 12, textTransform: 'capitalize', marginBottom: 8, flexGrow: 1 }}>{p.category}</div>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(18px, 4vw, 22px)', fontWeight: 700, color: 'var(--gold-light)' }}>₹{price}</div>
        </div>
      </div>
    </a>
  );
}


// ──────────────────────────────
// ORDER SUCCESS
// ──────────────────────────────
export function OrderSuccessPage() {
  const sandbox = useSandboxPayments();
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get(`/orders/${id}`, { signal: controller.signal }).then(({ data }) => setOrder(data.order))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id]);

  const waiting = order?.paymentMethod === 'razorpay_test' && order.paymentStatus === 'pending';
  const refresh = async () => {
    const { data } = await customerAPI.get('/orders/' + id);
    setOrder(data.order);
  };
  return <main className="container page-wrap">
    {error ? <p role="alert">Order details could not load. Check your order history.</p> : !order
      ? <p role="status">Loading your order…</p>
      : <>
        <h1>Order received</h1>
        <p>Order {order.orderNumber}</p>
        {order.orderStatus === 'cancelled' ? <p>Order cancelled.</p> : waiting ? <>
          <p>Your order is awaiting verified sandbox payment.</p>
          {sandbox && <SandboxPayment scope="order" subject={id} kind="order" onPaid={refresh} />}
          <button className="btn btn-outline" type="button" onClick={() => refresh().catch(() => setError(true))}>Refresh payment status</button>
        </> : order.fulfillment === 'pickup'
          ? <p>Pickup at {order.pickupLocation}. Check your order status before collecting it.</p>
          : <p>We’ll prepare your order for local delivery.</p>}
        <Link className="btn btn-outline" to={`/orders/${id}/receipt`}>View order summary</Link>
      </>}
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
      <Link to="/orders" className="btn btn-primary">My orders</Link>
      <Link to="/shop" className="btn btn-outline">Continue shopping</Link>
    </div>
  </main>;
}

const STATUS_STEPS = ['placed','confirmed','packing','shipped','out_for_delivery','delivered'];
const PICKUP_STEPS = ['placed', 'confirmed', 'packing', 'ready_for_pickup', 'delivered'];
const STATUS_LABELS = { placed:'Placed', confirmed:'Confirmed', packing:'Packing', shipped:'Shipped', out_for_delivery:'Out for Delivery', ready_for_pickup:'Ready for pickup', delivered:'Delivered', cancelled:'Cancelled' };

// ──────────────────────────────
// ORDERS PAGE
// ──────────────────────────────
export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [returnMessage, setReturnMessage] = useState('');
  const [sendingReturn, setSendingReturn] = useState(false);
  const steps = selected?.fulfillment === 'pickup' ? PICKUP_STEPS : STATUS_STEPS;
  const statusLabel = (order, status) => order.fulfillment === 'pickup' && status === 'delivered' ? 'Collected' : STATUS_LABELS[status];

  useEffect(() => {
    customerAPI.get('/orders/my').then(r => setOrders(r.data.orders || [])).finally(() => setLoading(false));
  }, []);

  const cancelOrder = async (orderId) => {
    if (!window.confirm('Order cancel karna chahte ho?')) return;
    setCancelling(true);
    await customerAPI.put(`/orders/${orderId}/cancel`);
    const r = await customerAPI.get('/orders/my');
    setOrders(r.data.orders || []);
    setSelected(null);
    setCancelling(false);
  };

  async function requestReturn(event) {
    event.preventDefault();
    setSendingReturn(true);
    setReturnMessage('');
    const id = selected._id;
    try {
      const { data } = await customerAPI.post(`/orders/${id}/return-request`, {
        reason: new FormData(event.currentTarget).get('reason'),
      });
      const apply = order => order?._id === id ? { ...order, returnRequest: data.returnRequest } : order;
      setOrders(orders => orders.map(apply));
      setSelected(apply);
    } catch (error) { setReturnMessage(error.response?.data?.message || 'Request could not be submitted.'); }
    finally { setSendingReturn(false); }
  }

  if (loading) return <div className="spinner-wrap" style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>;

  return (
    <div className="container page-wrap" style={{ padding: '0 12px', maxWidth: 1200, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(28px, 6vw, 36px)', fontWeight: 700 }}>📦 Mere Orders</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{orders.length} orders total</p>
      </div>

      {orders.length === 0 ? (
        <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div className="icon" style={{ fontSize: 60, marginBottom: 16 }}>📦</div>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, color: 'var(--gold)', marginBottom: 8 }}>Koi order nahi hai abhi</h3>
          <p style={{ color: 'var(--text-muted)' }}>Pehla order karo!</p>
          <Link to="/shop" className="btn btn-primary" style={{ marginTop: 20, display: 'inline-block', padding: '12px 24px', borderRadius: 8, fontWeight: 600 }}>🌿 Shop Karo</Link>
        </div>
      ) : (
        <div className="orders-grid">
          {/* List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {orders.map(order => (
              <div key={order._id}
                onClick={() => setSelected(selected?._id === order._id ? null : order)}
                style={{
                  background: selected?._id === order._id ? 'var(--surface2)' : 'var(--surface)',
                  border: `1px solid ${selected?._id === order._id ? 'var(--gold)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius-lg)', padding: 'clamp(14px, 3vw, 20px)',
                  cursor: 'pointer', transition: 'all .2s ease',
                  boxShadow: selected?._id === order._id ? '0 4px 12px rgba(201,168,76,0.1)' : 'none'
                }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ flex: '1 1 min-content' }}>
                    <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(18px, 4vw, 20px)', fontWeight: 700, color: 'var(--gold)' }}>
                      {order.orderNumber}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {new Date(order.createdAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 8, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {order.items.map(i => `${i.name} × ${i.quantity}`).join(', ')}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                    <span className={`status-badge status-${order.orderStatus}`} style={{ padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: 'var(--surface2)' }}>
                      {statusLabel(order, order.orderStatus)}
                    </span>
                    <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(18px, 4vw, 22px)', fontWeight: 700, color: 'var(--gold-light)' }}>
                      ₹{order.totalAmount}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Detail Panel */}
          {selected && (
            <div className="detail-panel" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)', position: 'sticky', top: 90 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(20px, 5vw, 24px)', color: 'var(--gold)', margin: 0 }}>{selected.orderNumber}</h3>
                <button onClick={() => setSelected(null)} style={{ background: 'var(--surface2)', border: 'none', color: 'var(--text)', cursor: 'pointer', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .2s' }}>✕</button>
              </div>

              {/* Progress */}
              {selected.orderStatus !== 'cancelled' && (
                <div style={{ marginBottom: 24, overflowX: 'auto', paddingBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', minWidth: 280 }}>
                    {steps.map((s, i) => {
                      const currentIdx = steps.indexOf(selected.orderStatus);
                      const done = i <= currentIdx;
                      return (
                        <div key={s} style={{ textAlign: 'center', flex: 1, position: 'relative' }}>
                          <div style={{
                            width: 28, height: 28, borderRadius: '50%', margin: '0 auto 8px',
                            background: done ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface2)',
                            border: `2px solid ${done ? 'var(--gold)' : 'var(--border)'}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 12, fontWeight: 700, color: done ? '#fff' : 'var(--text-dim)',
                            transition: 'all .3s', position: 'relative', zIndex: 2
                          }}>{done ? '✓' : i+1}</div>
                          <div style={{ fontSize: 10, color: done ? 'var(--gold)' : 'var(--text-dim)', textAlign: 'center', fontWeight: done ? 600 : 400 }}>
                            {statusLabel(selected, s)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Items */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginBottom: 16 }}>
                {selected.items.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, fontSize: 14 }}>
                    <span style={{ color: 'var(--text)', flex: 1, paddingRight: 12 }}>{item.name} <span style={{ color: 'var(--text-muted)' }}>× {item.quantity}</span></span>
                    <span style={{ fontWeight: 600 }}>₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div style={{ background: 'var(--surface2)', borderRadius: 12, padding: '16px', marginBottom: 20, fontSize: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Subtotal</span><span style={{ fontWeight: 500 }}>₹{selected.subtotal}</span>
                </div>
                {selected.discount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: 'var(--success)' }}>Discount</span><span style={{ color: 'var(--success)', fontWeight: 600 }}>-₹{selected.discount}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Delivery</span>
                  <span style={{ fontWeight: 500 }}>{selected.deliveryCharge === 0 ? 'FREE' : `₹${selected.deliveryCharge}`}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 12, alignItems: 'center' }}>
                  <span style={{ fontWeight: 700 }}>Total Amount</span>
                  <span style={{ color: 'var(--gold-light)', fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 700 }}>₹{selected.totalAmount}</span>
                </div>
              </div>

              {/* Address */}
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.6, background: 'var(--bg)', padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 4 }}>{selected.fulfillment === 'pickup' ? 'Pickup location' : 'Delivery address'}</strong>
                {selected.fulfillment === 'pickup' ? selected.pickupLocation : <>
                  {selected.deliveryAddress?.name}<br />
                  {selected.deliveryAddress?.street}, {selected.deliveryAddress?.city} - {selected.deliveryAddress?.pincode}
                </>}
              </div>

              <Link className="btn btn-outline" to={`/orders/${selected._id}/receipt`}>Printable order summary</Link>

              {selected.paymentMethod === 'razorpay_test' && selected.paymentStatus === 'pending' && selected.orderStatus !== 'cancelled' &&
                <Link className="btn btn-outline" to={'/order-success/' + selected._id}>Resume sandbox payment</Link>}
              {selected.returnRequest?.status ? <p role="status">Return or refund request: {selected.returnRequest.status}</p>
                : selected.orderStatus === 'delivered' && <details style={{ marginBlock: 12 }}>
                  <summary>Request a return or refund</summary>
                  <form onSubmit={requestReturn}>
                    <label className="form-group">Reason<textarea className="form-control" name="reason" maxLength={1000} required /></label>
                    {returnMessage && <p role="alert">{returnMessage}</p>}
                    <button className="btn btn-outline" disabled={sendingReturn}>Send request</button>
                  </form>
                </details>}

              {/* Cancel */}
              {['placed', 'confirmed'].includes(selected.orderStatus) && (
                <button onClick={() => cancelOrder(selected._id)} className="btn btn-danger btn-block" disabled={cancelling} style={{ padding: '12px', borderRadius: 8, fontWeight: 600, width: '100%', border: 'none', background: 'rgba(244,67,54,0.1)', color: 'var(--danger)', cursor: 'pointer' }}>
                  {cancelling ? 'Cancel ho raha hai...' : '✕ Order Cancel Karo'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Responsive Grid Styles for Orders Page */}
      <style>{`
        .orders-grid { display: grid; grid-template-columns: ${selected ? '1fr 400px' : '1fr'}; gap: 24px; align-items: flex-start; }
        @media(max-width: 950px) {
          .orders-grid { grid-template-columns: 1fr; display: flex; flex-direction: column-reverse; }
          .detail-panel { position: static !important; }
        }
      `}</style>
    </div>
  );
}

// ──────────────────────────────
// PROFILE PAGE
// ──────────────────────────────
export function ProfilePage() {
  const { user, refreshUser } = useCustomerAuth();
  const [profilePassword, setProfilePassword] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [awaitingEmail, setAwaitingEmail] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const setPw = k => e => setPwForm(p => ({ ...p, [k]: e.target.value }));

  const saveProfile = async () => {
    setLoading(true); setMsg('');
    try {
      const { data } = await customerAPI.put('/customer/auth/profile', {
        name: form.name, email: form.email, currentPassword: profilePassword, emailOtp
      });
      if (data.verificationRequired) {
        setAwaitingEmail(true);
        setMsg('Check your new email for a verification code.');
        return;
      }
      setAwaitingEmail(false); setProfilePassword(''); setEmailOtp('');
      await refreshUser();
      setMsg('✅ Profile update ho gaya!');
    } catch (error) { setMsg(error.response?.data?.message || 'Update failed'); }
    finally { setLoading(false); }
  };

  const changePw = async () => {
    if (pwForm.newPw !== pwForm.confirm) return setPwMsg('❌ Passwords match nahi kar rahe!');
    setPwMsg('');
    try {
      await customerAPI.put('/customer/auth/password', { currentPassword: pwForm.current, newPassword: pwForm.newPw });
      setPwMsg('✅ Password change ho gaya!');
      setPwForm({ current: '', newPw: '', confirm: '' });
    } catch (e) { setPwMsg(`❌ ${e.response?.data?.message || 'Error'}`); }
  };

  return (
    <div className="container page-wrap" style={{ padding: '0 12px', maxWidth: 1000, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(28px, 6vw, 36px)', fontWeight: 700 }}>👤 Mera Profile</h1>
      </div>

      {/* Stats - Auto fitting Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16, marginBottom: 32 }}>
        {[
          ['📦', user?.totalOrders || 0, 'Total Orders'],
          ['💰', `₹${user?.totalSpent || 0}`, 'Total Spent'],
          ['⭐', user?.loyaltyPoints || 0, 'Loyalty Points'],
        ].map(([icon, val, label]) => (
          <div key={label} style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)', padding: '24px 16px', textAlign: 'center',
            transition: 'transform .3s ease, box-shadow .3s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.06)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
          >
            <div style={{ fontSize: 32, marginBottom: 12 }}>{icon}</div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(24px, 5vw, 28px)', fontWeight: 700, color: 'var(--gold-light)' }}>{val}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6, fontWeight: 500 }}>{label}</div>
          </div>
        ))}
      </div>

      <GoogleCustomerSignIn linking />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24 }}>
        {/* Edit Profile */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)' }}>✏️ Profile Edit Karo</h3>
          {msg && <div role="status" style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14, background: msg.startsWith('✅') ? 'rgba(76,175,80,0.1)' : 'rgba(244,67,54,0.1)', color: msg.startsWith('✅') ? 'var(--success)' : 'var(--danger)' }}>{msg}</div>}
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="profile-name" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Naam</label>
              <input id="profile-name" className="form-control" value={form.name} onChange={set('name')} style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', width: '100%', boxSizing: 'border-box', color: 'var(--text)' }} />
            </div>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="profile-phone" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Phone</label>
              <input id="profile-phone" className="form-control" value={form.phone} disabled style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface2)', opacity: 0.6, width: '100%', boxSizing: 'border-box', color: 'var(--text)' }} />
            </div>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="profile-email" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Email</label>
              <input id="profile-email" className="form-control" type="email" value={form.email} onChange={e => { set('email')(e); setEmailOtp(''); setAwaitingEmail(false); }} placeholder="aapka@email.com" style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', width: '100%', boxSizing: 'border-box', color: 'var(--text)' }} />
            </div>
            {form.email !== user?.email && <label>Current password
              <input className="form-control" type="password" autoComplete="current-password" value={profilePassword} onChange={e => setProfilePassword(e.target.value)} />
            </label>}
            {awaitingEmail && <label>Verification code from new email
              <input className="form-control" inputMode="numeric" autoComplete="one-time-code" value={emailOtp} onChange={e => setEmailOtp(e.target.value)} />
            </label>}
            <button className="btn btn-primary" onClick={saveProfile} disabled={loading} style={{ padding: '14px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 8 }}>
              {loading ? '⏳ Saving...' : '💾 Save Karo'}
            </button>
          </div>
        </div>

        {/* Change Password */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'clamp(16px, 4vw, 24px)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)' }}>🔐 Password Change Karo</h3>
          {pwMsg && <div role="status" style={{ padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14, background: pwMsg.startsWith('✅') ? 'rgba(76,175,80,0.1)' : 'rgba(244,67,54,0.1)', color: pwMsg.startsWith('✅') ? 'var(--success)' : 'var(--danger)' }}>{pwMsg}</div>}
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="profile-current" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Current Password</label>
              <input id="profile-current" className="form-control" type="password" autoComplete="current-password" value={pwForm.current} onChange={setPw('current')} placeholder="••••••••" style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', width: '100%', boxSizing: 'border-box', color: 'var(--text)' }} />
            </div>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="profile-newPw" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Naya Password</label>
              <input id="profile-newPw" className="form-control" type="password" autoComplete="new-password" value={pwForm.newPw} onChange={setPw('newPw')} placeholder="Min 6 characters" style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', width: '100%', boxSizing: 'border-box', color: 'var(--text)' }} />
            </div>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="profile-confirm" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Confirm Password</label>
              <input id="profile-confirm" className="form-control" type="password" autoComplete="new-password" value={pwForm.confirm} onChange={setPw('confirm')} placeholder="Dobara likho" style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', width: '100%', boxSizing: 'border-box', color: 'var(--text)' }} />
            </div>
            <button className="btn btn-outline" onClick={changePw} style={{ padding: '14px', borderRadius: 8, border: '1px solid var(--gold)', background: 'transparent', color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', marginTop: 8 }}>
              🔑 Change Karo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────
// WISHLIST PAGE
// ──────────────────────────────
export function WishlistPage() {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerAPI.get('/customer/auth/me').then(r => {
      // /me endpoint returns populated wishlist with product data
      const wl = r.data.customer?.wishlist || [];
      setWishlist(wl.filter(item => item && item._id));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner-wrap" style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>;

  return (
    <div className="container page-wrap" style={{ padding: '0 12px', maxWidth: 1200, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(28px, 6vw, 36px)', fontWeight: 700 }}>❤️ Meri Wishlist</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{wishlist.length} items saved</p>
      </div>
      
      {wishlist.length === 0 ? (
        <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div className="icon" style={{ fontSize: 60, marginBottom: 16 }}>💚</div>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, color: 'var(--gold)', marginBottom: 8 }}>Wishlist Khali Hai</h3>
          <p style={{ color: 'var(--text-muted)' }}>Products pe ❤️ click karo save karne ke liye</p>
          <Link to="/shop" className="btn btn-primary" style={{ marginTop: 20, display: 'inline-block', padding: '12px 24px', borderRadius: 8, fontWeight: 600 }}>🌿 Shop Karo</Link>
        </div>
      ) : (
        <>
          <div className="products-grid">
            {wishlist.map(p => {
              const { default: ProductCard } = require('../../components/product/ProductCard');
              return <ProductCard key={p._id} product={p} />;
            })}
          </div>
          {/* Ensure the products grid wrapper is responsive */}
          <style>{`
            .products-grid {
              display: grid;
              grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
              gap: 16px;
            }
            @media(min-width: 600px) {
              .products-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 24px; }
            }
          `}</style>
        </>
      )}
    </div>
  );
}