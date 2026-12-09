import { Link } from 'react-router-dom';
import './Footer.css';

const footerGroups = [
  {
    title: 'Shop',
    links: [
      ['/shop', 'All plants'],
      ['/shop?category=indoor', 'Indoor plants'],
      ['/shop?category=outdoor', 'Outdoor plants'],
      ['/shop?category=flowering', 'Flowering plants'],
      ['/shop?category=medicinal', 'Medicinal plants'],
      ['/shop?category=fruit', 'Fruit plants'],
      ['/shop?category=succulents', 'Succulents'],
    ],
  },
  {
    title: 'Garden services',
    links: [
      ['/bookings', 'Book a Mali'],
      ['/consultations', 'Plant Doctor'],
      ['/garden-projects', 'Garden development'],
    ],
  },
  {
    title: 'Customer account',
    links: [
      ['/orders', 'My orders'],
      ['/wishlist', 'Wishlist'],
      ['/profile', 'Profile'],
      ['/support', 'Get support'],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer-main">
          <div className="site-footer-brand">
            <Link to="/" className="site-footer-wordmark">Kushwaha Baag Nursery</Link>
            <p>Plants and garden care in Ghazipur.</p>
            <address>Aalampatti, Ghazipur, Uttar Pradesh</address>
          </div>
          {footerGroups.map(({ title, links }) => (
            <nav aria-label={title} key={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <div className="site-footer-bottom">
          <p>© {new Date().getFullYear()} Kushwaha Baag Nursery</p>
          <nav aria-label="Employee portals">
            <Link to="/staff/login">Staff login</Link>
            <Link to="/manager/login">Manager login</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
