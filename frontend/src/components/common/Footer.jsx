import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer style={{
      background: 'linear-gradient(180deg, var(--bg2) 0%, #060e07 100%)',
      borderTop: '1px solid rgba(201,168,76,0.15)',
      marginTop: 60,
    }}>
      {/* Main Footer */}
      <div className="container" style={{ padding: '56px 24px 40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 40, marginBottom: 40 }}>

          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <span style={{ fontSize: 32 }}>🌿</span>
              <div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: '#f0ede6' }}>Kushwaha Baag</div>
                <div style={{ fontSize: 10, color: '#c9a84c', letterSpacing: 2, textTransform: 'uppercase' }}>Premium Nursury</div>
              </div>
            </div>
            <p style={{ fontSize: 13, color: '#5a7060', lineHeight: 1.8, marginBottom: 20 }}>
              Ghazipur, Uttar Pradesh ki sabse badi aur trusted nursury. Fresh plants, expert care, aur best prices — seedha aapke ghar tak.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              {['📍 Aalampatti, Ghazipur', '🌱 Since 2020'].map(t => (
                <span key={t} className="gold-tag" style={{ fontSize: 10 }}>{t}</span>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 style={{ fontSize: 11, fontWeight: 700, color: '#c9a84c', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 20 }}>Quick Links</h4>
            {[['/', 'Home'], ['/shop', 'Shop'], ['/orders', 'My Orders'], ['/wishlist', 'Wishlist'], ['/profile', 'Profile']].map(([to, label]) => (
              <Link key={to} to={to} style={{ display: 'block', color: '#8a9e8c', fontSize: 13, marginBottom: 10, textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={e => e.target.style.color = '#c9a84c'}
                onMouseLeave={e => e.target.style.color = '#8a9e8c'}>
                {label}
              </Link>
            ))}
          </div>

          {/* Categories */}
          <div>
            <h4 style={{ fontSize: 11, fontWeight: 700, color: '#c9a84c', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 20 }}>Categories</h4>
            {['Indoor', 'Outdoor', 'Medicinal', 'Flowering', 'Fruit', 'Succulents'].map(c => (
              <Link key={c} to={`/shop?category=${c.toLowerCase()}`} style={{ display: 'block', color: '#8a9e8c', fontSize: 13, marginBottom: 10, textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={e => e.target.style.color = '#c9a84c'}
                onMouseLeave={e => e.target.style.color = '#8a9e8c'}>
                {c}
              </Link>
            ))}
          </div>

          {/* Portal */}
          <div>
            <h4 style={{ fontSize: 11, fontWeight: 700, color: '#c9a84c', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 20 }}>Portal Login</h4>
            {[['/staff/login', '👷 Staff Login'], ['/manager/login', '👨‍💼 Manager Login']].map(([to, label]) => (
              <Link key={to} to={to} style={{ display: 'block', color: '#8a9e8c', fontSize: 13, marginBottom: 10, textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={e => e.target.style.color = '#c9a84c'}
                onMouseLeave={e => e.target.style.color = '#8a9e8c'}>
                {label}
              </Link>
            ))}
            <div style={{ marginTop: 20, padding: '14px', background: 'rgba(201,168,76,0.06)', border: '1px solid var(--border)', borderRadius: 10 }}>
              <div style={{ fontSize: 11, color: '#5a7060', marginBottom: 4 }}>🚚 Free Delivery</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#c9a84c' }}>₹500 se upar</div>
            </div>
          </div>

        </div>

        {/* Gold Line */}
        <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(201,168,76,0.3), transparent)', marginBottom: 24 }} />

        {/* Bottom */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <p style={{ fontSize: 12, color: '#3a5040' }}>© 2025 Kushwaha Baag Nursury. All rights reserved.</p>
          <p style={{ fontSize: 12, color: '#3a5040' }}>Made with 🌿 in Ghazipur, UP</p>
        </div>
      </div>
    </footer>
  );
}