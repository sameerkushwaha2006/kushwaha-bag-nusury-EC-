import { Link } from 'react-router-dom';
export default function Footer() {
  return (
    <footer style={{background:'#1a3a1f',color:'rgba(255,255,255,.8)',padding:'40px 20px 20px',marginTop:'60px'}}>
      <div className="container" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:'30px',marginBottom:'30px'}}>
        <div>
          <h3 style={{color:'#e8b84b',marginBottom:'10px'}}>🌿 Kushwaha Baag Nursury</h3>
          <p style={{fontSize:'13px',lineHeight:'1.8'}}>Aalampatti, Ghazipur, Uttar Pradesh<br/>Fresh plants, healthy greenery 🌱</p>
        </div>
        <div>
          <h4 style={{color:'#fff',marginBottom:'10px',fontSize:'14px'}}>Quick Links</h4>
          {[['/',  'Home'], ['/shop','Shop'], ['/orders','My Orders'], ['/wishlist','Wishlist']].map(([to,label]) => (
            <div key={to}><Link to={to} style={{color:'rgba(255,255,255,.7)',fontSize:'13px',display:'block',padding:'3px 0'}}>{label}</Link></div>
          ))}
        </div>
        <div>
          <h4 style={{color:'#fff',marginBottom:'10px',fontSize:'14px'}}>Categories</h4>
          {['Indoor','Outdoor','Medicinal','Flowering','Fruit'].map(c => (
            <div key={c}><Link to={`/shop?category=${c.toLowerCase()}`} style={{color:'rgba(255,255,255,.7)',fontSize:'13px',display:'block',padding:'3px 0'}}>{c}</Link></div>
          ))}
        </div>
        <div>
          <h4 style={{color:'#fff',marginBottom:'10px',fontSize:'14px'}}>Portal Login</h4>
          <Link to="/staff/login" style={{color:'rgba(255,255,255,.7)',fontSize:'13px',display:'block',padding:'3px 0'}}>Staff Login</Link>
          <Link to="/manager/login" style={{color:'rgba(255,255,255,.7)',fontSize:'13px',display:'block',padding:'3px 0'}}>Manager Login</Link>
        </div>
      </div>
      <div style={{borderTop:'1px solid rgba(255,255,255,.1)',paddingTop:'16px',textAlign:'center',fontSize:'12px',color:'rgba(255,255,255,.5)'}}>
        © 2025 Kushwaha Baag Nursury. All rights reserved.
      </div>
    </footer>
  );
}
