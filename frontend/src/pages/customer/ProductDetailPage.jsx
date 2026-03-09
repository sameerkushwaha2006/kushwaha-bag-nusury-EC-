import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/AuthContexts';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [activeTab, setActiveTab] = useState('desc');
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');
  const { addToCart, isInCart, updateQty, cart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();

  useEffect(() => {
    customerAPI.get(`/products/${id}`).then(r => setProduct(r.data.product));
    customerAPI.get(`/reviews/${id}`).then(r => setReviews(r.data.reviews));
  }, [id]);

  if (!product) return <div className="spinner-wrap"><div className="spinner"/></div>;

  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  const discount = product.discountPrice > 0 ? Math.round((1 - product.discountPrice / product.price) * 100) : 0;
  const cartItem = cart.find(i => i._id === product._id);

  const submitReview = async () => {
    if (!user) return navigate('/login');
    try {
      await customerAPI.post(`/reviews/${id}`, { rating: myRating, comment: myComment });
      setReviewMsg('Review submit ho gaya! ✓');
      const r = await customerAPI.get(`/reviews/${id}`);
      setReviews(r.data.reviews);
    } catch (err) { setReviewMsg(err.response?.data?.message || 'Error aaya'); }
  };

  return (
    <div className="container page-wrap">
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:32}}>
        {/* Images */}
        <div>
          <div style={{borderRadius:16,overflow:'hidden',background:'#f0f7f0',height:380,marginBottom:12}}>
            <img src={product.images?.[activeImg] || 'https://via.placeholder.com/500x400?text=Plant'} alt={product.name} style={{width:'100%',height:'100%',objectFit:'cover'}} />
          </div>
          {product.images?.length > 1 && (
            <div style={{display:'flex',gap:8}}>
              {product.images.map((img,i) => (
                <div key={i} onClick={() => setActiveImg(i)} style={{width:70,height:70,borderRadius:8,overflow:'hidden',border:`2px solid ${activeImg===i?'#2d6a35':'transparent'}`,cursor:'pointer'}}>
                  <img src={img} style={{width:'100%',height:'100%',objectFit:'cover'}} alt="" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.badge && <span className={`badge badge-${product.badge}`}>{product.badge}</span>}
          <h1 style={{fontSize:24,fontWeight:800,color:'#1a3a1f',marginTop:8}}>{product.name}</h1>
          {product.nameHindi && <p style={{color:'#6a8a6c',fontSize:14,marginBottom:8}}>{product.nameHindi}</p>}
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}>
            <span style={{color:'#e8b84b',fontSize:18}}>{'★'.repeat(Math.round(product.ratings||0))+'☆'.repeat(5-Math.round(product.ratings||0))}</span>
            <span style={{color:'#6a8a6c',fontSize:13}}>({product.numReviews} reviews)</span>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}>
            <span style={{fontSize:28,fontWeight:800,color:'#2d6a35'}}>₹{price}</span>
            {discount > 0 && <><span style={{fontSize:16,color:'#999',textDecoration:'line-through'}}>₹{product.price}</span><span style={{background:'#e53935',color:'#fff',padding:'2px 8px',borderRadius:50,fontSize:12,fontWeight:700}}>{discount}% OFF</span></>}
          </div>
          {product.stock === 0 ? <div className="alert alert-error">Out of Stock</div>
            : product.stock <= product.stockThreshold ? <div className="alert alert-warning">⚠️ Sirf {product.stock} bacha!</div>
            : <div className="alert alert-success">✓ In Stock ({product.stock} available)</div>}
          <div style={{display:'flex',gap:12,marginBottom:16}}>
            {!cartItem ? (
              <button className="btn btn-primary btn-lg" style={{flex:1}} onClick={() => addToCart(product)} disabled={product.stock===0}>+ Cart mein dalo</button>
            ) : (
              <div style={{display:'flex',alignItems:'center',gap:8,flex:1,background:'#e8f5e9',borderRadius:10,padding:'8px 12px',justifyContent:'space-between'}}>
                <button className="btn btn-ghost btn-sm" onClick={() => updateQty(product._id, cartItem.cartQty-1)}>−</button>
                <span style={{fontWeight:700}}>{cartItem.cartQty}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => updateQty(product._id, cartItem.cartQty+1)}>+</button>
              </div>
            )}
            <button className="btn btn-outline btn-lg" onClick={() => { addToCart(product); navigate('/checkout'); }}>Abhi kharido</button>
          </div>
          {/* Specs quick */}
          <div style={{background:'#f9fdf9',borderRadius:10,padding:'14px',fontSize:13}}>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              <div><span style={{color:'#6a8a6c'}}>Category: </span><span style={{fontWeight:600,textTransform:'capitalize'}}>{product.category}</span></div>
              {product.specifications?.difficulty && <div><span style={{color:'#6a8a6c'}}>Difficulty: </span><span style={{fontWeight:600}}>{product.specifications.difficulty}</span></div>}
              {product.specifications?.height && <div><span style={{color:'#6a8a6c'}}>Height: </span><span style={{fontWeight:600}}>{product.specifications.height}</span></div>}
              {product.specifications?.potSize && <div><span style={{color:'#6a8a6c'}}>Pot Size: </span><span style={{fontWeight:600}}>{product.specifications.potSize}</span></div>}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{marginTop:32}}>
        <div style={{display:'flex',gap:4,borderBottom:'2px solid #e8f5e9',marginBottom:20}}>
          {['desc','care','reviews'].map(t => (
            <button key={t} onClick={() => setActiveTab(t)} style={{padding:'10px 20px',border:'none',background:'none',fontWeight:600,fontSize:13,color:activeTab===t?'#2d6a35':'#999',borderBottom:`2px solid ${activeTab===t?'#2d6a35':'transparent'}`,cursor:'pointer',textTransform:'capitalize'}}>
              {t === 'desc' ? 'Description' : t === 'care' ? 'Care Tips 🌱' : `Reviews (${reviews.length})`}
            </button>
          ))}
        </div>
        {activeTab === 'desc' && <p style={{lineHeight:1.8,color:'#555'}}>{product.description || 'Koi description nahi hai.'}</p>}
        {activeTab === 'care' && (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:12}}>
            {Object.entries(product.careTips||{}).filter(([,v])=>v).map(([k,v]) => (
              <div key={k} style={{background:'#e8f5e9',borderRadius:10,padding:'14px'}}>
                <div style={{fontSize:11,fontWeight:700,color:'#6a8a6c',textTransform:'uppercase',marginBottom:4}}>{k}</div>
                <div style={{fontSize:13}}>{v}</div>
              </div>
            ))}
          </div>
        )}
        {activeTab === 'reviews' && (
          <div>
            {user && (
              <div className="card" style={{padding:'20px',marginBottom:20}}>
                <h4 style={{marginBottom:12}}>Apna Review Do</h4>
                <div style={{display:'flex',gap:8,marginBottom:10}}>
                  {[1,2,3,4,5].map(n => <button key={n} onClick={() => setMyRating(n)} style={{fontSize:24,background:'none',border:'none',cursor:'pointer',color:n<=myRating?'#e8b84b':'#ddd'}}>★</button>)}
                </div>
                <textarea className="form-control" rows={3} value={myComment} onChange={e=>setMyComment(e.target.value)} placeholder="Kya lagta hai is poudhe ke baare mein?" style={{marginBottom:10}} />
                {reviewMsg && <div className={`alert ${reviewMsg.includes('✓')?'alert-success':'alert-error'}`}>{reviewMsg}</div>}
                <button className="btn btn-primary" onClick={submitReview}>Submit karo</button>
              </div>
            )}
            {reviews.length === 0 ? <p style={{color:'#6a8a6c'}}>Abhi koi review nahi hai.</p>
              : reviews.map(r => (
                <div key={r._id} style={{borderBottom:'1px solid #e8f5e9',padding:'14px 0'}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                    <strong style={{fontSize:14}}>{r.customer?.name}</strong>
                    <div style={{display:'flex',gap:8,alignItems:'center'}}>
                      {r.isVerifiedPurchase && <span style={{fontSize:11,background:'#e8f5e9',color:'#2d6a35',padding:'2px 8px',borderRadius:50,fontWeight:600}}>✓ Verified</span>}
                      <span style={{color:'#e8b84b'}}>{'★'.repeat(r.rating)}</span>
                    </div>
                  </div>
                  <p style={{fontSize:13,color:'#555'}}>{r.comment}</p>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
