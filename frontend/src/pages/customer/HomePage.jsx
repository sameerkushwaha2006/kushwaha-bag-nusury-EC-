import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';

const CATS = [
  { key:'indoor', label:'Indoor Plants', icon:'🪴' },
  { key:'outdoor', label:'Outdoor Plants', icon:'🌳' },
  { key:'medicinal', label:'Medicinal', icon:'🌿' },
  { key:'flowering', label:'Flowering', icon:'🌸' },
  { key:'fruit', label:'Fruit Trees', icon:'🍋' },
  { key:'vegetable', label:'Vegetables', icon:'🥬' },
  { key:'succulents', label:'Succulents', icon:'🌵' },
  { key:'bonsai', label:'Bonsai', icon:'🎋' },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [newest, setNewest] = useState([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    customerAPI.get('/products?featured=true&limit=8').then(r => setFeatured(r.data.products));
    customerAPI.get('/products?limit=8&sort=createdAt').then(r => setNewest(r.data.products));
  }, []);

  const handleSearch = e => { e.preventDefault(); if (search.trim()) navigate(`/shop?search=${encodeURIComponent(search.trim())}`); };

  return (
    <div>
      {/* Hero */}
      <div style={{background:'linear-gradient(135deg,#1a3a1f,#2d6a35)',color:'#fff',padding:'60px 20px',textAlign:'center'}}>
        <h1 style={{fontSize:'clamp(28px,5vw,52px)',fontWeight:800,marginBottom:12}}>🌿 Kushwaha Baag Nursury</h1>
        <p style={{fontSize:'clamp(14px,2vw,18px)',opacity:.85,marginBottom:30}}>Ghazipur ki sabse badi nursury — fresh plants, best prices</p>
        <form onSubmit={handleSearch} style={{display:'flex',maxWidth:500,margin:'0 auto',borderRadius:50,overflow:'hidden',boxShadow:'0 4px 20px rgba(0,0,0,.2)'}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Poudha dhoondho..." style={{flex:1,padding:'14px 20px',border:'none',outline:'none',fontSize:15}} />
          <button type="submit" style={{background:'#e8b84b',border:'none',padding:'14px 24px',fontWeight:700,fontSize:15,cursor:'pointer',color:'#1a3a1f'}}>Search</button>
        </form>
      </div>

      {/* Free delivery banner */}
      <div style={{background:'#e8b84b',textAlign:'center',padding:'10px',fontWeight:700,fontSize:14,color:'#1a3a1f'}}>
        🚚 ₹500 se upar free delivery! | COD available
      </div>

      <div className="container page-wrap">
        {/* Categories */}
        <div className="section-hdr"><div><div className="section-title">Categories</div><div className="section-sub">Apni pasand ka poudha chuno</div></div><Link to="/shop" className="btn btn-outline btn-sm">Sab dekho</Link></div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:14,marginBottom:40}}>
          {CATS.map(c => (
            <Link to={`/shop?category=${c.key}`} key={c.key} style={{background:'#fff',borderRadius:12,padding:'20px 10px',textAlign:'center',boxShadow:'0 2px 8px rgba(30,80,30,.07)',textDecoration:'none',color:'#1a2e1c',transition:'transform .2s'}}
              onMouseEnter={e=>e.currentTarget.style.transform='translateY(-3px)'}
              onMouseLeave={e=>e.currentTarget.style.transform='none'}>
              <div style={{fontSize:32,marginBottom:6}}>{c.icon}</div>
              <div style={{fontSize:12,fontWeight:600}}>{c.label}</div>
            </Link>
          ))}
        </div>

        {/* Featured */}
        {featured.length > 0 && <>
          <div className="section-hdr"><div><div className="section-title">⭐ Featured Plants</div><div className="section-sub">Hamare khaas poudhe</div></div><Link to="/shop?featured=true" className="btn btn-outline btn-sm">Sab dekho</Link></div>
          <div className="products-grid" style={{marginBottom:40}}>{featured.map(p => <ProductCard key={p._id} product={p} />)}</div>
        </>}

        {/* New Arrivals */}
        {newest.length > 0 && <>
          <div className="section-hdr"><div><div className="section-title">🆕 Naye Poudhe</div><div className="section-sub">Haal hi mein aaye</div></div><Link to="/shop" className="btn btn-outline btn-sm">Sab dekho</Link></div>
          <div className="products-grid" style={{marginBottom:40}}>{newest.map(p => <ProductCard key={p._id} product={p} />)}</div>
        </>}

        {/* Why Us */}
        <div style={{background:'linear-gradient(135deg,#e8f5e9,#f0f7f0)',borderRadius:16,padding:'32px',textAlign:'center',marginTop:20}}>
          <h2 style={{marginBottom:24,color:'#1a3a1f'}}>Kyun Choose Karein Humein? 🌱</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:20}}>
            {[['🌿','Fresh Plants','Seedha nursury se, fresh guarantee'],['🚚','Free Delivery','₹500 se upar free delivery'],['💯','Best Quality','Expert care mein ugaye gaye'],['📞','Support','24/7 pooja aur care tips']].map(([icon,title,desc])=>(
              <div key={title}>
                <div style={{fontSize:32,marginBottom:8}}>{icon}</div>
                <h4 style={{marginBottom:4}}>{title}</h4>
                <p style={{fontSize:12,color:'#6a8a6c'}}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
