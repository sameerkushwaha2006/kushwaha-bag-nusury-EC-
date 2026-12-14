import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStaffAuth } from '../../context/AuthContexts';
import { staffAPI } from '../../services/api';

const CATS = ['indoor','outdoor','medicinal','seasonal','flowering','fruit','vegetable','succulents','bonsai','herb'];
const EMPTY = { name:'',nameHindi:'',category:'indoor',description:'',price:'',discountPrice:'',stock:'',stockThreshold:'10',tags:'',badge:'',isFeatured:false,isActive:true,careTips:{sunlight:'',water:'',soil:'',fertilizer:''},specifications:{height:'',potSize:'',difficulty:'Easy'} };

// ─────────────────────────────────────
// PRODUCTS LIST
// ─────────────────────────────────────
export function StaffProducts() {
  const { staff } = useStaffAuth();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    staffAPI.get(`/products/staff/all?search=${search}&limit=50`).then(r => setProducts(r.data.products || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const toggleActive = async (id, val) => {
    await staffAPI.put(`/products/${id}`, { isActive: val }); load();
  };

  const del = async id => {
    if (!window.confirm('Delete karna chahte ho?')) return;
    await staffAPI.delete(`/products/${id}`); load();
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header-flex">
        <div>
          <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 32, fontWeight: 700, marginBottom: 4 }}>🪴 Products</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{products.length} plants</p>
        </div>
        <Link to="/staff/add-product" className="btn btn-primary" style={{ padding: '10px 20px', borderRadius: 8, fontWeight: 600 }}>
          ➕ Naya Poudha Add karo
        </Link>
      </div>

      {/* Search */}
      <div className="search-bar-flex">
        <input className="form-control" placeholder="🔍 Plant ka naam search karo..." value={search} onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && load()} />
        <button className="btn btn-primary" onClick={load} style={{ padding: '0 24px', borderRadius: 8, fontWeight: 600 }}>Search</button>
      </div>

      {loading ? <div className="spinner-wrap" style={{ padding: '60px 0' }}><div className="spinner" /></div> : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
          <div className="table-responsive">
            <table>
              <thead><tr><th>Photo</th><th>Naam</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p._id} style={{ transition: 'background 0.2s' }}>
                    <td>
                      <div style={{ width: 56, height: 56, borderRadius: 10, overflow: 'hidden', background: 'var(--bg3)', flexShrink: 0, border: '1px solid var(--border)' }}>
                        {p.images?.[0]
                          ? <img src={p.images[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, opacity: .4 }}>🌿</div>}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', marginBottom: 2 }}>{p.name}</div>
                      {p.nameHindi && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{p.nameHindi}</div>}
                      {p.badge && <span style={{ fontSize: 9, fontWeight: 800, padding: '2px 8px', borderRadius: 4, background: 'rgba(201,168,76,0.15)', color: 'var(--gold-dark)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{p.badge}</span>}
                    </td>
                    <td><span style={{ textTransform: 'capitalize', color: 'var(--text-muted)', fontSize: 13, fontWeight: 500, background: 'var(--surface2)', padding: '4px 10px', borderRadius: 6 }}>{p.category}</span></td>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--gold-light)', fontSize: 15 }}>₹{p.discountPrice > 0 ? p.discountPrice : p.price}</div>
                      {p.discountPrice > 0 && <div style={{ fontSize: 12, textDecoration: 'line-through', color: 'var(--text-dim)' }}>₹{p.price}</div>}
                    </td>
                    <td>
                      <span style={{ fontWeight: 800, fontSize: 15, padding: '4px 10px', borderRadius: 50, background: p.stock === 0 ? 'rgba(229,57,53,0.1)' : p.stock <= p.stockThreshold ? 'rgba(255,152,0,0.1)' : 'rgba(76,175,80,0.1)', color: p.stock === 0 ? 'var(--danger)' : p.stock <= p.stockThreshold ? 'var(--warning)' : 'var(--success)' }}>
                        {p.stock}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => toggleActive(p._id, !p.isActive)} style={{
                        padding: '6px 14px', borderRadius: 50, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 12,
                        background: p.isActive ? 'rgba(76,175,80,0.1)' : 'rgba(229,57,53,0.1)',
                        color: p.isActive ? 'var(--success)' : 'var(--danger)',
                        transition: 'all 0.2s', whiteSpace: 'nowrap'
                      }}>{p.isActive ? '✅ Active' : '⛔ Off'}</button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn" style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '6px 14px', borderRadius: 6, fontSize: 13, fontWeight: 600 }} onClick={() => navigate(`/staff/edit-product/${p._id}`)}>Edit</button>
                        <Link className="btn" to={`/staff/products/${p._id}/stock`}>Stock history</Link>
                        {staff?.permissions?.manageStock && (
                          <Link className="btn" to={`/staff/products/${p._id}/purchase-orders`}>Purchase orders</Link>
                        )}
                        {p.isActive && <Link className="btn" to={`/staff/products/${p._id}/care-tag`}>QR care tag</Link>}
                        <button className="btn" style={{ background: 'rgba(229,57,53,0.1)', border: '1px solid rgba(229,57,53,0.2)', color: 'var(--danger)', padding: '6px 14px', borderRadius: 6, fontSize: 13, fontWeight: 600 }} onClick={() => del(p._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 60, color: 'var(--text-dim)' }}>Koi product nahi mila</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style>{`
        .page-header-flex { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 16px; }
        .search-bar-flex { display: flex; gap: 12px; margin-bottom: 24px; }
        .search-bar-flex input { flex: 1; max-width: 400px; padding: 12px 16px; border-radius: 8px; border: 1.5px solid var(--border); }
        .table-responsive { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .table-responsive table { min-width: 800px; width: 100%; border-collapse: collapse; }
        .table-responsive th, .table-responsive td { padding: 14px 20px; text-align: left; border-bottom: 1px solid var(--border); }
        
        @media(max-width: 600px) {
          .search-bar-flex { flex-direction: column; }
          .search-bar-flex input { max-width: 100%; }
          .search-bar-flex button { width: 100%; padding: 12px; }
          .page-header-flex { flex-direction: column; align-items: flex-start; }
          .page-header-flex a { width: 100%; text-align: center; }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────
// REUSABLE COMPONENTS
// ─────────────────────────────────────
const SectionCard = ({ children, title }) => (
  <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
    <div style={{ padding: '16px 24px', borderBottom: '1px dashed var(--border)', background: 'rgba(201,168,76,0.02)' }}>
      <h3 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 20, color: 'var(--gold)', fontWeight: 700 }}>{title}</h3>
    </div>
    <div style={{ padding: '20px 24px' }}>{children}</div>
  </div>
);

// ─────────────────────────────────────
// ADD / EDIT PRODUCT
// ─────────────────────────────────────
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
    if (isEdit) {
      staffAPI.get('/products/staff/all').then(r => {
        const p = r.data.products?.find(x => x._id === id);
        if (p) {
          setForm({ ...EMPTY, ...p, careTips: { ...EMPTY.careTips, ...(p.careTips||{}) }, specifications: { ...EMPTY.specifications, ...(p.specifications||{}) }, tags: p.tags?.join(', ')||'', discountPrice: p.discountPrice||'' });
          setExistingImages(p.images || []);
        }
      });
    }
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
      ['name','nameHindi','category','description','price','discountPrice','stock','stockThreshold','tags','badge','isFeatured','isActive'].forEach(k => fd.append(k, form[k]));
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
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond Variable',serif", fontSize: 36, fontWeight: 700, marginBottom: 8 }}>
          {isEdit ? '✏️ Product Edit Karo' : '➕ Naya Poudha Add Karo'}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 500 }}>
          <span onClick={() => navigate('/staff/products')} style={{ cursor: 'pointer', color: 'var(--gold)', transition: 'color 0.2s' }}>← Products</span>
          <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>
          {isEdit ? 'Edit Plant Details' : 'Add New Plant Details'}
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 24, padding: '12px 16px', borderRadius: 8, fontWeight: 600 }}>❌ {error}</div>}

      <form onSubmit={submit}>
        <div className="form-layout-main">
          {/* Left Column */}
          <div>
            <SectionCard title="🌿 Basic Info">
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Naam (English) <span style={{color: 'var(--danger)'}}>*</span></label>
                <input className="custom-input" name="name" value={form.name} onChange={handle} required placeholder="e.g. Tulsi Plant" />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Naam (Hindi)</label>
                <input className="custom-input" name="nameHindi" value={form.nameHindi} onChange={handle} placeholder="हिंदी में (e.g. तुलसी)" />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Category <span style={{color: 'var(--danger)'}}>*</span></label>
                <select className="custom-input" name="category" value={form.category} onChange={handle}>
                  {CATS.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Description</label>
                <textarea className="custom-input" name="description" value={form.description} onChange={handle} rows={4} placeholder="Plant ke baare mein detail mein batao..." />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Tags</label>
                <input className="custom-input" name="tags" value={form.tags} onChange={handle} placeholder="indoor, easy care, air purifying (comma se alag karein)" />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Badge</label>
                  <select className="custom-input" name="badge" value={form.badge} onChange={handle}>
                    <option value="">Koi nahi</option>
                    {['new','bestseller','offer','limited','trending'].map(b => <option key={b} value={b}>{b.charAt(0).toUpperCase() + b.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 24, marginTop: 20, background: 'var(--surface2)', padding: '16px', borderRadius: 8, border: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, cursor: 'pointer', color: 'var(--text)', fontWeight: 600 }}>
                  <input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={handle} style={{ accentColor: 'var(--gold)', width: 18, height: 18, cursor: 'pointer' }} />
                  ⭐ Featured
                </label>
                <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, cursor: 'pointer', color: 'var(--text)', fontWeight: 600 }}>
                  <input type="checkbox" name="isActive" checked={form.isActive} onChange={handle} style={{ accentColor: 'var(--success)', width: 18, height: 18, cursor: 'pointer' }} />
                  ✅ Active
                </label>
              </div>
            </SectionCard>
          </div>

          {/* Right Column */}
          <div>
            <SectionCard title="💰 Price & Stock">
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Price (₹) <span style={{color: 'var(--danger)'}}>*</span></label>
                  <input className="custom-input" name="price" type="number" value={form.price} onChange={handle} required placeholder="e.g. 199" />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount Price (₹)</label>
                  <input className="custom-input" name="discountPrice" type="number" value={form.discountPrice} onChange={handle} placeholder="e.g. 149" />
                </div>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Stock (Qty) <span style={{color: 'var(--danger)'}}>*</span></label>
                  <input className="custom-input" name="stock" type="number" value={form.stock} onChange={handle} required placeholder="e.g. 50" />
                </div>
                <div className="form-group">
                  <label className="form-label">Low Stock Alert</label>
                  <input className="custom-input" name="stockThreshold" type="number" value={form.stockThreshold} onChange={handle} placeholder="e.g. 10" />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="📸 Photos">
              {existingImages.length > 0 && (
                <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                  {existingImages.map((img, i) => (
                    <div key={i} style={{ width: 80, height: 80, borderRadius: 10, overflow: 'hidden', border: '2px solid var(--border)', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                      <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              )}
              <div style={{ position: 'relative' }}>
                <input type="file" accept="image/*" multiple onChange={e => setFiles(Array.from(e.target.files))} className="custom-input" style={{ padding: '10px', background: 'var(--surface2)' }} />
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, fontWeight: 500 }}>Max 5 photos allowed • Formats: JPG, PNG, WebP</p>
            </SectionCard>

            <SectionCard title="📏 Specifications">
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Height (Plant Size)</label>
                <input className="custom-input" name="height" value={form.specifications.height} onChange={handleSpec} placeholder="e.g. 30-40 cm" />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Pot Size</label>
                  <input className="custom-input" name="potSize" value={form.specifications.potSize} onChange={handleSpec} placeholder="e.g. 6 inch" />
                </div>
                <div className="form-group">
                  <label className="form-label">Difficulty Level</label>
                  <select className="custom-input" name="difficulty" value={form.specifications.difficulty} onChange={handleSpec}>
                    <option>Easy</option><option>Medium</option><option>Hard</option>
                  </select>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* Care Tips - Full width */}
        <SectionCard title="🌱 Care Tips">
          <div className="care-grid">
            {[['sunlight','☀️ Sunlight'],['water','💧 Water Requirement'],['soil','🌍 Soil Type'],['fertilizer','🌱 Fertilizer']].map(([k, label]) => (
              <div className="form-group" key={k}>
                <label className="form-label">{label}</label>
                <input className="custom-input" name={k} value={form.careTips[k]} onChange={handleCare} placeholder={`${k} ki tips likho...`} />
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Submit */}
        <div className="bottom-actions">
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ padding: '16px 32px', fontSize: 16, fontWeight: 700, borderRadius: 8, boxShadow: '0 4px 12px rgba(201,168,76,0.3)', border: 'none' }}>
            {loading ? '⏳ Save ho raha hai...' : isEdit ? '✓ Update Details' : '➕ Add Plant'}
          </button>
          <button type="button" className="btn" onClick={() => navigate('/staff/products')} style={{ padding: '16px 32px', fontSize: 16, fontWeight: 700, borderRadius: 8, background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)' }}>
            Cancel
          </button>
        </div>
      </form>

      <style>{`
        /* Add/Edit Product CSS */
        .form-layout-main { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; align-items: start; }
        .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
        .care-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        
        .form-label { display: block; font-size: 13px; font-weight: 700; color: var(--text-dim); margin-bottom: 6px; }
        .custom-input { width: 100%; padding: 12px 16px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--bg); font-size: 14px; color: var(--text); outline: none; transition: all 0.2s; box-sizing: border-box; }
        .custom-input:focus { border-color: var(--gold); box-shadow: 0 0 0 3px rgba(201,168,76,0.1); }
        textarea.custom-input { resize: vertical; }

        .bottom-actions { display: flex; gap: 16px; margin-top: 10px; }

        @media(max-width: 900px) {
          .care-grid { grid-template-columns: 1fr 1fr; }
        }
        
        @media(max-width: 768px) {
          .form-layout-main { grid-template-columns: 1fr; gap: 0; }
          .bottom-actions { flex-direction: column; }
          .bottom-actions button { width: 100%; }
        }

        @media(max-width: 500px) {
          .form-grid-2 { grid-template-columns: 1fr; gap: 0; }
          .care-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
export function StockMovementsPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const url = `/products/${id}/stock/movements`;
  const load = async () => setProduct((await staffAPI.get(url)).data.product);

  useEffect(() => {
    load().catch(() => setMessage('Stock history load nahi hui.'));
  }, [id]);

  const submit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setSaving(true);
    setMessage('');
    try {
      await staffAPI.post(url, { ...fields, delta: Number(fields.delta) });
      form.reset();
      setMessage('Stock adjustment saved.');
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Stock history refresh nahi hui.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <Link to="/staff/products">← Products</Link>
      <Link className="btn btn-outline" to={`/staff/products/${id}/purchase-orders`}>Purchase orders</Link>
      <h1>{product ? `${product.name} stock history` : 'Stock history'}</h1>
      <p role="status">{message}</p>
      {product && (
        <>
          <p>Available quantity: {product.stock} · Untracked: {product.untrackedStock}</p>
          <h2>Available batches</h2>
          {product.stockBatches?.length ? (
            <ul style={{ paddingInlineStart: 20, marginBottom: 16 }}>
              {product.stockBatches.map(batch => (
                <li key={batch._id}>
                  <strong>{batch.batch}</strong> · {batch.quantity} available
                  {batch.supplier && ` · ${batch.supplier}`}
                  {` · Received ${new Date(batch.receivedAt).toLocaleDateString()}`}
                </li>
              ))}
            </ul>
          ) : <p>No tracked batches in stock.</p>}
          <form onSubmit={submit} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
            <label>Batch reference<input className="custom-input" name="batch" required maxLength={80} /></label>
            <label>Supplier<input className="custom-input" name="supplier" maxLength={120} /></label>
            <label>Reason<select className="custom-input" name="reason">
              <option value="received">Supplier receipt</option>
              <option value="damaged">Damaged</option>
              <option value="died">Plant loss</option>
              <option value="correction">Stock correction</option>
            </select></label>
            <label>Quantity change (+ received, − removed)
              <input className="custom-input" name="delta" type="number" min="-100000" max="100000" required />
            </label>
            <button className="btn btn-primary" disabled={saving}>Record adjustment</button>
          </form>
          <h2>Recent adjustments</h2>
          {product.stockMovements?.length ? (
            <ul>{[...product.stockMovements].reverse().map(entry => (
              <li key={entry._id}>
                {new Date(entry.createdAt).toLocaleString()} · {entry.batch} · {entry.reason} · {entry.delta}
                {entry.supplier && ` · ${entry.supplier}`}{entry.staff && ` · ${entry.staff}`}
              </li>
            ))}</ul>
          ) : <p>No adjustments recorded.</p>}
        </>
      )}
    </section>
  );
}
