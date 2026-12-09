import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/AuthContexts';
import { customerAPI } from '../../services/api';

export default function ProductCard({ product: p }) {
  const { addToCart, isInCart } = useCart();
  const { user } = useCustomerAuth();
  const [wishlisted, setWishlisted] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('kbn_wishlist') || '[]');
      return saved.includes(p._id);
    } catch { return false; }
  });
  const [adding, setAdding] = useState(false);

  const price = p.discountPrice > 0 ? p.discountPrice : p.price;
  const discount = p.discountPrice > 0 ? Math.round(((p.price - p.discountPrice) / p.price) * 100) : 0;
  const inCart = isInCart(p._id);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (p.stock === 0) return;
    setAdding(true);
    addToCart(p, 1);
    setTimeout(() => setAdding(false), 800);
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    if (!user) return;
    const newVal = !wishlisted;
    setWishlisted(newVal);
    try {
      const saved = JSON.parse(localStorage.getItem('kbn_wishlist') || '[]');
      const updated = newVal ? [...saved, p._id] : saved.filter(id => id !== p._id);
      localStorage.setItem('kbn_wishlist', JSON.stringify(updated));
    } catch {}
    await customerAPI.post(`/customer/auth/wishlist/${p._id}`);
  };

  return (
    <article className="product-card">
        {/* Image */}
        <div className="pc-image-wrap">
          {p.images?.[0] ? (
            <img src={p.images[0]} alt={p.name} loading="lazy" decoding="async" className="pc-image" />
          ) : (
            <div className="pc-placeholder">🌿</div>
          )}

          {/* Overlay */}
          <div className="pc-overlay">
            {user && (
              <button className={`pc-wish-btn ${wishlisted ? 'active' : ''}`} onClick={handleWishlist} aria-label={`Wishlist ${p.name}`} aria-pressed={wishlisted}>
                {wishlisted ? '❤️' : '🤍'}
              </button>
            )}
          </div>

          {/* Badges */}
          <div className="pc-badges">
            {discount > 0 && <span className="pc-disc-badge">-{discount}%</span>}
            {p.badge && <span className={`badge badge-${p.badge}`}>{p.badge}</span>}
            {p.stock === 0 && <span className="pc-out-badge">Out of Stock</span>}
            {p.stock > 0 && p.stock <= p.stockThreshold && (
              <span className="pc-low-badge">Low Stock</span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="pc-info">
          {/* Stars */}
          {p.numReviews > 0 && (
            <div className="pc-stars">
              <span className="stars">{'★'.repeat(Math.round(p.ratings))}{'☆'.repeat(5 - Math.round(p.ratings))}</span>
              <span className="pc-reviews">({p.numReviews})</span>
            </div>
          )}

          <Link className="pc-name pc-product-link" to={`/product/${p._id}`}>{p.name}</Link>
          {p.nameHindi && <div className="pc-hindi">{p.nameHindi}</div>}
          <div className="pc-category">{p.category}</div>

          <div className="pc-bottom">
            <div className="pc-price">
              <span className="pc-current">₹{price}</span>
              {discount > 0 && <span className="pc-original">₹{p.price}</span>}
            </div>

            <button
              className={`pc-add-btn ${inCart ? 'in-cart' : ''} ${p.stock === 0 ? 'out' : ''}`}
              onClick={handleAdd}
              aria-label={`Add ${p.name} to cart`}
              disabled={p.stock === 0 || adding}
            >
              {p.stock === 0 ? '✗' : inCart ? '✓' : adding ? '...' : '+'}
            </button>
          </div>
        </div>

        <style>{`
          .pc-product-link { display: block; color: var(--text); }
          .pc-product-link::after { position: absolute; inset: 0; content: ''; z-index: 1; }
          .pc-add-btn, .pc-wish-btn { position: relative; z-index: 2; }
          .product-card {
            position: relative;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            overflow: hidden;
            transition: all 0.3s;
            cursor: pointer;
          }
          .product-card:hover {
            border-color: var(--border-bright);
            transform: translateY(-4px);
            box-shadow: var(--shadow-lg);
          }
          .pc-image-wrap {
            position: relative;
            aspect-ratio: 1;
            overflow: hidden;
            background: var(--bg3);
          }
          .pc-image {
            width: 100%; height: 100%;
            object-fit: cover;
            transition: transform 0.4s;
          }
          .product-card:hover .pc-image { transform: scale(1.06); }
          .pc-placeholder {
            width: 100%; height: 100%;
            display: flex; align-items: center; justify-content: center;
            font-size: 48px; opacity: 0.3;
          }
          .pc-overlay {
            position: absolute; inset: 0;
            background: linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 50%);
            opacity: 0; transition: opacity 0.3s;
            display: flex; align-items: flex-start; justify-content: flex-end;
            padding: 10px;
          }
          .product-card:hover .pc-overlay, .product-card:focus-within .pc-overlay { opacity: 1; }
          @media (hover: none) { .pc-overlay { opacity: 1; } }
          .pc-wish-btn {
            background: var(--surface);
            border: 1px solid rgba(201,168,76,0.3);
            border-radius: 50%;
            width: 34px; height: 34px;
            display: flex; align-items: center; justify-content: center;
            font-size: 14px; cursor: pointer; transition: all 0.2s;
          }
          .pc-wish-btn:hover { background: rgba(201,168,76,0.2); transform: scale(1.1); }
          .pc-badges {
            position: absolute; top: 10px; left: 10px;
            display: flex; flex-direction: column; gap: 4px;
          }
          .pc-disc-badge {
            background: linear-gradient(135deg, var(--gold), var(--gold-dark));
            color: var(--surface); padding: 3px 8px;
            border-radius: 50px; font-size: 10px; font-weight: 800;
          }
          .pc-out-badge {
            background: rgba(229,57,53,0.85); color: #fff;
            padding: 3px 8px; border-radius: 50px; font-size: 10px; font-weight: 700;
          }
          .pc-low-badge {
            background: var(--warning); color: #fff;
            padding: 3px 8px; border-radius: 50px; font-size: 10px; font-weight: 700;
          }
          .pc-info { padding: 14px 16px; }
          .pc-stars { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
          .pc-reviews { font-size: 11px; color: var(--text-dim); }
          .pc-name {
            font-weight: 600; font-size: 14px; color: var(--text);
            margin-bottom: 2px; overflow-wrap: anywhere;
          }
          .pc-hindi { font-size: 12px; color: var(--text-muted); margin-bottom: 2px; }
          .pc-category {
            font-size: 11px; color: var(--gold); text-transform: capitalize;
            letter-spacing: 0.5px; font-weight: 600; margin-bottom: 10px;
          }
          .pc-bottom { display: flex; align-items: center; justify-content: space-between; }
          .pc-price { display: flex; align-items: baseline; gap: 0 6px; flex-wrap: wrap; }
          .pc-current { font-weight: 800; font-size: 16px; color: var(--gold-light); font-family: 'Cormorant Garamond', serif; }
          .pc-original { font-size: 12px; text-decoration: line-through; color: var(--text-dim); }
          .pc-add-btn {
            width: 44px; height: 44px; flex-shrink: 0;
            border-radius: 50%;
            background: linear-gradient(135deg, var(--gold), var(--gold-dark));
            color: var(--surface); border: none;
            font-size: 18px; font-weight: 700; cursor: pointer;
            transition: all 0.2s; display: flex; align-items: center; justify-content: center;
          }
          .pc-add-btn:hover { transform: scale(1.1); box-shadow: 0 4px 12px rgba(201,168,76,0.4); }
          .pc-add-btn.in-cart { background: var(--success); }
          @media (max-width: 480px) { .pc-info { padding: 10px; } }
          .pc-add-btn.out { background: rgba(255,255,255,0.1); color: var(--text-dim); cursor: not-allowed; }
        `}</style>
    </article>
  );
}