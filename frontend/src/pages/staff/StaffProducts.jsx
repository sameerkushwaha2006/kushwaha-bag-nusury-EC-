import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { staffAPI } from '../../services/api';
import { useStaffAuth } from '../../context/AuthContexts';

// ---- DASHBOARD ----
export function StaffDashboard() {
  const { staff } = useStaffAuth();
  const [stats, setStats] = useState({});
  useEffect(() => {
    if (staff?.permissions?.manageOrders) staffAPI.get('/orders/all?limit=5').then(r => setStats(s => ({ ...s, recentOrders: r.data.orders, pendingOrders: r.data.orders?.filter(o => o.orderStatus === 'placed').length })));
    if (staff?.permissions?.manageStock) staffAPI.get('/products/staff/all?stockAlert=low&limit=5').then(r => setStats(s => ({ ...s, lowStock: r.data.products })));
  }, [staff]);

  return (
    <div>
      <h2 style={{ marginBottom: 4, color: '#1a3a1f' }}>Namaste, {staff?.name}! 👷</h2>
      <p style={{ color: '#6a8a6c', marginBottom: 24, fontSize: 13 }}>Aaj ka kaam shuru karo</p>
      {/* Permissions */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        {Object.entries(staff?.permissions || {}).map(([k, v]) => (
          <span key={k} style={{ padding: '4px 12px', borderRadius: 50, fontSize: 12, fontWeight: 600, background: v ? '#e8f5e9' : '#ffebee', color: v ? '#2d6a35' : '#999' }}>
            {v ? '✓' : '✗'} {k.replace('manage', '')}
          </span>
        ))}
      </div>
      {/* Quick Links */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 14, marginBottom: 28 }}>
        {staff?.permissions?.manageProducts && <Link to="/staff/products" className="card" style={{ padding: '20px', textAlign: 'center', textDecoration: 'none', color: '#1a2e1c' }}><div style={{ fontSize: 32, marginBottom: 8 }}>🪴</div><div style={{ fontWeight: 700 }}>Products</div><div style={{ fontSize: 12, color: '#6a8a6c' }}>Add/Edit plants</div></Link>}
        {staff?.permissions?.manageOrders && <Link to="/staff/orders" className="card" style={{ padding: '20px', textAlign: 'center', textDecoration: 'none', color: '#1a2e1c' }}><div style={{ fontSize: 32, marginBottom: 8 }}>📦</div><div style={{ fontWeight: 700 }}>Orders</div>{stats.pendingOrders > 0 && <div style={{ fontSize: 12, color: '#e65100' }}>{stats.pendingOrders} pending</div>}</Link>}
        {staff?.permissions?.manageStock && <Link to="/staff/stock" className="card" style={{ padding: '20px', textAlign: 'center', textDecoration: 'none', color: '#1a2e1c' }}><div style={{ fontSize: 32, marginBottom: 8 }}>📉</div><div style={{ fontWeight: 700 }}>Stock</div>{stats.lowStock?.length > 0 && <div style={{ fontSize: 12, color: '#e65100' }}>{stats.lowStock.length} low</div>}</Link>}
        {staff?.permissions?.manageCoupons && <Link to="/staff/coupons" className="card" style={{ padding: '20px', textAlign: 'center', textDecoration: 'none', color: '#1a2e1c' }}><div style={{ fontSize: 32, marginBottom: 8 }}>🎁</div><div style={{ fontWeight: 700 }}>Coupons</div></Link>}
      </div>
      {stats.recentOrders?.length > 0 && (
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>Recent Orders</h3>
          <div className="table-wrap">
            <table><thead><tr><th>Order #</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>{stats.recentOrders.map(o => (<tr key={o._id}><td><strong>{o.orderNumber}</strong></td><td>{o.items.length} items</td><td>₹{o.totalAmount}</td><td><span className={`status-badge status-${o.orderStatus}`}>{o.orderStatus}</span></td></tr>))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- PRODUCTS LIST ----
export function StaffProducts() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    staffAPI.get(`/products/staff/all?search=${search}&limit=50`).then(r => setProducts(r.data.products)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const toggleActive = async (id, val) => {
    await staffAPI.put(`/products/${id}`, { isActive: val });
    load();
  };
  const del = async (id) => {
    if (!window.confirm('Delete karna chahte ho?')) return;
    await staffAPI.delete(`/products/${id}`);
    load();
  };

  return (
    <div>
      <div className="section-hdr">
        <div><div className="section-title">🪴 Products</div></div>
        <Link to="/staff/add-product" className="btn btn-primary">+ Naya Poudha</Link>
      </div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <input className="form-control" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
        <button className="btn btn-primary" onClick={load}>Search</button>
      </div>
      {loading ? <div className="spinner-wrap"><div className="spinner" /></div> : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Photo</th><th>Naam</th><th>Category</th><th>Price</th><th>Stock</th><th>Active</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p._id}>
                    <td><img src={p.images?.[0] || ''} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', background: '#e8f5e9' }} /></td>
                    <td><div style={{ fontWeight: 600 }}>{p.name}</div>{p.nameHindi && <div style={{ fontSize: 11, color: '#6a8a6c' }}>{p.nameHindi}</div>}</td>
                    <td style={{ textTransform: 'capitalize' }}>{p.category}</td>
                    <td><div style={{ fontWeight: 700 }}>₹{p.discountPrice > 0 ? p.discountPrice : p.price}</div>{p.discountPrice > 0 && <div style={{ fontSize: 11, textDecoration: 'line-through', color: '#999' }}>₹{p.price}</div>}</td>
                    <td><span style={{ color: p.stock === 0 ? '#e53935' : p.stock <= p.stockThreshold ? '#e65100' : '#2d6a35', fontWeight: 700 }}>{p.stock}</span></td>
                    <td><button onClick={() => toggleActive(p._id, !p.isActive)} style={{ background: p.isActive ? '#e8f5e9' : '#ffebee', color: p.isActive ? '#2d6a35' : '#e53935', border: 'none', borderRadius: 50, padding: '4px 12px', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>{p.isActive ? 'Active' : 'Inactive'}</button></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/staff/edit-product/${p._id}`)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => del(p._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- ADD / EDIT PRODUCT ----
const CATS = ['indoor','outdoor','medicinal','seasonal','flowering','fruit','vegetable','succulents','bonsai','herb'];
const EMPTY = { name:'',nameHindi:'',category:'indoor',description:'',price:'',discountPrice:'',stock:'',stockThreshold:'10',tags:'',badge:'',isFeatured:false,isActive:true,careTips:{sunlight:'',water:'',soil:'',fertilizer:''},specifications:{height:'',potSize:'',difficulty:'Easy'} };

export function AddEditProductPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isEdit) staffAPI.get(`/products/staff/all`).then(r => {
      const p = r.data.products.find(x => x._id === id);
      if (p) { setForm({ ...EMPTY, ...p, careTips: { ...EMPTY.careTips, ...(p.careTips||{}) }, specifications: { ...EMPTY.specifications, ...(p.specifications||{}) }, tags: p.tags?.join(', ')||'', discountPrice: p.discountPrice||'' }); setExistingImages(p.images||[]); }
    });
  }, [id]);

  const handle = e => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };
  const handleCare = e => setForm(f => ({ ...f, careTips: { ...f.careTips, [e.target.name]: e.target.value } }));
  const handleSpec = e => setForm(f => ({ ...f, specifications: { ...f.specifications, [e.target.name]: e.target.value } }));

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const fd = new FormData();
      const fields = ['name','nameHindi','category','description','price','discountPrice','stock','stockThreshold','tags','badge','isFeatured','isActive'];
      fields.forEach(k => fd.append(k, form[k]));
      fd.append('careTips', JSON.stringify(form.careTips));
      fd.append('specifications', JSON.stringify(form.specifications));
      files.forEach(f => fd.append('images', f));
      if (isEdit) await staffAPI.put(`/products/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      else await staffAPI.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/staff/products');
    } catch (err) { setError(err.response?.data?.message || 'Error aaya'); setLoading(false); }
  };

  return (
    <div>
      <h2 style={{ marginBottom: 24, color: '#1a3a1f' }}>{isEdit ? '✏️ Product Edit karo' : '➕ Naya Poudha Add karo'}</h2>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={submit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Basic */}
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ marginBottom: 14, fontSize: 15 }}>Basic Info</h3>
            <div className="form-group"><label>Naam (English) *</label><input className="form-control" name="name" value={form.name} onChange={handle} required /></div>
            <div className="form-group"><label>Naam (Hindi)</label><input className="form-control" name="nameHindi" value={form.nameHindi} onChange={handle} placeholder="हिंदी में" /></div>
            <div className="form-group"><label>Category *</label><select className="form-control" name="category" value={form.category} onChange={handle}>{CATS.map(c => <option key={c} value={c} style={{textTransform:'capitalize'}}>{c}</option>)}</select></div>
            <div className="form-group"><label>Description</label><textarea className="form-control" name="description" value={form.description} onChange={handle} rows={3} /></div>
            <div className="form-group"><label>Tags (comma separated)</label><input className="form-control" name="tags" value={form.tags} onChange={handle} placeholder="indoor, easy care, air purifying" /></div>
            <div className="form-group"><label>Badge</label><select className="form-control" name="badge" value={form.badge} onChange={handle}><option value="">Koi nahi</option>{['new','bestseller','offer','limited','trending'].map(b=><option key={b} value={b}>{b}</option>)}</select></div>
            <div style={{ display: 'flex', gap: 16 }}>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={handle} />Featured</label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" name="isActive" checked={form.isActive} onChange={handle} />Active</label>
            </div>
          </div>

          <div>
            {/* Pricing + Stock */}
            <div className="card" style={{ padding: '20px', marginBottom: 16 }}>
              <h3 style={{ marginBottom: 14, fontSize: 15 }}>Price & Stock</h3>
              <div className="form-row">
                <div className="form-group"><label>Price (₹) *</label><input className="form-control" name="price" type="number" value={form.price} onChange={handle} required /></div>
                <div className="form-group"><label>Discount Price (₹)</label><input className="form-control" name="discountPrice" type="number" value={form.discountPrice} onChange={handle} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Stock *</label><input className="form-control" name="stock" type="number" value={form.stock} onChange={handle} required /></div>
                <div className="form-group"><label>Low Stock Limit</label><input className="form-control" name="stockThreshold" type="number" value={form.stockThreshold} onChange={handle} /></div>
              </div>
            </div>
            {/* Images */}
            <div className="card" style={{ padding: '20px', marginBottom: 16 }}>
              <h3 style={{ marginBottom: 14, fontSize: 15 }}>Photos Upload</h3>
              {existingImages.length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  {existingImages.map((img, i) => <img key={i} src={img} alt="" style={{ width: 70, height: 70, borderRadius: 8, objectFit: 'cover' }} />)}
                </div>
              )}
              <input type="file" accept="image/*" multiple onChange={e => setFiles(Array.from(e.target.files))} className="form-control" />
              <p style={{ fontSize: 11, color: '#6a8a6c', marginTop: 4 }}>Max 5 photos (JPG/PNG/WebP)</p>
            </div>
            {/* Specs */}
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ marginBottom: 14, fontSize: 15 }}>Specifications</h3>
              <div className="form-group"><label>Height</label><input className="form-control" name="height" value={form.specifications.height} onChange={handleSpec} placeholder="30-40 cm" /></div>
              <div className="form-group"><label>Pot Size</label><input className="form-control" name="potSize" value={form.specifications.potSize} onChange={handleSpec} placeholder="6 inch" /></div>
              <div className="form-group"><label>Difficulty</label><select className="form-control" name="difficulty" value={form.specifications.difficulty} onChange={handleSpec}><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
            </div>
          </div>
        </div>

        {/* Care Tips */}
        <div className="card" style={{ padding: '20px', marginTop: 20 }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>🌱 Care Tips</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 12 }}>
            {['sunlight','water','soil','fertilizer'].map(k => (
              <div className="form-group" key={k}><label style={{textTransform:'capitalize'}}>{k}</label><input className="form-control" name={k} value={form.careTips[k]} onChange={handleCare} placeholder={k + ' tips...'} /></div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>{loading ? 'Save ho raha hai...' : isEdit ? 'Update karo' : 'Add karo'}</button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={() => navigate('/staff/products')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
