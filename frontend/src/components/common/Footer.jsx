import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer style={{
      background: 'linear-gradient(180deg, var(--bg2, #0a140d) 0%, #060e07 100%)',
      borderTop: '1px solid rgba(201,168,76,0.15)',
      marginTop: 60,
    }}>
      {/* Main Footer */}
      <div className="container" style={{ padding: '60px 24px 30px', maxWidth: 1200, margin: '0 auto' }}>
        <div className="footer-grid">

          {/* Brand Info */}
          <div className="footer-brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <span style={{ fontSize: 36, filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.2))' }}>🌿</span>
              <div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 700, color: '#f0ede6', lineHeight: 1.1 }}>Kushwaha Baag</div>
                <div style={{ fontSize: 11, color: '#c9a84c', letterSpacing: 3, textTransform: 'uppercase', fontWeight: 600, marginTop: 4 }}>Premium Nursery</div>
              </div>
            </div>
            <p style={{ fontSize: 14, color: '#8a9e8c', lineHeight: 1.8, marginBottom: 24, paddingRight: '10%' }}>
              Ghazipur, Uttar Pradesh ki sabse badi aur trusted nursery. Fresh plants, expert care, aur best prices — seedha aapke ghar tak.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {['📍 Aalampatti, Ghazipur', '🌱 Since 2020'].map(t => (
                <span key={t} className="gold-tag" style={{ 
                  fontSize: 11, background: 'rgba(201,168,76,0.1)', color: '#c9a84c', 
                  padding: '6px 14px', borderRadius: 50, border: '1px solid rgba(201,168,76,0.2)', fontWeight: 600 
                }}>{t}</span>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="footer-heading">Quick Links</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[['/', 'Home'], ['/shop', 'Shop'], ['/orders', 'My Orders'], ['/wishlist', 'Wishlist'], ['/profile', 'Profile'], ['/support', 'Support']].map(([to, label]) => (
                <Link key={to} to={to} className="footer-link">
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="footer-heading">Categories</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {['Indoor', 'Outdoor', 'Medicinal', 'Flowering', 'Fruit', 'Succulents'].map(c => (
                <Link key={c} to={`/shop?category=${c.toLowerCase()}`} className="footer-link">
                  {c}
                </Link>
              ))}
            </div>
          </div>

          {/* Portal */}
          <div className="footer-portal">
            <h4 className="footer-heading">Portal Login</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[['/staff/login', '👷 Staff Login'], ['/manager/login', '👨‍💼 Manager Login']].map(([to, label]) => (
                <Link key={to} to={to} className="footer-link">
                  {label}
                </Link>
              ))}
            </div>
            
            {/* Delivery Banner */}
            <div style={{ 
              marginTop: 24, padding: '16px', background: 'rgba(201,168,76,0.05)', 
              border: '1px solid rgba(201,168,76,0.15)', borderRadius: 12,
              display: 'inline-block', width: '100%'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>🚚</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#c9a84c', marginBottom: 2 }}>Free Delivery</div>
                  <div style={{ fontSize: 12, color: '#8a9e8c' }}>₹500 se upar ke order par</div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Gold Line */}
        <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(201,168,76,0.2), transparent)', margin: '40px 0 24px' }} />

        {/* Bottom */}
        <div className="footer-bottom">
          <p>© 2025 Kushwaha Baag Nursery. All rights reserved.</p>
          <p>Made with 🌿 in Ghazipur, UP</p>
        </div>
      </div>

      {/* Internal CSS for Responsiveness and Hover Effects */}
      <style>{`
        /* Desktop Grid */
        .footer-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 40px;
        }
        
        /* Typography Utilities */
        .footer-heading {
          font-size: 12px;
          font-weight: 800;
          color: #c9a84c;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-bottom: 24px;
          font-family: 'DM Sans', sans-serif;
        }
        
        /* Clean CSS Hover Links */
        .footer-link {
          color: #8a9e8c;
          font-size: 14px;
          text-decoration: none;
          transition: all 0.2s ease;
          display: inline-block;
          font-weight: 500;
        }
        .footer-link:hover {
          color: #c9a84c;
          transform: translateX(4px);
        }
        
        /* Bottom Bar */
        .footer-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }
        .footer-bottom p {
          font-size: 13px;
          color: #5a7060;
          margin: 0;
        }

        /* Tablet Responsiveness */
        @media(max-width: 992px) {
          .footer-grid {
            grid-template-columns: 1fr 1fr;
            row-gap: 48px;
          }
          .footer-brand {
            grid-column: span 2;
          }
        }

        /* Mobile Responsiveness */
        @media(max-width: 600px) {
          .footer-grid {
            grid-template-columns: 1fr 1fr;
            row-gap: 40px;
            column-gap: 20px;
          }
          .footer-brand, .footer-portal {
            grid-column: span 2;
          }
          .footer-brand p {
            padding-right: 0;
          }
          .footer-bottom {
            flex-direction: column;
            text-align: center;
            justify-content: center;
          }
        }
      `}</style>
    </footer>
  );
}