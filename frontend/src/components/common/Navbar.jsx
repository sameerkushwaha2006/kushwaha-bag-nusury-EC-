import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../../context/AuthContexts';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import './Navbar.css';

const CATS = [
  { key:'', label:'Sab Plants', icon:'🌿' },
  { key:'indoor', label:'Indoor', icon:'🪴' },
  { key:'outdoor', label:'Outdoor', icon:'🌳' },
  { key:'medicinal', label:'Medicinal', icon:'🌿' },
  { key:'flowering', label:'Flowering', icon:'🌸' },
  { key:'fruit', label:'Fruit', icon:'🍋' },
  { key:'vegetable', label:'Vegetable', icon:'🥬' },
  { key:'succulents', label:'Succulents', icon:'🌵' },
  { key:'bonsai', label:'Bonsai', icon:'🎋' },
  { key:'herb', label:'Herb', icon:'🌱' },
  { key:'seasonal', label:'Seasonal', icon:'🍂' },
];

export default function Navbar() {
  const { language, setLanguage, text } = useLanguage();
  const { user, logout } = useCustomerAuth();
  const { cartCount } = useCart();
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const dropRef = useRef();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    const handler = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/shop?search=${encodeURIComponent(search.trim())}`);
      setMenuOpen(false); 
    }
  };

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      {/* Top Bar */}
      <div className="navbar-top">
        <div className="container navbar-top-inner">
          {/* Logo */}
          <Link to="/" className="navbar-logo" onClick={() => setMenuOpen(false)}>
            <span className="logo-icon">🌿</span>
            <div>
              <div className="logo-name">Kushwaha Baag</div>
              <div className="logo-sub">Plant nursery</div>
            </div>
          </Link>

          {/* Desktop Search */}
          <form onSubmit={handleSearch} className="navbar-search">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={text('पौधे खोजें…', 'Search plants…')}
              className="search-input"
            />
            <button type="submit" className="search-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
          </form>

          {/* Right Actions */}
          <div className="navbar-actions">
            <select className="nav-language" aria-label="Language / भाषा" value={language} onChange={event => setLanguage(event.target.value)}>
              <option value="hi">हिन्दी</option>
              <option value="en">English</option>
            </select>
            {user && (
              <Link to="/wishlist" className="nav-icon-btn wishlist-btn" title="Wishlist">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
              </Link>
            )}

            <Link to="/cart" className="nav-icon-btn cart-btn" title="Cart" onClick={() => setMenuOpen(false)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>

            {/* Desktop User Dropdown */}
            {user ? (
              <div className="user-drop" ref={dropRef}>
                <button className="user-btn" onClick={() => setDropOpen(!dropOpen)}>
                  <div className="user-avatar">{user.name?.charAt(0).toUpperCase()}</div>
                  <span className="user-name">{user.name?.split(' ')[0]}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="m6 9 6 6 6-6"/>
                  </svg>
                </button>
                {dropOpen && (
                  <div className="drop-menu">
                    <Link to="/orders" className="drop-item" onClick={() => setDropOpen(false)}>{text('📦 मेरे ऑर्डर', '📦 My orders')}</Link>
                    <Link to="/profile" className="drop-item" onClick={() => setDropOpen(false)}>👤 Profile</Link>
                    <Link to="/wishlist" className="drop-item" onClick={() => setDropOpen(false)}>❤️ Wishlist</Link>
                    <button className="drop-item drop-logout" onClick={() => { logout(); setDropOpen(false); }}>🚪 Logout</button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm user-drop" style={{ padding: '10px 24px', borderRadius: '50px', background: 'linear-gradient(135deg, #c9a84c, #a07830)', color: '#0a1a0c', fontWeight: 700, textDecoration: 'none' }}>
                Login
              </Link>
            )}

            {/* Mobile Hamburger Toggle */}
            <button className={`hamburger ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
              <span/><span/><span/>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Category Bar */}
      <div className="category-bar">
        <div className="container">
          <div className="cat-list">
            <Link to="/identify-plant" className="cat-link">{text('पौधा पहचानें', 'Identify a plant')}</Link>
            {CATS.map(c => (
              <Link key={c.key} to={c.key ? `/shop?category=${c.key}` : '/shop'} className="cat-link">
                {c.key ? c.label : text('सभी पौधे', 'All plants')}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown (App-like Feel) */}
      {menuOpen && (
        <div className="mobile-menu">
          
          {/* Beautiful Mobile Profile Card */}
          {user ? (
            <div className="mobile-profile-card">
              <div className="mobile-avatar">{user.name?.charAt(0).toUpperCase()}</div>
              <div className="mobile-user-info">
                <div className="mobile-user-name">{user.name}</div>
                <div className="mobile-user-phone">{user.phone || 'Welcome Back!'}</div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '20px 16px' }}>
              <Link to="/login" className="btn btn-primary" style={{ display: 'block', textAlign: 'center', padding: '14px', borderRadius: '12px', background: 'linear-gradient(135deg, #c9a84c, #a07830)', color: '#0a1a0c', fontWeight: 800, fontSize: '16px', textDecoration: 'none' }} onClick={() => setMenuOpen(false)}>
                🔐 Login / Register
              </Link>
            </div>
          )}

          {/* Premium Mobile Search Bar */}
          <form onSubmit={handleSearch} className="mob-search-wrapper">
            <div className="mob-search-inner">
              <input 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                placeholder={text('पौधे खोजें…', 'Search plants…')}
                className="mob-search-input" 
              />
              <button type="submit" className="mob-search-btn">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
              </button>
            </div>
          </form>
          
          <Link to="/identify-plant" className="mob-link" onClick={() => setMenuOpen(false)}>
            {text('पौधा पहचानें', 'Identify a plant')}
          </Link>
          {/* Mobile User Actions (If Logged In) */}
          {user && (
            <div className="mob-link-group">
              <Link to="/orders" className="mob-link" onClick={() => setMenuOpen(false)}>{text('📦 मेरे ऑर्डर', '📦 My orders')}</Link>
              <Link to="/profile" className="mob-link" onClick={() => setMenuOpen(false)}>👤 Profile Settings</Link>
              <Link to="/wishlist" className="mob-link" onClick={() => setMenuOpen(false)}>❤️ Meri Wishlist</Link>
              <button className="mob-link" style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', color: '#ef9a9a', cursor: 'pointer' }} onClick={() => { logout(); setMenuOpen(false); }}>🚪 Logout</button>
            </div>
          )}
          
          {/* Categories */}
          <div className="mob-cat-title">Browse Categories</div>
          <div className="mob-link-group">
            {CATS.map(c => (
              <Link key={c.key} to={c.key ? `/shop?category=${c.key}` : '/shop'} className="mob-link" onClick={() => setMenuOpen(false)}>
                <span style={{ fontSize: '18px', width: '24px' }}>{c.icon}</span> {c.key ? c.label : text('सभी पौधे', 'All plants')}
              </Link>
            ))}
          </div>
          
        </div>
      )}
    </nav>
  );
}