import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';

const CATS = ['indoor','outdoor','medicinal','flowering','fruit','vegetable','succulents','bonsai','herb','seasonal'];

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: params.get('category') || '',
    search: params.get('search') || '',
    sort: 'createdAt',
    minPrice: '', maxPrice: '',
    page: 1,
  });

  useEffect(() => {
    setLoading(true);
    const q = Object.entries(filters).filter(([,v])=>v).map(([k,v])=>`${k}=${v}`).join('&');
    customerAPI.get(`/products?${q}&limit=12`).then(r => {
      setProducts(r.data.products); setTotal(r.data.total); setPages(r.data.pages);
    }).finally(() => setLoading(false));
  }, [filters]);

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val, page: 1 }));

  return (
    <div className="container page-wrap">
      <div style={{display:'flex',gap:'24px'}}>
        {/* Sidebar */}
        <aside style={{width:220,flexShrink:0}}>
          <div className="card" style={{padding:'20px'}}>
            <h3 style={{marginBottom:16,color:'#1a3a1f',fontSize:15}}>🔽 Filters</h3>
            <div style={{marginBottom:16}}>
              <label style={{fontSize:12,fontWeight:700,display:'block',marginBottom:8}}>CATEGORY</label>
              <div onClick={() => setFilter('category','')} style={{padding:'6px 10px',borderRadius:6,cursor:'pointer',background:!filters.category?'#2d6a35':'transparent',color:!filters.category?'#fff':'#333',fontSize:13,marginBottom:2}}>Sab</div>
              {CATS.map(c => (
                <div key={c} onClick={() => setFilter('category', c)} style={{padding:'6px 10px',borderRadius:6,cursor:'pointer',background:filters.category===c?'#2d6a35':'transparent',color:filters.category===c?'#fff':'#333',fontSize:13,marginBottom:2,textTransform:'capitalize'}}>{c}</div>
              ))}
            </div>
            <div style={{marginBottom:16}}>
              <label style={{fontSize:12,fontWeight:700,display:'block',marginBottom:8}}>PRICE RANGE</label>
              <input className="form-control" placeholder="Min ₹" type="number" value={filters.minPrice} onChange={e=>setFilter('minPrice',e.target.value)} style={{marginBottom:6}} />
              <input className="form-control" placeholder="Max ₹" type="number" value={filters.maxPrice} onChange={e=>setFilter('maxPrice',e.target.value)} />
            </div>
            <button className="btn btn-ghost btn-block btn-sm" onClick={() => setFilters({category:'',search:'',sort:'createdAt',minPrice:'',maxPrice:'',page:1})}>Reset</button>
          </div>
        </aside>

        {/* Main */}
        <div style={{flex:1}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16,flexWrap:'wrap',gap:8}}>
            <p style={{color:'#6a8a6c',fontSize:13}}>{total} plants mile</p>
            <select className="form-control" style={{width:'auto'}} value={filters.sort} onChange={e=>setFilter('sort',e.target.value)}>
              <option value="createdAt">Naye pehle</option>
              <option value="price_asc">Price: Kam se Zyada</option>
              <option value="price_desc">Price: Zyada se Kam</option>
              <option value="rating">Best Rating</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
          {loading ? <div className="spinner-wrap"><div className="spinner"/></div>
            : products.length === 0 ? <div className="empty-state"><div className="icon">🔍</div><h3>Koi poudha nahi mila</h3><p>Filters change karo</p></div>
            : <div className="products-grid">{products.map(p=><ProductCard key={p._id} product={p}/>)}</div>}
          {pages > 1 && (
            <div className="pagination">
              {Array.from({length:pages},(_,i)=>(
                <button key={i} className={`page-btn${filters.page===i+1?' active':''}`} onClick={()=>setFilters(f=>({...f,page:i+1}))}>{i+1}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
