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
      {/* ── RESPONSIVE STYLES ── */}
      <style>{`
        .home-page-wrap { padding: clamp(24px, 5vw, 60px) clamp(16px, 5vw, 40px); max-width: 1400px; margin: 0 auto; }
        
        .section-hdr { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 28px; gap: 16px; flex-wrap: wrap; }
        .section-title { font-family: 'Cormorant Garamond', serif; font-size: clamp(28px, 6vw, 36px); font-weight: 700; color: #c9a84c; margin-bottom: 6px; line-height: 1.1; }
        .section-sub { font-size: clamp(13px, 3.5vw, 15px); color: #8a9e8c; }
        
        .products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: clamp(12px, 3vw, 24px); }
        .gold-line { height: 1px; background: linear-gradient(90deg, transparent, rgba(201,168,76,0.3), transparent); margin: clamp(40px, 8vw, 64px) 0; }
        
        .hero-search { 
          display: flex; max-width: 520px; margin: 0 auto 40px; 
          border: 1.5px solid rgba(201,168,76,0.3); border-radius: 60px; 
          overflow: hidden; background: rgba(255,255,255,0.04); 
          backdrop-filter: blur(10px); box-shadow: 0 8px 32px rgba(0,0,0,0.3);
          transition: all 0.3s;
        }
        .hero-btn-group { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }

        /* Mobile Adjustments */
        @media (max-width: 576px) {
          .hero-search { flex-direction: column; border-radius: 20px; }
          .hero-search input { text-align: center; padding: 16px !important; }
          .hero-search button { width: 100%; padding: 16px !important; font-size: 16px !important; }
          
          .hero-btn-group { flex-direction: column; width: 100%; max-width: 320px; margin: 0 auto; }
          .hero-btn-group a { width: 100%; text-align: center; justify-content: center; }
          
          .products-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
          .section-hdr { flex-direction: column; align-items: flex-start; }
          .section-hdr .btn { align-self: flex-start; }
        }
      `}</style>

      {/* ── HERO ── */}
      <div style={{
        position: 'relative', minHeight: 'clamp(500px, 90vh, 900px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(160deg, #0a1a0c 0%, #0f2410 40%, #162718 100%)',
        overflow: 'hidden', padding: 'clamp(40px, 10vw, 80px) 20px',
      }}>
        {/* Background decorations */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04 }}>
          <div style={{ position: 'absolute', top: '10%', left: '5%', fontSize: 'clamp(80px, 15vw, 120px)', transform: 'rotate(-20deg)', lineHeight: 1 }}>🌿</div>
          <div style={{ position: 'absolute', top: '20%', right: '8%', fontSize: 'clamp(60px, 10vw, 80px)', transform: 'rotate(15deg)' }}>🍃</div>
          <div style={{ position: 'absolute', bottom: '15%', left: '10%', fontSize: 'clamp(70px, 12vw, 90px)', transform: 'rotate(10deg)' }}>🌱</div>
          <div style={{ position: 'absolute', bottom: '20%', right: '5%', fontSize: 'clamp(80px, 14vw, 110px)', transform: 'rotate(-10deg)' }}>🌳</div>
        </div>

        {/* Gold glow orbs */}
        <div style={{ position: 'absolute', top: '20%', left: '15%', width: '40vw', height: '40vw', maxWidth: 300, maxHeight: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '20%', right: '15%', width: '50vw', height: '50vw', maxWidth: 400, maxHeight: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', textAlign: 'center', maxWidth: 700, width: '100%' }}>
          <div style={{ 
            marginBottom: 24, display: 'inline-flex', background: 'rgba(201,168,76,0.1)', 
            border: '1px solid rgba(201,168,76,0.3)', color: '#c9a84c', 
            padding: '6px 16px', borderRadius: 50, fontSize: 'clamp(11px, 3vw, 13px)', 
            fontWeight: 700, letterSpacing: 0.5 
          }}>
            🌱 Ghazipur, Uttar Pradesh ki #1 Nursery
          </div>

          <h1 style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 'clamp(42px, 8vw, 80px)',
            fontWeight: 700, color: '#f0ede6', lineHeight: 1.1,
            marginBottom: 20, letterSpacing: '-1px',
          }}>
            Hariyali Ko{' '}
            <span style={{ background: 'linear-gradient(135deg, #c9a84c, #e8c96d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Ghar
            </span>{' '}
            Laao
          </h1>

          <p style={{ fontSize: 'clamp(15px, 4vw, 17px)', color: '#8a9e8c', marginBottom: 40, lineHeight: 1.6, padding: '0 10px' }}>
            Fresh poudhe, expert care tips, aur best prices — seedha aapke darwaze tak.
          </p>

          <form onSubmit={handleSearch} className="hero-search">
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
              border: 'none', padding: '0 32px', color: '#0a1a0c',
              fontWeight: 700, fontSize: 15, cursor: 'pointer',
              letterSpacing: 0.5, transition: 'background 0.3s'
            }}>
              Search
            </button>
          </form>

          <div className="hero-btn-group">
            <Link to="/shop" className="btn btn-primary btn-lg">Shop karo →</Link>
            <Link to="/shop?featured=true" className="btn btn-outline btn-lg" style={{ color: '#c9a84c', borderColor: 'rgba(201,168,76,0.5)' }}>Featured Plants</Link>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 'clamp(16px, 4vw, 40px)', justifyContent: 'center', marginTop: 'clamp(32px, 8vw, 48px)', flexWrap: 'wrap' }}>
            {[['500+', 'Plant Varieties'], ['10K+', 'Happy Customers'], ['Free', 'Delivery ₹500+']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center', flex: '1 1 100px', maxWidth: 150 }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(28px, 6vw, 36px)', fontWeight: 700, color: '#c9a84c' }}>{val}</div>
                <div style={{ fontSize: 'clamp(10px, 2.5vw, 12px)', color: '#5a7060', letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── FREE DELIVERY BANNER ── */}
      <div style={{
        background: 'linear-gradient(90deg, #a07830, #c9a84c, #a07830)',
        padding: '12px 16px', textAlign: 'center',
        fontWeight: 700, fontSize: 'clamp(11px, 3vw, 13px)', color: '#0a1a0c',
        letterSpacing: 1, lineHeight: 1.5
      }}>
        🚚 ₹500 SE UPAR FREE DELIVERY <span style={{ opacity: 0.5, margin: '0 8px' }}>|</span> 💚 100% FRESH PLANTS <span style={{ opacity: 0.5, margin: '0 8px' }}>|</span> 🌿 EXPERT CARE TIPS
      </div>

      <div className="home-page-wrap">

        {/* ── CATEGORIES ── */}
        <div style={{ marginBottom: 'clamp(40px, 8vw, 64px)' }}>
          <div className="section-hdr">
            <div>
              <div className="section-title">Browse by Category</div>
              <div className="section-sub">Apni pasand ka poudha chuno</div>
            </div>
            <Link to="/shop" className="btn btn-outline btn-sm">Sab Dekho</Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 'clamp(10px, 3vw, 16px)' }}>
            {CATS.map(c => (
              <Link to={`/shop?category=${c.key}`} key={c.key} style={{ textDecoration: 'none' }}>
                <div style={{
                  background: 'var(--surface, #112012)',
                  border: '1px solid var(--border, rgba(201,168,76,0.15))',
                  borderRadius: '16px',
                  padding: 'clamp(16px, 4vw, 24px) 12px',
                  textAlign: 'center',
                  transition: 'all 0.3s',
                  cursor: 'pointer',
                  height: '100%',
                  display: 'flex', flexDirection: 'column', justifyContent: 'center'
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(201,168,76,0.5)'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3), 0 0 20px rgba(201,168,76,0.1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border, rgba(201,168,76,0.15))'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <div style={{ fontSize: 'clamp(32px, 8vw, 40px)', marginBottom: 12 }}>{c.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: 'clamp(13px, 3.5vw, 14px)', color: '#f0ede6', marginBottom: 4 }}>{c.label}</div>
                  <div style={{ fontSize: 'clamp(10px, 2.8vw, 11px)', color: '#5a7060', lineHeight: 1.3 }}>{c.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── FEATURED ── */}
        {featured.length > 0 && (
          <div>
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
          <div>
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

        {/* ── GOLD DIVIDER ── */}
        <div className="gold-line" />

        {/* ── NEW ARRIVALS ── */}
        {newest.length > 0 && (
          <div style={{ marginBottom: 'clamp(40px, 8vw, 64px)' }}>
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
          background: 'linear-gradient(135deg, rgba(201,168,76,0.05) 0%, rgba(10,26,12,0.8) 100%)',
          border: '1px solid rgba(201,168,76,0.2)',
          borderRadius: '24px',
          padding: 'clamp(32px, 6vw, 56px) clamp(20px, 5vw, 40px)',
          textAlign: 'center',
          position: 'relative', overflow: 'hidden',
          boxShadow: '0 16px 40px rgba(0,0,0,0.2)'
        }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.02, fontSize: 'clamp(150px, 30vw, 250px)', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>🌿</div>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(28px, 6vw, 40px)', marginBottom: 8, color: '#f0ede6', position: 'relative' }}>Kyun Choose Karein Humein?</h2>
          <p style={{ color: '#8a9e8c', marginBottom: 'clamp(32px, 6vw, 48px)', fontSize: 'clamp(14px, 3.5vw, 16px)', position: 'relative' }}>Ghazipur ki sabse trusted nursery</p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'clamp(16px, 4vw, 28px)', position: 'relative' }}>
            {[
              ['🌿', 'Fresh Plants', 'Seedha nursury se, aaj hi ugaye'],
              ['🚚', 'Fast Delivery', '₹500+ pe free, COD available'],
              ['💯', 'Guaranteed Quality', 'Dead plant? Full refund'],
              ['🌱', 'Care Support', 'Expert tips saath mein free'],
            ].map(([icon, title, desc]) => (
              <div key={title} style={{ 
                padding: '24px 20px', background: 'rgba(0,0,0,0.2)', 
                borderRadius: '16px', border: '1px solid rgba(201,168,76,0.1)',
                backdropFilter: 'blur(10px)', transition: 'transform 0.3s'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-5px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'none'}
              >
                <div style={{ fontSize: 40, marginBottom: 16 }}>{icon}</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8, color: '#c9a84c' }}>{title}</div>
                <div style={{ fontSize: 13, color: '#8a9e8c', lineHeight: 1.6 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}