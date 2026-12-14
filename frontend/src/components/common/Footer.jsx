import { Link } from 'react-router-dom';

const links = [
  ['Explore', [['/shop', 'Shop plants'], ['/identify-plant', 'Identify a plant'], ['/shop?featured=true', 'Featured plants'], ['/privacy', 'Privacy']]],
  ['Account', [['/orders', 'My orders'], ['/wishlist', 'Wishlist'], ['/profile', 'Profile']]],
  ['Nursery team', [['/staff/login', 'Staff login'], ['/manager/login', 'Manager login']]]
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer-grid">
          <div>
            <h2>Kushwaha Baag</h2>
            <p>Aalampatti, Ghazipur, Uttar Pradesh</p>
          </div>
          {links.map(([title, items]) => (
            <section key={title}>
              <h3>{title}</h3>
              <ul>{items.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
            </section>
          ))}
        </div>
        <p className="site-footer-tail">© {new Date().getFullYear()} Kushwaha Baag Nursery</p>
      </div>
    </footer>
  );
}
