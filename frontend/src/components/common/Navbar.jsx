import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../../context/AuthContexts';
import { useCart } from '../../context/CartContext';
import './Navbar.css';

const CATS = ['indoor','outdoor','medicinal','flowering','fruit','vegetable','succulents','bonsai','herb','seasonal'];

export default function Navbar() {
  const { user, logout } = useCustomerAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) { navigate(`/shop?search=${encodeURIComponent(search.trim())}`); setSearch(''); }
  };

  return (
    <nav className="navbar">
      <div className="nav-top">
        <Link to="/" className="nav-logo">🌿 Kushwaha Baag</Link>
        <form className="nav-search" onSubmit={handleSearch}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Poudha search karo..." />
          <button type="submit">🔍</button>
        </form>
        <div className="nav-actions">
          <Link to="/wishlist" className="nav-icon" title="Wishlist">❤️</Link>
          <Link to="/cart" className="nav-icon cart-icon">
            🛒 {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>
          {user ? (
            <div className="user-menu" onMouseEnter={() => setDropOpen(true)} onMouseLeave={() => setDropOpen(false)}>
              <span className="nav-user">👤 {user.name.split(' ')[0]}</span>
              {dropOpen && (
                <div className="user-dropdown">
                  <Link to="/orders">My Orders</Link>
                  <Link to="/profile">Profile</Link>
                  <Link to="/wishlist">Wishlist</Link>
                  <hr />
                  <button onClick={logout}>Logout</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
          )}
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        </div>
      </div>
      <div className={`nav-cats ${menuOpen ? 'open' : ''}`}>
        <Link to="/shop" className="nav-cat-link" onClick={() => setMenuOpen(false)}>Sab Plants</Link>
        {CATS.map(c => (
          <Link key={c} to={`/shop?category=${c}`} className="nav-cat-link" onClick={() => setMenuOpen(false)} style={{textTransform:'capitalize'}}>{c}</Link>
        ))}
      </div>
    </nav>
  );
}
