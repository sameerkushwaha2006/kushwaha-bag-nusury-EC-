import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/AuthContexts';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedImg, setSelectedImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviews, setReviews] = useState([]);
  const [reviewMsg, setReviewMsg] = useState('');
  const { addToCart, isInCart } = useCart();
  const { user } = useCustomerAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    setLoading(true);
    setLoadError(false);
    setProduct(null);
    setVariants([]);
    setReviews([]);
    setQty(1);
    setSelectedImg(0);
    customerAPI.get(`/products/${id}`, config).then(({ data }) => {
      setProduct(data.product);
      setVariants(data.variants || []);
    }).catch(error => {
      if (!controller.signal.aborted && error.response?.status !== 404) setLoadError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    customerAPI.get(`/reviews/${id}`, config).then(({ data }) => setReviews(data.reviews || [])).catch(() => {});
    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    if (loadError) return <main className="container page-wrap" role="alert">
    Product could not load. <button className="btn btn-outline" onClick={() => setAttempt(attempt + 1)}>Try again</button>
  </main>;
  if (!product) return;
    const title = document.title;
    document.title = `${product.name} | Kushwaha Baag Nursery`;
    return () => { document.title = title; };
  }, [product]);

  const addReview = async () => {
    if (!user) return setReviewMsg('Pehle login karo!');
    try {
      await customerAPI.post(`/reviews/${id}`, reviewForm);
      setReviewMsg('✅ Review submit ho gaya!');
      const r = await customerAPI.get(`/reviews/${id}`);
      setReviews(r.data.reviews || []);
      setReviewForm({ rating: 5, comment: '' }); // Form clear karne ke liye
    } catch (e) { setReviewMsg(`❌ ${e.response?.data?.message || 'Error'}`); }
  };

  if (loading) return <div role="status" aria-label="Loading product" className="spinner-wrap" style={{ padding: '80px 0' }}><div className="spinner" /></div>;
  if (loadError) return <main className="container page-wrap" role="alert">
    Product could not load. <button className="btn btn-outline" onClick={() => setAttempt(attempt + 1)}>Try again</button>
  </main>;
  if (!product) return <div className="container page-wrap"><div className="empty-state" style={{ padding: '60px 20px', textAlign: 'center' }}><h3>Product nahi mila 😔</h3></div></div>;

  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  const discount = product.discountPrice > 0 ? Math.round(((product.price - product.discountPrice) / product.price) * 100) : 0;
  const inCart = isInCart(product._id);

  return (
    <div className="container page-wrap">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="breadcrumb" style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24, fontWeight: 500 }}>
        <Link to="/" style={{ color: 'var(--gold)' }}>Home</Link>
        <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} style={{ color: 'var(--gold)', textTransform: 'capitalize' }}>
          {product.category}
        </Link>
        <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>
        <span style={{ color: 'var(--text)' }}>{product.name}</span>
      </nav>

      {/* Main Grid */}
      <div className="product-main-grid">

        {/* Left: Images */}
        <div className="product-gallery">
          <div style={{
            borderRadius: 'var(--radius-xl)', overflow: 'hidden',
            background: 'var(--surface2)', marginBottom: 16,
            border: '1px solid var(--border)', aspectRatio: '1/1',
            boxShadow: '0 4px 20px rgba(0,0,0,0.04)', position: 'relative'
          }}>
            {product.images?.[selectedImg] ? (
              <img src={product.images[selectedImg]} alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'opacity .3s' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80, opacity: 0.3 }}>🌿</div>
            )}
          </div>
          
          {product.images?.length > 1 && (
            <div className="thumbnails-wrap" style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8, WebkitOverflowScrolling: 'touch' }}>
              {product.images.map((img, i) => (
                <div key={i} onClick={() => setSelectedImg(i)} style={{
                  width: 80, height: 80, borderRadius: 12, overflow: 'hidden',
                  border: `2px solid ${selectedImg === i ? 'var(--gold)' : 'transparent'}`,
                  cursor: 'pointer', transition: 'all .2s', flexShrink: 0,
                  opacity: selectedImg === i ? 1 : 0.7,
                  boxShadow: selectedImg === i ? '0 2px 8px rgba(201,168,76,0.3)' : 'none'
                }}>
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div className="product-info">
          {/* Badges */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            {discount > 0 && <span style={{ background: 'linear-gradient(135deg,var(--danger),#b71c1c)', color: '#fff', padding: '6px 14px', borderRadius: 50, fontSize: 12, fontWeight: 800, letterSpacing: 0.5 }}>🔥 {discount}% OFF</span>}
            {product.badge && <span className={`badge badge-${product.badge}`} style={{ padding: '6px 14px', fontSize: 12, borderRadius: 50, fontWeight: 700 }}>{product.badge}</span>}
            <span style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.3)', color: 'var(--gold-dark)', padding: '6px 14px', borderRadius: 50, fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }}>{product.category}</span>
          </div>

          <h1 className="page-title" style={{ marginBottom: 8 }}>{product.name}</h1>
          {product.nameHindi && <p style={{ fontSize: 18, color: 'var(--text-muted)', marginBottom: 16, fontWeight: 500 }}>{product.nameHindi}</p>}

          {/* Stars */}
          {product.numReviews > 0 && (
            <div style={{ alignItems: 'center', gap: 10, marginBottom: 20, background: 'var(--surface2)', padding: '8px 16px', borderRadius: 50, display: 'inline-flex' }}>
              <span className="stars" style={{ fontSize: 16 }}>{'★'.repeat(Math.round(product.ratings))}{'☆'.repeat(5 - Math.round(product.ratings))}</span>
              <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>{product.ratings?.toFixed(1)} ({product.numReviews} reviews)</span>
            </div>
          )}

          {/* Price */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 44, fontWeight: 800, color: 'var(--gold-light)', lineHeight: 1 }}>₹{price}</span>
            {discount > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 16, textDecoration: 'line-through', color: 'var(--text-dim)', fontWeight: 600 }}>₹{product.price}</span>
                <span style={{ fontSize: 13, color: 'var(--success)', fontWeight: 800 }}>₹{product.price - product.discountPrice} bachaya!</span>
              </div>
            )}
          </div>

          {/* Stock Info */}
          <div style={{ marginBottom: 24 }}>
            {product.stock === 0 ? (
              <div className="alert alert-error" style={{ display: 'inline-block', borderRadius: 8, fontWeight: 600 }}>❌ Out of Stock</div>
            ) : product.stock <= product.stockThreshold ? (
              <div className="alert alert-warning" style={{ display: 'inline-block', borderRadius: 8, fontWeight: 600 }}>⚠️ Sirf {product.stock} bacha! Jaldi karo</div>
            ) : (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(76,175,80,0.1)', border: '1px solid rgba(76,175,80,0.2)', borderRadius: 8, padding: '8px 16px', fontSize: 14, color: 'var(--success)', fontWeight: 600 }}>
                ✅ In Stock ({product.stock} available)
              </div>
            )}
          </div>

          {variants.length > 1 && <nav aria-label="Product variants" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBlock: 16 }}>
            {variants.map(variant => <Link key={variant._id} to={`/product/${variant._id}`} aria-current={variant._id === product._id ? 'page' : undefined}
              className={`btn ${variant._id === product._id ? 'btn-primary' : 'btn-outline'}`}>
              {variant.variantLabel || variant.name}{variant.stock === 0 ? ' (out of stock)' : ''}
            </Link>)}
          </nav>}
          {product.stockUnit && <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Sold per {product.stockUnit}</p>}
          {/* Qty + Add to Cart */}
          {product.stock > 0 && (
            <div className="product-actions">
              <div className="qty-selector" style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <button onClick={() => setQty(q => Math.max(1, q-1))} style={{ width: 48, height: 48, background: 'transparent', border: 'none', color: 'var(--text)', fontWeight: 700, fontSize: 20, cursor: 'pointer', transition: 'background 0.2s' }}>-</button>
                <span style={{ width: 40, textAlign: 'center', fontWeight: 800, fontSize: 16 }}>{qty}</span>
                <button onClick={() => setQty(q => Math.min(product.stock, q+1))} style={{ width: 48, height: 48, background: 'transparent', border: 'none', color: 'var(--text)', fontWeight: 700, fontSize: 20, cursor: 'pointer', transition: 'background 0.2s' }}>+</button>
              </div>
              
              <div className="action-btns">
                <button
                  onClick={() => addToCart(product, qty)}
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '14px 20px', fontSize: 15, fontWeight: 700, borderRadius: 12, boxShadow: '0 4px 12px rgba(201,168,76,0.3)' }}>
                  {inCart ? '✓ Cart Mein Hai' : '+ Cart Mein Dalo'}
                </button>
                <button
                  onClick={() => { addToCart(product, qty); navigate('/checkout'); }}
                  className="btn btn-outline"
                  style={{ flex: 1, padding: '14px 20px', fontSize: 15, fontWeight: 700, borderRadius: 12, border: '2px solid var(--gold)', color: 'var(--gold)' }}>
                  ⚡ Abhi Kharido
                </button>
              </div>
            </div>
          )}

          {/* Delivery info */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px', fontSize: 14, color: 'var(--text)', lineHeight: 1.8, boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 20 }}>🚚</span> <span>₹500+ pe <strong style={{ color: 'var(--gold)' }}>Free Delivery</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 20 }}>💵</span> <span><strong>Cash on Delivery (COD)</strong> available</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 20 }}>🌿</span> <span><strong>100% Fresh Plant</strong> guaranteed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-container" style={{ borderBottom: '1px solid var(--border)', marginBottom: 32, display: 'flex', gap: 8, overflowX: 'auto', WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}>
        {['description', 'careTips', 'reviews'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '14px 24px', background: 'none', border: 'none',
            borderBottom: `3px solid ${activeTab === tab ? 'var(--gold)' : 'transparent'}`,
            color: activeTab === tab ? 'var(--gold)' : 'var(--text-muted)',
            fontWeight: 700, fontSize: 15, cursor: 'pointer', transition: 'all .2s',
            fontFamily: "'DM Sans',sans-serif", whiteSpace: 'nowrap'
          }}>
            {tab === 'description' ? '📝 Description' : tab === 'careTips' ? '🪴 Care Tips' : `⭐ Reviews (${reviews.length})`}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{ minHeight: '300px' }}>
        {activeTab === 'description' && (
          <div style={{ maxWidth: 800, color: 'var(--text)', fontSize: 16, lineHeight: 1.9 }}>
            <p>{product.description || 'Description nahi hai.'}</p>
            {product.specifications && (
              <div className="specs-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginTop: 32 }}>
                {Object.entries(product.specifications).filter(([,v]) => v).map(([k, v]) => (
                  <div key={k} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: 12, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, fontWeight: 700 }}>{k}</div>
                    <div style={{ fontWeight: 600, textTransform: 'capitalize', fontSize: 15 }}>{v}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'careTips' && (
          <div className="care-tips-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
            {product.careTips && Object.entries(product.careTips).filter(([,v]) => v).map(([key, val]) => {
              const icons = { sunlight: '☀️', water: '💧', soil: '🌍', fertilizer: '🌱', temperature: '🌡️', humidity: '💨' };
              return (
                <div key={key} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, transition: 'transform 0.2s', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
                  <div style={{ fontSize: 32, marginBottom: 16, background: 'var(--surface2)', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 16 }}>{icons[key] || '🌿'}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>{key}</div>
                  <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.7 }}>{val}</div>
                </div>
              );
            })}
            {(!product.careTips || !Object.values(product.careTips).some(v => v)) && (
              <p style={{ color: 'var(--text-dim)', fontSize: 16 }}>Care tips nahi hain abhi.</p>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div style={{ maxWidth: 800 }}>
            {/* Add Review */}
            {user && (
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 32, boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <h4 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 16, color: 'var(--gold)', fontWeight: 700 }}>Apna Review Likho</h4>
                {reviewMsg && <div className={`alert ${reviewMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: 16, borderRadius: 8 }}>{reviewMsg}</div>}
                <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                  {[1,2,3,4,5].map(s => (
                    <button key={s} onClick={() => setReviewForm(p => ({ ...p, rating: s }))} style={{
                      background: 'none', border: 'none', fontSize: 32, cursor: 'pointer',
                      color: s <= reviewForm.rating ? 'var(--gold)' : 'var(--surface3)',
                      transition: 'transform .1s', padding: 0
                    }}>★</button>
                  ))}
                </div>
                <textarea className="form-control" rows={4} placeholder="Aapko ye paudha kaisa laga? Apna experience share karein..." value={reviewForm.comment}
                  onChange={e => setReviewForm(p => ({ ...p, comment: e.target.value }))}
                  style={{ marginBottom: 16, width: '100%', borderRadius: 12, padding: 16, fontSize: 15 }} />
                <button className="btn btn-primary" onClick={addReview} style={{ padding: '12px 24px', borderRadius: 8, fontWeight: 700 }}>⭐ Submit Review</button>
              </div>
            )}

            {/* Review List */}
            {reviews.length === 0 ? (
              <div className="empty-state" style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border)' }}>
                <div className="icon" style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>💬</div>
                <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, marginBottom: 8 }}>Koi review nahi hai</h3>
                <p style={{ color: 'var(--text-muted)' }}>Pehla review likho aur dusro ki madad karo!</p>
              </div>
            ) : (
              reviews.map(r => (
                <div key={r._id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '24px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold),var(--gold-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--bg)', fontSize: 18, flexShrink: 0 }}>
                        {r.customer?.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>{r.customer?.name}</div>
                        {r.isVerifiedPurchase && <span style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700, background: 'rgba(76,175,80,0.1)', padding: '2px 8px', borderRadius: 4, marginTop: 4, display: 'inline-block' }}>✓ Verified Purchase</span>}
                      </div>
                    </div>
                    <span className="stars" style={{ fontSize: 18, letterSpacing: 2 }}>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</span>
                  </div>
                  <p style={{ fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.7 }}>{r.comment}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <style>{`
        /* Desktop Default */
        .product-gallery, .product-info { min-width: 0; }
        .product-info { padding: clamp(16px, 3vw, 28px); border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
        .product-main-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 48px; margin-bottom: 48px; align-items: flex-start; }
        .product-actions { display: flex; gap: 16px; align-items: center; margin-bottom: 28px; }
        .action-btns { display: flex; gap: 16px; flex: 1; }
        
        /* Hide scrollbar for horizontal scrolling tabs/thumbnails */
        .tabs-container::-webkit-scrollbar, .thumbnails-wrap::-webkit-scrollbar { display: none; }
        
        @media(max-width: 900px) {
          .product-main-grid { grid-template-columns: 1fr; gap: 32px; margin-bottom: 32px; }
          .product-gallery { max-width: 600px; margin: 0 auto; width: 100%; }
        }
        
        @media(max-width: 600px) {
          .product-actions { flex-direction: column; align-items: stretch; gap: 16px; }
          .qty-selector { justify-content: space-between; width: 100%; }
          .action-btns { flex-direction: column; gap: 12px; }
          .specs-grid { grid-template-columns: 1fr !important; gap: 12px !important; }
        }
      `}</style>
    </div>
  );
}