import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/AuthContexts';
import { customerAPI } from '../../services/api';

const PLACEHOLDER = 'https://via.placeholder.com/80x80?text=🌿';

export function CartPage() {
  const { cart, removeFromCart, updateQty, cartTotal, cartCount, clearCart } = useCart();
  const navigate = useNavigate();
  const deliveryCharge = cartTotal >= 500 ? 0 : 50;
  if (cartCount === 0) return (
    <div className="container page-wrap"><div className="empty-state"><div className="icon">🛒</div><h3>Cart khali hai</h3><p>Pehle kuch poudhe add karo</p><Link to="/shop" className="btn btn-primary" style={{marginTop:16}}>Shop karo</Link></div></div>
  );
  return (
    <div className="container page-wrap">
      <div style={{display:'grid',gridTemplateColumns:'1fr 340px',gap:24}}>
        <div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}>
            <h2 style={{color:'#1a3a1f'}}>🛒 Mera Cart ({cartCount} items)</h2>
            <button className="btn btn-ghost btn-sm" onClick={clearCart}>Clear All</button>
          </div>
          {cart.map(item => {
            const price = item.discountPrice > 0 ? item.discountPrice : item.price;
            return (
              <div key={item._id} className="card" style={{display:'flex',gap:16,padding:'16px',marginBottom:12,alignItems:'center'}}>
                <img src={item.images?.[0]||PLACEHOLDER} alt={item.name} style={{width:80,height:80,borderRadius:8,objectFit:'cover'}} />
                <div style={{flex:1}}>
                  <h4 style={{marginBottom:4,fontSize:14}}>{item.name}</h4>
                  <p style={{color:'#6a8a6c',fontSize:12,textTransform:'capitalize'}}>{item.category}</p>
                  <div style={{fontSize:16,fontWeight:800,color:'#2d6a35',marginTop:4}}>₹{price} <span style={{fontSize:12,fontWeight:400}}>× {item.cartQty} = ₹{price*item.cartQty}</span></div>
                </div>
                <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:8}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,background:'#e8f5e9',borderRadius:8,padding:'6px 10px'}}>
                    <button style={{background:'none',border:'none',cursor:'pointer',fontSize:16,fontWeight:700}} onClick={() => updateQty(item._id, item.cartQty-1)}>−</button>
                    <span style={{fontWeight:700,minWidth:24,textAlign:'center'}}>{item.cartQty}</span>
                    <button style={{background:'none',border:'none',cursor:'pointer',fontSize:16,fontWeight:700}} onClick={() => updateQty(item._id, item.cartQty+1)} disabled={item.cartQty>=item.stock}>+</button>
                  </div>
                  <button className="btn btn-ghost btn-sm" style={{color:'#e53935'}} onClick={() => removeFromCart(item._id)}>Remove</button>
                </div>
              </div>
            );
          })}
        </div>
        <div>
          <div className="card" style={{padding:'20px',position:'sticky',top:80}}>
            <h3 style={{marginBottom:16,color:'#1a3a1f'}}>Order Summary</h3>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:8,fontSize:14}}><span>Subtotal ({cartCount} items)</span><span>₹{cartTotal}</span></div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:8,fontSize:14}}><span>Delivery</span><span style={{color:deliveryCharge===0?'#2d6a35':'inherit'}}>{deliveryCharge===0?'FREE 🎉':`₹${deliveryCharge}`}</span></div>
            {deliveryCharge > 0 && <p style={{fontSize:11,color:'#e65100',marginBottom:8}}>₹{500-cartTotal} aur add karo free delivery ke liye!</p>}
            <div style={{borderTop:'2px solid #e8f5e9',paddingTop:12,display:'flex',justifyContent:'space-between',fontWeight:800,fontSize:16,marginBottom:16}}><span>Total</span><span style={{color:'#2d6a35'}}>₹{cartTotal+deliveryCharge}</span></div>
            <button className="btn btn-primary btn-block btn-lg" onClick={() => navigate('/checkout')}>Checkout karo →</button>
            <Link to="/shop" className="btn btn-ghost btn-block" style={{marginTop:8,textAlign:'center'}}>Shopping jaari rakho</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name||'', phone: user?.phone||'', street:'', city:'', state:'Uttar Pradesh', pincode:'', landmark:'', couponCode:'', notes:'' });
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const deliveryCharge = cartTotal >= 500 ? 0 : 50;
  const total = cartTotal - couponDiscount + deliveryCharge;
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const applyCoupon = async () => {
    try {
      const { data } = await customerAPI.post('/coupons/validate', { code: form.couponCode, cartTotal });
      setCouponDiscount(data.discount); setCouponMsg(`✓ ₹${data.discount} discount mila!`);
    } catch (err) { setCouponMsg(err.response?.data?.message || 'Coupon invalid'); setCouponDiscount(0); }
  };

  const placeOrder = async () => {
    if (!form.street || !form.city || !form.pincode) return setError('Address poora bharo');
    setLoading(true); setError('');
    try {
      const items = cart.map(i => ({ product: i._id, quantity: i.cartQty }));
      const { data } = await customerAPI.post('/orders', {
        items, phone: form.phone,
        deliveryAddress: { name: form.name, street: form.street, city: form.city, state: form.state, pincode: form.pincode, landmark: form.landmark },
        couponCode: couponDiscount > 0 ? form.couponCode : '', notes: form.notes
      });
      clearCart(); navigate(`/order-success/${data.order._id}`);
    } catch (err) { setError(err.response?.data?.message || 'Order place nahi hua'); setLoading(false); }
  };

  if (cart.length === 0) return <div className="container page-wrap"><div className="empty-state"><div className="icon">🛒</div><h3>Cart khali hai</h3><Link to="/shop" className="btn btn-primary" style={{marginTop:16}}>Shop karo</Link></div></div>;

  return (
    <div className="container page-wrap">
      <h2 style={{marginBottom:24,color:'#1a3a1f'}}>Checkout</h2>
      <div style={{display:'grid',gridTemplateColumns:'1fr 340px',gap:24}}>
        <div>
          <div className="card" style={{padding:'20px',marginBottom:16}}>
            <h3 style={{marginBottom:16,fontSize:15}}>📍 Delivery Address</h3>
            <div className="form-row">
              <div className="form-group"><label>Naam</label><input className="form-control" name="name" value={form.name} onChange={handle} required /></div>
              <div className="form-group"><label>Phone</label><input className="form-control" name="phone" value={form.phone} onChange={handle} required /></div>
            </div>
            <div className="form-group"><label>Street Address *</label><input className="form-control" name="street" value={form.street} onChange={handle} placeholder="Ghar/mohalla/colony" required /></div>
            <div className="form-row">
              <div className="form-group"><label>City *</label><input className="form-control" name="city" value={form.city} onChange={handle} placeholder="Ghazipur" required /></div>
              <div className="form-group"><label>Pincode *</label><input className="form-control" name="pincode" value={form.pincode} onChange={handle} placeholder="233001" required /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>State</label><input className="form-control" name="state" value={form.state} onChange={handle} /></div>
              <div className="form-group"><label>Landmark</label><input className="form-control" name="landmark" value={form.landmark} onChange={handle} placeholder="School/mandir ke paas" /></div>
            </div>
          </div>
          <div className="card" style={{padding:'20px',marginBottom:16}}>
            <h3 style={{marginBottom:16,fontSize:15}}>💳 Payment</h3>
            <div style={{background:'#e8f5e9',borderRadius:10,padding:'14px',display:'flex',alignItems:'center',gap:12}}>
              <span style={{fontSize:24}}>💵</span>
              <div><div style={{fontWeight:700}}>Cash on Delivery (COD)</div><div style={{fontSize:12,color:'#6a8a6c'}}>Delivery ke time cash dena hoga</div></div>
              <span style={{marginLeft:'auto',color:'#2d6a35',fontWeight:700}}>✓</span>
            </div>
          </div>
          <div className="card" style={{padding:'20px'}}>
            <h3 style={{marginBottom:16,fontSize:15}}>🎁 Coupon Code</h3>
            <div style={{display:'flex',gap:8}}>
              <input className="form-control" name="couponCode" value={form.couponCode} onChange={handle} placeholder="COUPON code likho" />
              <button className="btn btn-outline" onClick={applyCoupon}>Apply</button>
            </div>
            {couponMsg && <p style={{marginTop:8,fontSize:13,color:couponMsg.startsWith('✓')?'#2d6a35':'#e53935'}}>{couponMsg}</p>}
          </div>
        </div>
        {/* Summary */}
        <div>
          <div className="card" style={{padding:'20px',position:'sticky',top:80}}>
            <h3 style={{marginBottom:14,color:'#1a3a1f'}}>Order Summary</h3>
            {cart.map(i => {
              const p = i.discountPrice > 0 ? i.discountPrice : i.price;
              return <div key={i._id} style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:6}}><span style={{flex:1,marginRight:8}}>{i.name} × {i.cartQty}</span><span style={{fontWeight:600}}>₹{p*i.cartQty}</span></div>;
            })}
            <div style={{borderTop:'1px solid #e8f5e9',paddingTop:12,marginTop:8}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:13}}><span>Subtotal</span><span>₹{cartTotal}</span></div>
              {couponDiscount > 0 && <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:13,color:'#2d6a35'}}><span>Coupon Discount</span><span>- ₹{couponDiscount}</span></div>}
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:13}}><span>Delivery</span><span style={{color:deliveryCharge===0?'#2d6a35':'inherit'}}>{deliveryCharge===0?'FREE':'₹50'}</span></div>
              <div style={{display:'flex',justifyContent:'space-between',fontWeight:800,fontSize:16,borderTop:'2px solid #e8f5e9',paddingTop:10,marginTop:4}}><span>Total</span><span style={{color:'#2d6a35'}}>₹{total}</span></div>
            </div>
            {error && <div className="alert alert-error" style={{marginTop:10}}>{error}</div>}
            <button className="btn btn-primary btn-block btn-lg" style={{marginTop:14}} onClick={placeOrder} disabled={loading}>{loading?'Order ho raha hai...':'Order Place Karo 🌿'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
