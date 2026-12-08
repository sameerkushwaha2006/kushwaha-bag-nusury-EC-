import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';

export default function ShopPage() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    sort: searchParams.get('sort') || '',
    minPrice: '', maxPrice: '',
    search: searchParams.get('search') || '',
    featured: searchParams.get('featured') || '',
  });

  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      category: searchParams.get('category') || '',
      search: searchParams.get('search') || '',
      featured: searchParams.get('featured') || '',
      sort: searchParams.get('sort') || '',
    }));
    setPage(1);
  }, [searchParams.toString()]);

  useEffect(() => {
    const controller = new AbortController();
    const fetch = async () => {
      setLoading(true);
      setError(false);
      try {
        const p = new URLSearchParams();
        if (filters.category) p.set('category', filters.category);
        if (filters.search) p.set('search', filters.search);
        if (filters.sort) p.set('sort', filters.sort);
        if (filters.minPrice) p.set('minPrice', filters.minPrice);
        if (filters.maxPrice) p.set('maxPrice', filters.maxPrice);
        if (filters.featured) p.set('featured', filters.featured);
        p.set('page', page); p.set('limit', 12);
        const { data } = await customerAPI.get(`/products?${p}`, { signal: controller.signal });
        setProducts(data.products || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      } catch { if (!controller.signal.aborted) setError(true); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    };
    fetch();
    return () => controller.abort();
  }, [filters, page, retry]);

  const apply = (key, val) => { setFilters(prev => ({ ...prev, [key]: val })); setPage(1); };
  const clear = () => { setFilters({ category:'', sort:'', minPrice:'', maxPrice:'', search:'', featured:'' }); setPage(1); };

  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get('/categories', { signal: controller.signal }).then(({ data }) => setCategories(data.categories || [])).catch(() => {});
    return () => controller.abort();
  }, []);

  const categoryTitle = categories.find(category => category.slug === filters.category)?.name || filters.category;
  const categoryOrder = categories.filter(category => !category.parent).flatMap(root => [
    root, ...categories.filter(category => category.parent === root.slug),
  ]);

  const title = filters.search ? `"${filters.search}" results`
    : filters.category ? categoryTitle
    : filters.featured ? 'Featured Plants' : 'Sabhi Poudhe';

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <div className="container" style={{ padding: 'clamp(16px, 4vw, 28px) clamp(12px, 3vw, 24px)', maxWidth: 1200, margin: '0 auto' }}>

        {/* Header & Mobile Filter Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px, 6vw, 36px)', fontWeight: 700, textTransform: 'capitalize', color: 'var(--gold)', margin: 0 }}>
              {title}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4, fontWeight: 500 }}>{total} plants mile</p>
          </div>
          <button 
            id="filter-toggle" aria-expanded={sidebarOpen} aria-controls="shop-filters"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ 
              display: 'none', alignItems: 'center', gap: 8, padding: '10px 18px', 
              borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'all .2s',
              background: sidebarOpen ? 'linear-gradient(135deg,var(--gold),var(--gold-dark))' : 'var(--surface2)',
              color: sidebarOpen ? '#fff' : 'var(--text)',
              border: `1px solid ${sidebarOpen ? 'transparent' : 'var(--border)'}`
            }}
          >
            <span>{sidebarOpen ? '✕' : '⚙️'}</span> {sidebarOpen ? 'Band Karo' : 'Filters'}
          </button>
        </div>

        {/* Main Layout Wrap */}
        <div className="shop-layout" style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

          {/* SIDEBAR */}
          <aside className="shop-sidebar" id="shop-filters" style={{
            width: 240, flexShrink: 0,
            position: 'sticky', top: 90,
            transition: 'all 0.3s ease'
          }}>
            {/* Categories */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px 16px', marginBottom: 16, boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 16 }}>🗂️ Category</div>
              <button
                onClick={() => apply('category', '')}
                style={{
                  width: '100%', textAlign: 'left', background: !filters.category ? 'rgba(201,168,76,0.1)' : 'transparent',
                  border: `1px solid ${!filters.category ? 'rgba(201,168,76,0.4)' : 'transparent'}`,
                  borderRadius: 8, padding: '10px 12px', fontSize: 14, color: !filters.category ? 'var(--gold)' : 'var(--text)',
                  cursor: 'pointer', marginBottom: 6, fontWeight: 600, transition: 'all .2s', display: 'flex', alignItems: 'center', gap: 8
                }}>🌿 All Plants</button>
              {categoryOrder.map(({ slug: c, name, parent }) => (
                <button key={c} onClick={() => apply('category', c)} style={{
                  width: '100%', textAlign: 'left',
                  background: filters.category === c ? 'rgba(201,168,76,0.1)' : 'transparent',
                  border: `1px solid ${filters.category === c ? 'rgba(201,168,76,0.4)' : 'transparent'}`,
                  borderRadius: 8, padding: '10px 12px', fontSize: 14,
                  color: filters.category === c ? 'var(--gold)' : 'var(--text-muted)',
                  cursor: 'pointer', marginBottom: 4, fontWeight: 500, transition: 'all .2s',
                  textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: 8
                }}
                onMouseEnter={e => { if (filters.category !== c) e.currentTarget.style.background = 'var(--surface2)'; }}
                onMouseLeave={e => { if (filters.category !== c) e.currentTarget.style.background = 'transparent'; }}
                > {parent && <span aria-hidden="true">↳</span>} {name}</button>
              ))}
            </div>

            {/* Price */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px 16px', marginBottom: 16, boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 16 }}>💰 Price Range</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" min="0" aria-label="Minimum price" placeholder="Min ₹" value={filters.minPrice}
                  onChange={e => apply('minPrice', e.target.value)} className="form-control" style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
                <input type="number" min="0" aria-label="Maximum price" placeholder="Max ₹" value={filters.maxPrice}
                  onChange={e => apply('maxPrice', e.target.value)} className="form-control" style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
              </div>
            </div>

            <button className="btn btn-outline" onClick={clear} style={{ width: '100%', padding: '12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)', fontWeight: 600, cursor: 'pointer', transition: 'all .2s' }}>
              ✕ Clear Filters
            </button>
          </aside>

          {/* MAIN */}
          <div style={{ flex: 1, minWidth: 0, width: '100%' }}>
            {/* Sort bar */}
            <div className="sort-bar" style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)', padding: '14px 18px', marginBottom: 24,
              flexWrap: 'wrap', gap: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
            }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: 1 }}>
                {filters.category && <span className="gold-tag" style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--gold)', padding: '6px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600, border: '1px solid rgba(201,168,76,0.3)', textTransform: 'capitalize' }}>{categoryTitle}</span>}
                {filters.search && <span className="gold-tag" style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--gold)', padding: '6px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600, border: '1px solid rgba(201,168,76,0.3)' }}>🔍 "{filters.search}"</span>}
                {filters.featured && <span className="gold-tag" style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--gold)', padding: '6px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600, border: '1px solid rgba(201,168,76,0.3)' }}>⭐ Featured</span>}
                {!filters.category && !filters.search && !filters.featured && <span style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 500 }}>Sabhi Poudhe dikh rahe hain</span>}
              </div>
              
              <select className="form-control" value={filters.sort} onChange={e => apply('sort', e.target.value)}
                style={{ width: '100%', maxWidth: 200, padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontWeight: 500, cursor: 'pointer' }}>
                <option value="">Sort: Latest</option>
                <option value="popular">Most Popular</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>

            {loading ? (
              <div role="status" aria-label="Loading plants" className="spinner-wrap" style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}><div className="spinner" /></div>
            ) : error ? (
              <p role="alert">Plants could not load. <button className="btn btn-outline" onClick={() => setRetry(retry + 1)}>Try again</button></p>
            ) : products.length === 0 ? (
              <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                <div className="icon" style={{ fontSize: 60, marginBottom: 16 }}>🌿</div>
                <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, color: 'var(--gold)', marginBottom: 8 }}>Koi poudha nahi mila</h3>
                <p style={{ color: 'var(--text-muted)' }}>Filter change karo ya search dobara karo</p>
                <button className="btn btn-outline" style={{ marginTop: 20, padding: '10px 20px', borderRadius: 8, border: '1px solid var(--gold)', color: 'var(--gold)', background: 'transparent', fontWeight: 600, cursor: 'pointer' }} onClick={clear}>Clear Filters</button>
              </div>
            ) : (
              <>
                <div className="products-grid" style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                  gap: '16px'
                }}>
                  {products.map(p => <ProductCard key={p._id} product={p} />)}
                </div>
                
                {pages > 1 && (
                  <div className="pagination" style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8, marginTop: 40, marginBottom: 20 }}>
                    <button className="page-btn" style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.5 : 1, color: 'var(--text)' }} onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}>‹</button>
                    {Array.from({ length: pages }, (_, i) => i+1).map(p => (
                      <button key={p} className={`page-btn ${page===p?'active':''}`} style={{ padding: '8px 16px', borderRadius: 8, border: page === p ? 'none' : '1px solid var(--border)', background: page === p ? 'var(--gold)' : 'var(--surface)', color: page === p ? '#fff' : 'var(--text)', fontWeight: 600, cursor: 'pointer' }} onClick={() => setPage(p)}>{p}</button>
                    ))}
                    <button className="page-btn" style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', cursor: page === pages ? 'not-allowed' : 'pointer', opacity: page === pages ? 0.5 : 1, color: 'var(--text)' }} onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages}>›</button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        /* Desktop Grid Upgrades */
        @media(min-width: 600px) {
          .products-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)) !important; gap: 24px !important; }
        }

        /* Mobile Responsiveness */
        @media(max-width: 768px) {
          #filter-toggle { display: flex !important; }
          .shop-layout { flex-direction: column !important; }
          .shop-sidebar { position: static !important; width: 100% !important; display: ${sidebarOpen ? 'block' : 'none'} !important; margin-bottom: 8px; }
          .sort-bar { flex-direction: column; align-items: stretch !important; gap: 16px !important; }
          .sort-bar select { max-width: 100% !important; }
        }
      `}</style>
    </div>
  );
}