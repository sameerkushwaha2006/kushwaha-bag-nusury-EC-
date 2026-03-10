import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../../context/AuthContexts';
import { useCart } from '../../context/CartContext';
import './Navbar.css';

const CATS = [
  { key:'', label:'Sab Plants' },
  { key:'indoor', label:'Indoor' },
  { key:'outdoor', label:'Outdoor' },
  { key:'medicinal', label:'Medicinal' },
  { key:'flowering', label:'Flowering' },
  { key:'fruit', label:'Fruit' },
  { key:'vegetable', label:'Vegetable' },
  { key:'succulents', label:'Succulents' },
  { key:'bonsai', label:'Bonsai' },
  { key:'herb', label:'Herb' },
  { key:'seasonal', label:'Seasonal' },
];

export default function Navbar() {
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
    if (search.trim()) navigate(`/shop?search=${encodeURIComponent(search.trim())}`);
  };

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      {/* Top Bar */}
      <div className="navbar-top">
        <div className="container navbar-top-inner">
          {/* Logo */}
          <Link to="/" className="navbar-logo">
            <span className="logo-icon">🌿</span>
            <div>
              <div className="logo-name">Kushwaha Baag</div>
              <div className="logo-sub">Premium Nursury</div>
            </div>
          </Link>

          {/* Search */}
          <form onSubmit={handleSearch} className="navbar-search">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Poudha search karo..."
              className="search-input"
            />
            <button type="submit" className="search-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
          </form>

          {/* Right Icons */}
          <div className="navbar-actions">
            {user && (
              <Link to="/wishlist" className="nav-icon-btn" title="Wishlist">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
              </Link>
            )}

            <Link to="/cart" className="nav-icon-btn cart-btn" title="Cart">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>

            {user ? (
              <div className="user-drop" ref={dropRef}>
                <button className="user-btn" onClick={() => setDropOpen(!dropOpen)}>
                  <div className="user-avatar">{user.name?.charAt(0).toUpperCase()}</div>
                  <span className="user-name">{user.name?.split(' ')[0]}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="m6 9 6 6 6-6"/>
                  </svg>
                </button>
                {dropOpen && (
                  <div className="drop-menu">
                    <div className="drop-header">
                      <div className="drop-name">{user.name}</div>
                      <div className="drop-phone">{user.phone}</div>
                    </div>
                    <Link to="/orders" className="drop-item" onClick={() => setDropOpen(false)}>📦 Mere Orders</Link>
                    <Link to="/profile" className="drop-item" onClick={() => setDropOpen(false)}>👤 Profile</Link>
                    <Link to="/wishlist" className="drop-item" onClick={() => setDropOpen(false)}>❤️ Wishlist</Link>
                    <div className="drop-divider"/>
                    <button className="drop-item drop-logout" onClick={() => { logout(); setDropOpen(false); }}>🚪 Logout</button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
            )}

            <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
              <span/><span/><span/>
            </button>
          </div>
        </div>
      </div>

      {/* Category Bar */}
      <div className="category-bar">
        <div className="container">
          <div className="cat-list">
            {CATS.map(c => (
              <Link
                key={c.key}
                to={c.key ? `/shop?category=${c.key}` : '/shop'}
                className="cat-link"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="mobile-menu">
          <form onSubmit={handleSearch} style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="form-control" />
          </form>
          {CATS.map(c => (
            <Link key={c.key} to={c.key ? `/shop?category=${c.key}` : '/shop'} className="mob-link" onClick={() => setMenuOpen(false)}>{c.label}</Link>
          ))}
          {user ? (
            <>
              <Link to="/orders" className="mob-link" onClick={() => setMenuOpen(false)}>📦 Mere Orders</Link>
              <Link to="/profile" className="mob-link" onClick={() => setMenuOpen(false)}>👤 Profile</Link>
              <button className="mob-link" style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', color: '#ef9a9a', cursor: 'pointer' }} onClick={() => { logout(); setMenuOpen(false); }}>🚪 Logout</button>
            </>
          ) : (
            <Link to="/login" className="mob-link" onClick={() => setMenuOpen(false)}>🔐 Login / Register</Link>
          )}
        </div>
      )}
    </nav>
  );
}