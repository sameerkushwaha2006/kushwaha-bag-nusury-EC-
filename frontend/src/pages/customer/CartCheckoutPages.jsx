import { useSandboxPayments } from '../../services/sandboxPayments';
import { deliveryFee, useDeliverySettings } from './useDeliverySettings';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/AuthContexts';
import { customerAPI } from '../../services/api';

// ──────────────────────────────
// CART PAGE
// ──────────────────────────────
export function CartPage() {
  const { cart, removeFromCart, updateQty, cartTotal, clearCart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();

  const getItemPrice = (item) => {
    const p = Number(item.discountPrice) > 0 ? Number(item.discountPrice) : Number(item.price);
    return isNaN(p) ? 0 : p;
  };
  const { settings } = useDeliverySettings();
  const delivery = deliveryFee(settings, cartTotal);
  const total = delivery === null ? null : cartTotal + delivery;

  if (cart.length === 0) return (
    <div className="container page-wrap">
      <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border)' }}>
        <div className="icon" style={{ fontSize: 64, marginBottom: 16, opacity: 0.8 }}>🛒</div>
        <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, marginBottom: 8 }}>Cart Khali Hai!</h3>
        <p style={{ color: 'var(--text-muted)' }}>Kuch poudhe cart mein daalo aur apne ghar ko hara-bhara banao 🌿</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: 24, padding: '12px 24px', fontSize: 16, display: 'inline-block' }}>🌿 Shop Karo</Link>
      </div>
    </div>
  );

  return (
    <div className="container page-wrap">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 36, fontWeight: 700, marginBottom: 4 }}>🛒 Mera Cart</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{cart.length} items aapke cart mein hain</p>
      </div>

      <div className="cart-layout">
        {/* Items List */}
        <div>
          {cart.map(item => (
            <div key={item._id} className="cart-item">
              {/* Image */}
              <div className="cart-item-img">
                {item.images?.[0]
                  ? <img src={item.images[0]} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🌿</div>
                }
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>{item.name}{item.variantLabel ? ` · ${item.variantLabel}` : ''}</div>
                <div style={{ fontSize: 13, color: 'var(--gold)', textTransform: 'capitalize', marginBottom: 10, fontWeight: 600 }}>{item.category}</div>
                <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 20, fontWeight: 700, color: 'var(--gold-light)' }}>
                  ₹{getItemPrice(item) * item.cartQty}
                </div>
              </div>

              {/* Qty + Remove */}
              <div className="cart-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                <button aria-label={`Remove ${item.name}`} onClick={() => removeFromCart(item._id)} style={{
                  background: 'rgba(229,57,53,0.08)', border: '1px solid rgba(229,57,53,0.2)',
                  borderRadius: 6, padding: '6px 12px', fontSize: 12, color: 'var(--danger)', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s'
                }}>✕ Hatao</button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--surface2)', padding: '4px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <button aria-label={`Decrease quantity of ${item.name}`} onClick={() => updateQty(item._id, item.cartQty - 1)} style={{
                    width: 28, height: 28, borderRadius: 6, background: 'var(--surface)', border: '1px solid var(--border)',
                    color: 'var(--text)', fontWeight: 700, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>-</button>
                  <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center', fontSize: 14 }}>{item.cartQty}</span>
                  <button aria-label={`Increase quantity of ${item.name}`} onClick={() => updateQty(item._id, item.cartQty + 1)} style={{
                    width: 28, height: 28, borderRadius: 6, background: 'var(--surface)', border: '1px solid var(--border)',
                    color: 'var(--text)', fontWeight: 700, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>+</button>
                </div>
              </div>
            </div>
          ))}

          <button onClick={clearCart} style={{
            background: 'transparent', border: '1.5px dashed rgba(229,57,53,0.4)',
            borderRadius: 8, padding: '10px 20px', fontSize: 13, color: 'var(--danger)',
            cursor: 'pointer', marginTop: 12, fontWeight: 600, width: '100%', transition: 'all 0.2s'
          }}>🗑️ Saara Cart Khaali Karo</button>
        </div>

        {/* Summary */}
        <div className="sticky-summary" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 20, borderBottom: '1px dashed var(--border)', paddingBottom: 12 }}>Order Summary</h3>

          <div style={{ paddingBottom: 16, marginBottom: 16 }}>
            {cart.map(item => (
              <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>{item.name} × <span style={{fontWeight: 700}}>{item.cartQty}</span></span>
                <span style={{ fontWeight: 600 }}>₹{(item.discountPrice > 0 ? item.discountPrice : item.price) * item.cartQty}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
            <span style={{ fontWeight: 600 }}>₹{cartTotal}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>Delivery</span>
            <span style={{ color: delivery === 0 ? 'var(--success)' : 'var(--text)', fontWeight: 700, background: delivery === 0 ? 'rgba(76,175,80,0.1)' : 'transparent', padding: delivery === 0 ? '2px 8px' : '0', borderRadius: 4 }}>
              {delivery === null ? 'Calculated at checkout' : delivery === 0 ? 'Free' : `₹${delivery}`}
            </span>
          </div>

          {delivery > 0 && settings?.freeDeliveryAt != null && (
            <div style={{
              background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.2)',
              borderRadius: 8, padding: '12px', marginBottom: 20, fontSize: 13, color: 'var(--gold-dark)', fontWeight: 600, textAlign: 'center'
            }}>
              ₹{settings.freeDeliveryAt - cartTotal} aur kharido — <span style={{color: 'var(--success)'}}>FREE delivery</span> milegi! 🚀
            </div>
          )}

          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            borderTop: '2px dashed var(--border)', paddingTop: 16, marginBottom: 24,
          }}>
            <span style={{ fontWeight: 800, fontSize: 18 }}>Total</span>
            <span style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 28, fontWeight: 800, color: 'var(--gold-light)' }}>{total === null ? `₹${cartTotal} + delivery` : `₹${total}`}</span>
          </div>

          {user ? (
            <button onClick={() => navigate('/checkout')} className="btn btn-primary btn-block" style={{ width: '100%', padding: '14px', fontSize: 16, fontWeight: 700, borderRadius: 8 }}>
              Checkout Karo →
            </button>
          ) : (
            <Link to="/checkout" className="btn btn-primary btn-block" style={{ textAlign: 'center', display: 'block', width: '100%', padding: '14px', fontSize: 15, borderRadius: 8, textDecoration: 'none' }}>
              Login Karke Checkout Karo
            </Link>
          )}

          <Link to="/shop" style={{ display: 'block', textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            ← Shopping Continue Karo
          </Link>
        </div>
      </div>

      <style>{`
        .cart-layout { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 30px; align-items: flex-start; }
        .cart-item { display: flex; gap: 20px; align-items: center; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.02); transition: transform 0.2s, box-shadow 0.2s; }
        .cart-item:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .cart-item-img { width: 90px; height: 90px; border-radius: 10px; overflow: hidden; background: var(--bg3); flex-shrink: 0; border: 1px solid var(--border); }
        .sticky-summary { position: sticky; top: 90px; }
        
        @media(max-width: 900px) {
          .cart-layout { grid-template-columns: minmax(0, 1fr); gap: 24px; }
          .sticky-summary { position: static; margin-top: 10px; }
        }
        @media(max-width: 500px) {
          .cart-item { padding: 12px; gap: 12px; }
          .cart-item-img { width: 70px; height: 70px; }
          .cart-actions { gap: 8px !important; }
          .sticky-summary { padding: 16px !important; }
          .sticky-summary .btn { white-space: normal; }
        }
      `}</style>
    </div>
  );
}

// ──────────────────────────────
// CHECKOUT PAGE
// ──────────────────────────────
export function CheckoutPage() {
  const sandbox = useSandboxPayments();
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [coupon, setCoupon] = useState('');
  const [couponData, setCouponData] = useState(null);
  const [couponError, setCouponError] = useState('');
  
  const { settings, error: deliveryError, retry } = useDeliverySettings();
  const [requested, setRequested] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressStatus, setAddressStatus] = useState('');
  const pickupOnly = cart.some(item => item.pickupOnly);
  const fulfillment = requested === 'pickup' && settings?.pickupEnabled ? 'pickup'
    : !requested && pickupOnly && settings?.pickupEnabled ? 'pickup' : 'delivery';
  const delivery = deliveryFee(settings, cartTotal, fulfillment);
  const discount = couponData?.discount || 0;
  const total = delivery === null ? null : cartTotal + delivery - discount;

  const [addr, setAddr] = useState({
    name: user?.name || '', phone: user?.phone || '',
    street: '', city: 'Ghazipur', pincode: '233001',
    state: 'Uttar Pradesh', landmark: '',
  });
  const set = (k) => (e) => setAddr(p => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get('/customer/auth/me', { signal: controller.signal })
      .then(({ data }) => setAddresses(data.customer.addresses || [])).catch(() => {});
    return () => controller.abort();
  }, []);

  function selectAddress(id) {
    const stored = addresses.find(address => address._id === id);
    if (!stored) return;
    const { street, city, pincode, state, landmark } = stored;
    setAddr(previous => ({ ...previous, street, city, pincode, state, landmark: landmark || '' }));
  }

  async function saveAddress() {
    setAddressStatus('');
    try {
      const { street, city, pincode, state, landmark } = addr;
      const { data } = await customerAPI.post('/customer/auth/address', { street, city, pincode, state, landmark });
      setAddresses(data.addresses);
      setAddressStatus('Address saved.');
    } catch (err) { setAddressStatus(err.response?.data?.message || 'Address could not be saved.'); }
  }

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    setCouponError('');
    try {
      const { data } = await customerAPI.post('/coupons/validate', { code: coupon.trim().toUpperCase(), items: cart.map(item => ({ product: item._id, quantity: item.cartQty })), fulfillment });
      if (data.success) { setCouponData({ ...data.coupon, discount: data.discount }); }
      else { setCouponError(data.message || 'Invalid coupon'); setCouponData(null); }
    } catch { setCouponError('Coupon check karne mein error'); }
  };

  const placeOrder = async () => {
    if (!settings || !cart.length) return;
    if (fulfillment === 'delivery' && (!addr.street || !addr.city || !addr.pincode)) return setError('Enter the full delivery address.');
    if (fulfillment === 'delivery' && pickupOnly) return setError('Your cart contains a pickup-only product.');
    if (fulfillment === 'delivery' && settings.pincodes.length && !settings.pincodes.includes(addr.pincode.trim()))
      return setError('Local delivery is unavailable for this pincode.');
    if (!/^\d{10}$/.test(addr.phone)) return setError('Enter a ten-digit phone number.');
    setLoading(true); setError('');
    try {
      const items = cart.map(i => ({ product: i._id, quantity: i.cartQty }));
      const payload = { items, fulfillment, paymentMethod, phone: addr.phone, ...(fulfillment === 'delivery' && { deliveryAddress: addr }), couponCode: couponData?.code };
      const signature = JSON.stringify([user._id, payload]);
      let attempt = JSON.parse(sessionStorage.getItem('checkoutAttempt') || 'null');
      if (attempt?.signature !== signature) {
        attempt = { signature, key: crypto.randomUUID() };
        sessionStorage.setItem('checkoutAttempt', JSON.stringify(attempt));
      }
      const { data } = await customerAPI.post('/orders', payload, { headers: { 'Idempotency-Key': attempt.key } });
      sessionStorage.removeItem('checkoutAttempt');
      clearCart();
      navigate(`/order-success/${data.order._id}`);
    } catch (e) { setError(e.response?.data?.message || 'Order place nahi hua'); }
    finally { setLoading(false); }
  };

  return (
    <div className="container page-wrap">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 36, fontWeight: 700, marginBottom: 4 }}>🛍️ Checkout</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Bas aakhri step, apni delivery details bharo</p>
      </div>

      <div className="checkout-layout">
        {/* Left Side (Forms) */}
        <div>
          {/* Address */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h3>Delivery or pickup</h3>
            {error && <p role="alert">{error}</p>}
            {deliveryError && <p role="alert">Delivery settings could not load. <button type="button" className="btn btn-outline" onClick={retry}>Try again</button></p>}
            {!settings && !deliveryError && <p role="status">Loading fulfillment options…</p>}
            <label className="form-group">Fulfillment
              <select className="form-control" value={fulfillment} onChange={event => { setRequested(event.target.value); setCouponData(null); }}>
                <option value="delivery">Local delivery</option>
                {settings?.pickupEnabled && <option value="pickup">Store pickup</option>}
              </select>
            </label>
            {pickupOnly && <p>One or more products in your cart require store pickup.</p>}
            {fulfillment === 'pickup' ? <>
              <p>{settings?.pickupLocation}</p>
              <label className="form-group">Phone<input className="form-control" type="tel" value={addr.phone} onChange={set('phone')} /></label>
            </> : <>
              {addresses.length > 0 && <label className="form-group">Saved address
                <select className="form-control" defaultValue="" onChange={event => selectAddress(event.target.value)}>
                  <option value="">Enter an address</option>
                  {addresses.map(address => <option key={address._id} value={address._id}>{address.label} · {address.street}</option>)}
                </select>
              </label>}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="checkout-name">Naam *</label>
                <input id="checkout-name" className="custom-input" value={addr.name} onChange={set('name')} placeholder="Aapka naam" />
              </div>
              <div className="form-group">
                <label htmlFor="checkout-phone">Phone *</label>
                <input id="checkout-phone" className="custom-input" value={addr.phone} onChange={set('phone')} placeholder="10 digit number" />
              </div>
            </div>
            
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label htmlFor="checkout-street">Street Address *</label>
              <input id="checkout-street" className="custom-input" value={addr.street} onChange={set('street')} placeholder="Ghar/mohalla/colony ka poora pata" />
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="checkout-city">City *</label>
                <input id="checkout-city" className="custom-input" value={addr.city} onChange={set('city')} />
              </div>
              <div className="form-group">
                <label htmlFor="checkout-pincode">Pincode *</label>
                <input id="checkout-pincode" className="custom-input" value={addr.pincode} onChange={set('pincode')} />
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="checkout-state">State</label>
                <input id="checkout-state" className="custom-input" value={addr.state} onChange={set('state')} />
              </div>
              <div className="form-group">
                <label htmlFor="checkout-landmark">Landmark</label>
                <input id="checkout-landmark" className="custom-input" value={addr.landmark} onChange={set('landmark')} placeholder="Jaise: School/mandir ke paas" />
              </div>
            </div>
            <button type="button" className="btn btn-outline" onClick={saveAddress}>Save address</button>
            {addressStatus && <p role="status">{addressStatus}</p>}
            </>}
          </div>

          {/* Payment */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 16, color: 'var(--gold)', fontWeight: 700 }}>💳 Payment Method</h3>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 16,
              background: 'rgba(201,168,76,0.05)', border: '1.5px solid rgba(201,168,76,0.4)',
              borderRadius: 12, padding: '16px 20px', cursor: 'pointer', transition: 'all 0.2s'
            }}>
              <span style={{ fontSize: 28, background: 'var(--surface)', padding: 8, borderRadius: 8, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>💵</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text)' }}>{fulfillment === 'pickup' ? 'Pay at pickup' : 'Cash on delivery'}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{fulfillment === 'pickup' ? 'Pay when collecting your order.' : 'Pay when your order arrives.'}</div>
              </div>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--success)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>✓</div>
            </div>
          </div>

          {/* Coupon */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 16, color: 'var(--gold)', fontWeight: 700 }}>🎁 Apply Coupon</h3>
            {couponError && <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12, fontWeight: 600 }}>❌ {couponError}</div>}
            {couponData && <div style={{ background: 'rgba(76,175,80,0.1)', color: 'var(--success)', padding: '10px 14px', borderRadius: 8, fontSize: 14, fontWeight: 600, marginBottom: 16 }}>✅ "{couponData.code}" apply ho gaya — ₹{discount} ki chhoot! 🎉</div>}
            
            <div className="coupon-box" style={{ display: 'flex', gap: 10 }}>
              <input className="custom-input" style={{ flex: 1, textTransform: 'uppercase' }} value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())}
                placeholder="COUPON CODE YAHAN LIKHEIN" disabled={!!couponData} />
              {couponData
                ? <button className="btn" style={{ background: 'var(--danger)', color: '#fff', padding: '0 20px', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }} onClick={() => { setCouponData(null); setCoupon(''); }}>Hatao</button>
                : <button className="btn" style={{ background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', padding: '0 24px', borderRadius: 8, fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }} onClick={applyCoupon}>Apply</button>
              }
            </div>
          </div>
        </div>

        {/* Right Side (Summary) */}
        <div className="sticky-summary" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, marginBottom: 20, borderBottom: '1px dashed var(--border)', paddingBottom: 12 }}>Order Summary</h3>
          
          <div style={{ borderBottom: '1px dashed var(--border)', paddingBottom: 16, marginBottom: 16 }}>
            {cart.map(item => (
              <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)', flex: 1, paddingRight: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name} <span style={{fontWeight: 700, color: 'var(--text)'}}>× {item.cartQty}</span>
                </span>
                <span style={{ fontWeight: 600 }}>₹{(Number(item.discountPrice) > 0 ? Number(item.discountPrice) : Number(item.price)) * item.cartQty}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
            <span style={{ fontWeight: 600 }}>₹{cartTotal}</span>
          </div>
          
          {discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 15, background: 'rgba(76,175,80,0.05)', padding: '4px 8px', borderRadius: 6, margin: '0 -8px 10px -8px' }}>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Discount</span>
              <span style={{ color: 'var(--success)', fontWeight: 700 }}>-₹{discount}</span>
            </div>
          )}
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>Delivery</span>
            <span style={{ color: delivery === 0 ? 'var(--success)' : 'var(--text)', fontWeight: 700 }}>{delivery === null ? '—' : delivery === 0 ? 'Free' : `₹${delivery}`}</span>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid var(--border)', paddingTop: 16, marginBottom: 24, alignItems: 'center' }}>
            <span style={{ fontWeight: 800, fontSize: 18 }}>Aapko Dena Hai</span>
            <span style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 32, fontWeight: 800, color: 'var(--gold-light)' }}>{total === null ? '—' : `₹${total}`}</span>
          </div>
          
          {sandbox && <label style={{ display: 'block', marginBottom: 16 }}>Payment method{' '}
            <select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}>
              <option value="cod">Cash on receipt</option>
              <option value="razorpay_test">Razorpay test mode</option>
            </select>
          </label>}
          <button onClick={placeOrder} className="btn btn-primary" style={{ width: '100%', padding: '16px', fontSize: 16, fontWeight: 700, borderRadius: 8, background: 'linear-gradient(135deg, var(--gold), var(--gold-dark))', border: 'none', color: '#fff', boxShadow: '0 4px 12px rgba(201,168,76,0.3)', cursor: 'pointer', transition: 'all 0.2s' }} disabled={loading || !settings || !cart.length || (pickupOnly && fulfillment !== 'pickup')}>
            {loading ? '⏳ Order lag raha hai...' : '🌿 Order Place Karo'}
          </button>
          
          <Link to="/cart" style={{ display: 'block', textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            ← Cart pe wapas jao aur check karo
          </Link>
        </div>
      </div>

      <style>{`
        .checkout-layout { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 30px; align-items: flex-start; }
        .sticky-summary { position: sticky; top: 90px; }
        
        .form-row { display: flex; gap: 16px; margin-bottom: 16px; }
        .form-group { flex: 1; display: flex; flex-direction: column; gap: 6px; }
        .form-group label { font-size: 13px; font-weight: 700; color: var(--text-dim); }
        .custom-input { width: 100%; padding: 12px 16px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--bg); font-size: 14px; color: var(--text); outline: none; transition: all 0.2s; box-sizing: border-box; }
        .custom-input:focus { border-color: var(--gold); box-shadow: 0 0 0 3px rgba(201,168,76,0.1); }
        
        @media(max-width: 900px) {
          .checkout-layout { grid-template-columns: 1fr; gap: 24px; }
          .sticky-summary { position: static; margin-top: 10px; }
        }
        @media(max-width: 600px) {
          .form-row { flex-direction: column; gap: 16px; margin-bottom: 16px; }
          .form-group { margin-bottom: 0; }
          .coupon-box { flex-direction: column; }
          .coupon-box button { padding: 12px !important; width: 100%; }
        }
      `}</style>
    </div>
  );
}