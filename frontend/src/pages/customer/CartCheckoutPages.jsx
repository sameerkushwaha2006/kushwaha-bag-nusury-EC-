import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/AuthContexts';
import { customerAPI } from '../../services/api';

// ──────────────────────────────
// CART PAGE
// ──────────────────────────────
export function CartPage() {
  const { text } = useLanguage();
  const { cart, removeFromCart, updateQty, cartTotal, clearCart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();

  const getItemPrice = (item) => {
    const p = Number(item.discountPrice) > 0 ? Number(item.discountPrice) : Number(item.price);
    return isNaN(p) ? 0 : p;
  };
  const delivery = cartTotal >= 500 ? 0 : 50;
  const total = cartTotal + delivery;

  if (cart.length === 0) return (
    <div className="container page-wrap">
      <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border)' }}>
        <div className="icon" style={{ fontSize: 64, marginBottom: 16, opacity: 0.8 }}>🛒</div>
        <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 28, marginBottom: 8 }}>{text('आपकी टोकरी खाली है', 'Your cart is empty')}</h3>
        <p style={{ color: 'var(--text-muted)' }}>Kuch poudhe cart mein daalo aur apne ghar ko hara-bhara banao 🌿</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: 24, padding: '12px 24px', fontSize: 16, display: 'inline-block' }}>🌿 Shop Karo</Link>
      </div>
    </div>
  );

  return (
    <div className="container page-wrap">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 36, fontWeight: 700, marginBottom: 4 }}>{text('आपकी खरीदारी', 'Your cart')}</h1>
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
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>{item.name}</div>
                <div style={{ fontSize: 13, color: 'var(--gold)', textTransform: 'capitalize', marginBottom: 10, fontWeight: 600 }}>{item.category}</div>
                <div style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 20, fontWeight: 700, color: 'var(--gold-light)' }}>
                  ₹{getItemPrice(item) * item.cartQty}
                </div>
              </div>

              {/* Qty + Remove */}
              <div className="cart-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                <button onClick={() => removeFromCart(item._id)} style={{
                  background: 'rgba(229,57,53,0.08)', border: '1px solid rgba(229,57,53,0.2)',
                  borderRadius: 6, padding: '6px 12px', fontSize: 12, color: 'var(--danger)', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s'
                }}>✕ Hatao</button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--surface2)', padding: '4px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <button onClick={() => updateQty(item._id, item.cartQty - 1)} style={{
                    width: 28, height: 28, borderRadius: 6, background: 'var(--surface)', border: '1px solid var(--border)',
                    color: 'var(--text)', fontWeight: 700, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>-</button>
                  <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center', fontSize: 14 }}>{item.cartQty}</span>
                  <button onClick={() => updateQty(item._id, item.cartQty + 1)} style={{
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
          <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 20, borderBottom: '1px dashed var(--border)', paddingBottom: 12 }}>{text('ऑर्डर का सारांश', 'Order summary')}</h3>

          <div style={{ paddingBottom: 16, marginBottom: 16 }}>
            {cart.map(item => (
              <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>{item.name} × <span style={{fontWeight: 700}}>{item.cartQty}</span></span>
                <span style={{ fontWeight: 600 }}>₹{(item.discountPrice > 0 ? item.discountPrice : item.price) * item.cartQty}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>{text('उप-योग', 'Subtotal')}</span>
            <span style={{ fontWeight: 600 }}>₹{cartTotal}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>{text('डिलीवरी', 'Delivery')}</span>
            <span style={{ color: delivery === 0 ? 'var(--success)' : 'var(--text)', fontWeight: 700, background: delivery === 0 ? 'rgba(76,175,80,0.1)' : 'transparent', padding: delivery === 0 ? '2px 8px' : '0', borderRadius: 4 }}>
              {delivery === 0 ? '🎉 FREE' : `₹${delivery}`}
            </span>
          </div>

          {delivery > 0 && (
            <div style={{
              background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.2)',
              borderRadius: 8, padding: '12px', marginBottom: 20, fontSize: 13, color: 'var(--gold-dark)', fontWeight: 600, textAlign: 'center'
            }}>
              ₹{500 - cartTotal} aur kharido — <span style={{color: 'var(--success)'}}>FREE delivery</span> milegi! 🚀
            </div>
          )}

          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            borderTop: '2px dashed var(--border)', paddingTop: 16, marginBottom: 24,
          }}>
            <span style={{ fontWeight: 800, fontSize: 18 }}>{text('कुल', 'Total')}</span>
            <span style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 28, fontWeight: 800, color: 'var(--gold-light)' }}>₹{total}</span>
          </div>

          {user ? (
            <button onClick={() => navigate('/checkout')} className="btn btn-primary btn-block" style={{ width: '100%', padding: '14px', fontSize: 16, fontWeight: 700, borderRadius: 8 }}>
              {text('चेकआउट करें →', 'Continue to checkout →')}
            </button>
          ) : (
            <Link to="/login" className="btn btn-primary btn-block" style={{ textAlign: 'center', display: 'block', width: '100%', padding: '14px', fontSize: 15, borderRadius: 8, textDecoration: 'none' }}>
              {text('चेकआउट के लिए लॉग इन करें', 'Log in to check out')}
            </Link>
          )}

          <Link to="/shop" style={{ display: 'block', textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            {text('← खरीदारी जारी रखें', '← Continue shopping')}
          </Link>
        </div>
      </div>

      <style>{`
        .cart-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(270px, 380px); gap: 30px; align-items: flex-start; }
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
        }
      `}</style>
    </div>
  );
}

// ──────────────────────────────
// CHECKOUT PAGE
// ──────────────────────────────
export function CheckoutPage() {
  const { text } = useLanguage();
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const checkoutAttempt = useRef(null);
  const [error, setError] = useState('');
  const [coupon, setCoupon] = useState('');
  const [couponData, setCouponData] = useState(null);
  const [couponError, setCouponError] = useState('');
  
  const [quote, setQuote] = useState(null);
  const [deliverySlot, setDeliverySlot] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [booking, setBooking] = useState(null);
  const delivery = quote?.charge ?? (cartTotal >= 500 ? 0 : 50);
  const discount = couponData?.discount || 0;
  const total = cartTotal + delivery - discount;

  const [addr, setAddr] = useState({
    name: user?.name || '', phone: user?.phone || '',
    street: '', city: 'Ghazipur', pincode: '233001',
    state: 'Uttar Pradesh', landmark: '',
  });
  const set = (k) => (e) => setAddr(p => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    setQuote(null);
    setDeliverySlot('');
    setDeliveryDate('');
    setBooking(null);
    if (!/^[1-9]\d{5}$/.test(addr.pincode)) return;
    const controller = new AbortController();
    customerAPI.get('/orders/delivery-quote', {
      params: { pincode: addr.pincode, subtotal: cartTotal }, signal: controller.signal
    }).then(({ data }) => setQuote({ ...data, pincode: addr.pincode })).catch(() => {});
    return () => controller.abort();
  }, [addr.pincode, cartTotal]);

  useEffect(() => {
    if (!deliveryDate || !quote?.booking?.dates.length) return;
    const controller = new AbortController();
    customerAPI.get('/orders/delivery-quote', {
      params: { pincode: addr.pincode, subtotal: cartTotal, date: deliveryDate }, signal: controller.signal
    }).then(({ data }) => setBooking({ date: deliveryDate, pincode: addr.pincode, slots: data.booking.slots }))
      .catch(() => {});
    return () => controller.abort();
  }, [deliveryDate, addr.pincode, cartTotal, quote]);

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    setCouponError('');
    try {
      const { data } = await customerAPI.post('/coupons/validate', { code: coupon.trim().toUpperCase(), cartTotal: cartTotal });
      if (data.success) { setCouponData({ ...data.coupon, discount: data.discount }); }
      else { setCouponError(data.message || 'Invalid coupon'); setCouponData(null); }
    } catch { setCouponError('Coupon check karne mein error'); }
  };

  const placeOrder = async () => {
    if (!addr.street || !addr.city || !addr.pincode) return setError('Puri address bharo!');
    if (quote?.pincode !== addr.pincode || !quote.serviceable) return setError('Delivery PIN code check karo.');
    if (deliveryDate && !deliverySlot) return setError(text('डिलीवरी समय चुनें।', 'Choose a delivery slot.'));
    setLoading(true); setError('');
    try {
      const items = cart.map(i => ({ product: i._id, quantity: i.cartQty, price: Number(i.discountPrice) > 0 ? Number(i.discountPrice) : Number(i.price), name: i.name }));
      const payload = { items, phone: addr.phone, deliveryAddress: addr, deliverySlot, deliveryDate, couponCode: couponData?.code };
      const request = JSON.stringify(payload);
      if (checkoutAttempt.current?.request !== request) {
        checkoutAttempt.current = { request, key: globalThis.crypto?.randomUUID?.() };
      }
      const key = checkoutAttempt.current.key;
      const { data } = await customerAPI.post('/orders', payload, {
        headers: key ? { 'Idempotency-Key': key } : undefined
      });
      clearCart();
      navigate(`/order-success/${data.order._id}`);
    } catch (e) { setError(e.response?.data?.message || 'Order place nahi hua'); }
    finally { setLoading(false); }
  };

  return (
    <div className="container page-wrap">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 36, fontWeight: 700, marginBottom: 4 }}>{text('🛍️ चेकआउट', '🛍️ Checkout')}</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{text('अपनी डिलीवरी की जानकारी भरें', 'Enter your delivery details')}</p>
      </div>

      <div className="checkout-layout">
        {/* Left Side (Forms) */}
        <div>
          {/* Address */}
          {quote?.serviceable === false && <p role="status">{text('इस पिन कोड पर डिलीवरी उपलब्ध नहीं है।', 'Delivery is unavailable for this PIN code.')}</p>}
          {quote?.booking?.dates.length > 0 && (
            <label>{text('डिलीवरी की तारीख', 'Delivery date')}
              <select className="custom-input" value={deliveryDate} onChange={event => {
                setDeliveryDate(event.target.value);
                setDeliverySlot('');
                setBooking(null);
              }}>
                <option value="">{text('कोई भी तारीख', 'Any date')}</option>
                {quote.booking.dates.map(date => <option key={date}>{date}</option>)}
              </select>
            </label>
          )}
          {deliveryDate && booking?.date === deliveryDate && booking.pincode === addr.pincode && (
            <label>{text('डिलीवरी समय', 'Delivery slot')}
              <select className="custom-input" value={deliverySlot} onChange={event => setDeliverySlot(event.target.value)}>
                <option value="">{text('समय चुनें', 'Choose a time')}</option>
                {booking.slots.map(({ slot, available }) => (
                  <option key={slot} value={slot} disabled={!available}>{slot}{available ? '' : text(' (भरा हुआ)', ' (full)')}</option>
                ))}
              </select>
            </label>
          )}
          {!quote?.booking?.dates.length && quote?.slots.length > 0 && (
            <label>{text('पसंदीदा डिलीवरी समय', 'Preferred delivery slot')}
              <select className="custom-input" value={deliverySlot} onChange={e => setDeliverySlot(e.target.value)}>
                <option value="">{text('कोई भी उपलब्ध समय', 'Any available slot')}</option>
                {quote.slots.map(slot => <option key={slot}>{slot}</option>)}
              </select>
            </label>
          )}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 20, color: 'var(--gold)', fontWeight: 700 }}>{text('📍 डिलीवरी का पता', '📍 Delivery address')}</h3>
            {error && <div style={{ background: 'rgba(229,57,53,0.1)', color: 'var(--danger)', padding: '12px 16px', borderRadius: 8, marginBottom: 20, fontSize: 14, fontWeight: 600 }}>{error}</div>}
            
            <div className="form-row">
              <div className="form-group">
                <label>Naam *</label>
                <input className="custom-input" value={addr.name} onChange={set('name')} placeholder="Aapka naam" />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input className="custom-input" value={addr.phone} onChange={set('phone')} placeholder="10 digit number" />
              </div>
            </div>
            
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label>Street Address *</label>
              <input className="custom-input" value={addr.street} onChange={set('street')} placeholder="Ghar/mohalla/colony ka poora pata" />
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label>City *</label>
                <input className="custom-input" value={addr.city} onChange={set('city')} />
              </div>
              <div className="form-group">
                <label>Pincode *</label>
                <input className="custom-input" value={addr.pincode} onChange={set('pincode')} />
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label>{text('राज्य', 'State')}</label>
                <input className="custom-input" value={addr.state} onChange={set('state')} />
              </div>
              <div className="form-group">
                <label>{text('नज़दीकी पहचान', 'Landmark')}</label>
                <input className="custom-input" value={addr.landmark} onChange={set('landmark')} placeholder="Jaise: School/mandir ke paas" />
              </div>
            </div>
          </div>

          {/* Payment */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 16, color: 'var(--gold)', fontWeight: 700 }}>💳 Payment Method</h3>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 16,
              background: 'rgba(201,168,76,0.05)', border: '1.5px solid rgba(201,168,76,0.4)',
              borderRadius: 12, padding: '16px 20px', cursor: 'pointer', transition: 'all 0.2s'
            }}>
              <span style={{ fontSize: 28, background: 'var(--surface)', padding: 8, borderRadius: 8, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>💵</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text)' }}>{text('डिलीवरी पर भुगतान', 'Cash on delivery (COD)')}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Delivery ke time cash dena hoga</div>
              </div>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--success)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>✓</div>
            </div>
          </div>

          {/* Coupon */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 22, marginBottom: 16, color: 'var(--gold)', fontWeight: 700 }}>🎁 Apply Coupon</h3>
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
          <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 24, marginBottom: 20, borderBottom: '1px dashed var(--border)', paddingBottom: 12 }}>{text('ऑर्डर का सारांश', 'Order summary')}</h3>
          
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
            <span style={{ color: 'var(--text-muted)' }}>{text('उप-योग', 'Subtotal')}</span>
            <span style={{ fontWeight: 600 }}>₹{cartTotal}</span>
          </div>
          
          {discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 15, background: 'rgba(76,175,80,0.05)', padding: '4px 8px', borderRadius: 6, margin: '0 -8px 10px -8px' }}>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Discount</span>
              <span style={{ color: 'var(--success)', fontWeight: 700 }}>-₹{discount}</span>
            </div>
          )}
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, fontSize: 15 }}>
            <span style={{ color: 'var(--text-muted)' }}>{text('डिलीवरी', 'Delivery')}</span>
            <span style={{ color: delivery === 0 ? 'var(--success)' : 'var(--text)', fontWeight: 700 }}>{delivery === 0 ? '🎉 FREE' : `₹${delivery}`}</span>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid var(--border)', paddingTop: 16, marginBottom: 24, alignItems: 'center' }}>
            <span style={{ fontWeight: 800, fontSize: 18 }}>Aapko Dena Hai</span>
            <span style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 32, fontWeight: 800, color: 'var(--gold-light)' }}>₹{total}</span>
          </div>
          
          <button onClick={placeOrder} className="btn btn-primary" style={{ width: '100%', padding: '16px', fontSize: 16, fontWeight: 700, borderRadius: 8, background: 'linear-gradient(135deg, var(--gold), var(--gold-dark))', border: 'none', color: '#fff', boxShadow: '0 4px 12px rgba(201,168,76,0.3)', cursor: 'pointer', transition: 'all 0.2s' }} disabled={loading}>
            {loading ? '⏳ Order lag raha hai...' : '🌿 Order Place Karo'}
          </button>
          
          <Link to="/cart" style={{ display: 'block', textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            ← Cart pe wapas jao aur check karo
          </Link>
        </div>
      </div>

      <style>{`
        .checkout-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(270px, 380px); gap: 30px; align-items: flex-start; }
        .sticky-summary { position: sticky; top: 90px; }
        
        .form-row { display: flex; gap: 16px; margin-bottom: 16px; }
        .form-group { flex: 1; display: flex; flex-direction: column; gap: 6px; }
        .form-group label { font-size: 13px; font-weight: 700; color: var(--text-dim); }
        .custom-input { width: 100%; padding: 12px 16px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--bg); font-size: 14px; color: var(--text); outline: none; transition: all 0.2s; box-sizing: border-box; }
        .custom-input:focus { border-color: var(--gold); box-shadow: 0 0 0 3px rgba(201,168,76,0.1); }
        
        @media(max-width: 900px) {
          .checkout-layout { grid-template-columns: minmax(0, 1fr); gap: 24px; }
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