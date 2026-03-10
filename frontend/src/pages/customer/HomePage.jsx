import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';

const CATS = [
  { key:'indoor', label:'Indoor Plants', icon:'🪴', desc:'Ghar ke andar' },
  { key:'outdoor', label:'Outdoor', icon:'🌳', desc:'Bahar ke liye' },
  { key:'medicinal', label:'Medicinal', icon:'🌿', desc:'Aushadhi poudhe' },
  { key:'flowering', label:'Flowering', icon:'🌸', desc:'Phool wale' },
  { key:'fruit', label:'Fruit Trees', icon:'🍋', desc:'Phal dene wale' },
  { key:'vegetable', label:'Vegetables', icon:'🥬', desc:'Sabzi ugao' },
  { key:'succulents', label:'Succulents', icon:'🌵', desc:'Kam paani' },
  { key:'bonsai', label:'Bonsai', icon:'🎋', desc:'Miniature trees' },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [newest, setNewest] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    customerAPI.get('/products?featured=true&limit=8').then(r => setFeatured(r.data.products));
    customerAPI.get('/products?limit=8').then(r => setNewest(r.data.products));
    customerAPI.get('/products?sort=popular&limit=8').then(r => setBestsellers(r.data.products));
  }, []);

  const handleSearch = e => {
    e.preventDefault();
    if (search.trim()) navigate(`/shop?search=${encodeURIComponent(search.trim())}`);
  };

  return (
    <div style={{ background: 'var(--bg)' }}>

      {/* ── HERO ── */}
      <div style={{
        position: 'relative', minHeight: 'clamp(600px, 92vh, 1000px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(160deg, #0a1a0c 0%, #0f2410 40%, #162718 100%)',
        overflow: 'hidden', padding: '60px 20px',
      }}>
        {/* Background decorations */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04 }}>
          <div style={{ position: 'absolute', top: '10%', left: '5%', fontSize: 120, transform: 'rotate(-20deg)', lineHeight: 1 }}>🌿</div>
          <div style={{ position: 'absolute', top: '20%', right: '8%', fontSize: 80, transform: 'rotate(15deg)' }}>🍃</div>
          <div style={{ position: 'absolute', bottom: '15%', left: '10%', fontSize: 90, transform: 'rotate(10deg)' }}>🌱</div>
          <div style={{ position: 'absolute', bottom: '20%', right: '5%', fontSize: 110, transform: 'rotate(-10deg)' }}>🌳</div>
        </div>

        {/* Gold glow orbs */}
        <div style={{ position: 'absolute', top: '20%', left: '15%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '20%', right: '15%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', textAlign: 'center', maxWidth: 700 }}>
          <div className="gold-tag" style={{ marginBottom: 24, display: 'inline-flex' }}>
            🌱 Ghazipur, Uttar Pradesh ki #1 Nursury
          </div>

          <h1 style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 'clamp(40px, 7vw, 80px)',
            fontWeight: 700,
            color: '#f0ede6',
            lineHeight: 1.1,
            marginBottom: 20,
            letterSpacing: '-1px',
          }}>
            Hariyali Ko{' '}
            <span style={{ background: 'linear-gradient(135deg, #c9a84c, #e8c96d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Ghar
            </span>{' '}
            Laao
          </h1>

          <p style={{ fontSize: 17, color: '#8a9e8c', marginBottom: 40, lineHeight: 1.7 }}>
            Fresh poudhe, expert care tips, aur best prices — seedha aapke darwaze tak.
          </p>

          <form onSubmit={handleSearch} style={{
            display: 'flex', maxWidth: 520, margin: '0 auto 40px',
            border: '1.5px solid rgba(201,168,76,0.3)',
            borderRadius: 60, overflow: 'hidden',
            background: 'rgba(255,255,255,0.04)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Kaun sa poudha dhundh rahe ho?"
              style={{
                flex: 1, background: 'transparent', border: 'none',
                padding: '16px 24px', fontSize: 15, color: '#f0ede6', outline: 'none',
              }}
            />
            <button type="submit" style={{
              background: 'linear-gradient(135deg, #c9a84c, #a07830)',
              border: 'none', padding: '0 28px', color: '#0a1a0c',
              fontWeight: 700, fontSize: 15, cursor: 'pointer',
              letterSpacing: 0.5,
            }}>
              Search
            </button>
          </form>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn btn-primary btn-lg">Shop karo →</Link>
            <Link to="/shop?featured=true" className="btn btn-outline btn-lg">Featured Plants</Link>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 'clamp(20px, 5vw, 40px)', justifyContent: 'center', marginTop: 48, flexWrap: 'wrap' }}>
            {[['500+', 'Plant Varieties'], ['10K+', 'Happy Customers'], ['Free', 'Delivery ₹500+']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 32, fontWeight: 700, color: '#c9a84c' }}>{val}</div>
                <div style={{ fontSize: 12, color: '#5a7060', letterSpacing: 1, textTransform: 'uppercase' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── FREE DELIVERY BANNER ── */}
      <div style={{
        background: 'linear-gradient(90deg, #a07830, #c9a84c, #a07830)',
        padding: '12px', textAlign: 'center',
        fontWeight: 700, fontSize: 13, color: '#0a1a0c',
        letterSpacing: 1,
      }}>
        🚚 ₹500 SE UPAR FREE DELIVERY &nbsp;|&nbsp; 💚 100% FRESH PLANTS &nbsp;|&nbsp; 🌿 EXPERT CARE TIPS
      </div>

      <div className="container page-wrap">

        {/* ── CATEGORIES ── */}
        <div style={{ marginBottom: 56 }}>
          <div className="section-hdr">
            <div>
              <div className="section-title">Browse by Category</div>
              <div className="section-sub">Apni pasand ka poudha chuno</div>
            </div>
            <Link to="/shop" className="btn btn-outline btn-sm">Sab Dekho</Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 14 }}>
            {CATS.map(c => (
              <Link to={`/shop?category=${c.key}`} key={c.key} style={{ textDecoration: 'none' }}>
                <div style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '24px 16px',
                  textAlign: 'center',
                  transition: 'all 0.3s',
                  cursor: 'pointer',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(201,168,76,0.5)'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3), 0 0 20px rgba(201,168,76,0.1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <div style={{ fontSize: 36, marginBottom: 8 }}>{c.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#f0ede6', marginBottom: 3 }}>{c.label}</div>
                  <div style={{ fontSize: 11, color: '#5a7060' }}>{c.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── FEATURED ── */}
        {featured.length > 0 && (
          <div style={{ marginBottom: 56 }}>
            <div className="section-hdr">
              <div>
                <div className="section-title">⭐ Featured Plants</div>
                <div className="section-sub">Hamare khaas aur best poudhe</div>
              </div>
              <Link to="/shop?featured=true" className="btn btn-outline btn-sm">Sab Dekho</Link>
            </div>
            <div className="products-grid">
              {featured.map(p => <ProductCard key={p._id} product={p} />)}
            </div>
          </div>
        )}

        {/* ── GOLD DIVIDER ── */}
        <div className="gold-line" />

        {/* ── BESTSELLERS ── */}
        {bestsellers.length > 0 && (
          <div style={{ marginBottom: 56 }}>
            <div className="section-hdr">
              <div>
                <div className="section-title">🔥 Bestsellers</div>
                <div className="section-sub">Sabse zyada bikne wale poudhe</div>
              </div>
              <Link to="/shop?sort=popular" className="btn btn-outline btn-sm">Sab Dekho</Link>
            </div>
            <div className="products-grid">
              {bestsellers.map(p => <ProductCard key={p._id} product={p} />)}
            </div>
          </div>
        )}

        {/* ── NEW ARRIVALS ── */}
        {newest.length > 0 && (
          <div style={{ marginBottom: 56 }}>
            <div className="section-hdr">
              <div>
                <div className="section-title">🆕 Naye Poudhe</div>
                <div className="section-sub">Haal hi mein aaye</div>
              </div>
              <Link to="/shop" className="btn btn-outline btn-sm">Sab Dekho</Link>
            </div>
            <div className="products-grid">
              {newest.map(p => <ProductCard key={p._id} product={p} />)}
            </div>
          </div>
        )}

        {/* ── WHY US ── */}
        <div style={{
          background: 'linear-gradient(135deg, var(--surface) 0%, var(--bg3) 100%)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-xl)',
          padding: 'clamp(24px, 5vw, 48px) clamp(20px, 5vw, 40px)',
          textAlign: 'center',
          marginBottom: 40,
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.03, fontSize: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>🌿</div>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 36, marginBottom: 8, color: '#f0ede6' }}>Kyun Choose Karein Humein?</h2>
          <p style={{ color: '#8a9e8c', marginBottom: 40, fontSize: 14 }}>Ghazipur ki sabse trusted nursury</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 28 }}>
            {[
              ['🌿', 'Fresh Plants', 'Seedha nursury se, aaj hi ugaye'],
              ['🚚', 'Fast Delivery', '₹500+ pe free, COD available'],
              ['💯', 'Guaranteed Quality', 'Dead plant? Full refund'],
              ['🌱', 'Care Support', 'Expert tips saath mein free'],
            ].map(([icon, title, desc]) => (
              <div key={title} style={{ padding: '20px', background: 'rgba(201,168,76,0.04)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>{icon}</div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, color: '#c9a84c' }}>{title}</div>
                <div style={{ fontSize: 12, color: '#5a7060', lineHeight: 1.6 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}