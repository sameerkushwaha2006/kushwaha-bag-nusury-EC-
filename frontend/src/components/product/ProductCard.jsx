import PlantImage from './PlantImage';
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
      <div className="pc-image-wrap">
        {p.images?.[0]
          ? <PlantImage src={p.images[0]} alt={p.name} className="pc-image" widths={[240, 360, 540, 720]} sizes="(max-width: 360px) 100vw, (max-width: 768px) 45vw, 285px" />
          : <div className="pc-placeholder" aria-hidden="true">✿</div>}
        <div className="pc-badges">
          {discount > 0 && <span>−{discount}%</span>}
          {p.badge && <span>{p.badge}</span>}
          {p.stock === 0 && <span>Out of stock</span>}
          {p.stock > 0 && p.stock <= p.stockThreshold && <span>Low stock</span>}
        </div>
        {user && (
          <button type="button" className="pc-wish-btn" onClick={handleWishlist}
            aria-label={`Wishlist: ${p.name}`} aria-pressed={wishlisted}>
            {wishlisted ? '♥' : '♡'}
          </button>
        )}
      </div>

      <div className="pc-info">
        <div className="pc-category">{p.category}</div>
        <Link to={`/product/${p._id}`} className="pc-name">{p.name}</Link>
        {p.nameHindi && <div className="pc-hindi">{p.nameHindi}</div>}
        {p.numReviews > 0 && (
          <div className="pc-stars">
            <span className="stars">{'★'.repeat(Math.round(p.ratings))}{'☆'.repeat(5 - Math.round(p.ratings))}</span>
            <span className="pc-reviews">({p.numReviews})</span>
          </div>
        )}
        <div className="pc-bottom">
          <div className="pc-price">
            <span className="pc-current">₹{price}</span>
            {discount > 0 && <span className="pc-original">₹{p.price}</span>}
          </div>
          <button type="button" className="pc-add-btn" onClick={handleAdd}
            aria-label={`Add ${p.name} to cart`} disabled={p.stock === 0 || adding}>
            {p.stock === 0 ? '−' : inCart ? '✓' : adding ? '…' : '+'}
          </button>
        </div>
      </div>
    </article>
  );
}
