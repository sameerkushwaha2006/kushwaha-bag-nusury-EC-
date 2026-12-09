import { useEffect, useState } from 'react';
import { ownerAPI } from '../../services/api';

export default function CategoriesPage({ api = ownerAPI, prefix = '/categories' }) {
  const [categories, setCategories] = useState(null);
  const [selected, setSelected] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const current = categories?.find(category => category.slug === selected);

  useEffect(() => {
    const controller = new AbortController();
    api.get(prefix + '/manage', { signal: controller.signal }).then(({ data }) => setCategories(data.categories))
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Categories could not load.'); });
    return () => controller.abort();
  }, [api, prefix]);

  async function save(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const fields = { name: values.get('name'), position: Number(values.get('position')) };
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const response = current
        ? await api.patch(`${prefix}/${current.slug}`, { ...fields, active: values.has('active') })
        : await api.post(prefix, { ...fields, slug: values.get('slug'), parent: values.get('parent') || null });
      const saved = response.data.category;
      setCategories(items => [...items.filter(item => item.slug !== saved.slug), saved]
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)));
      setSelected(saved.slug);
      setStatus('Category saved.');
    } catch (err) { setError(err.response?.data?.message || 'Category could not be saved.'); }
    finally { setBusy(false); }
  }

  return (
    <>
      <h1 className="page-title">Categories</h1>
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
      {categories === null ? (!error && <p role="status">Loading categories…</p>) : (
        <div style={{ maxWidth: 520 }}>
          <label className="form-group">Category to edit
            <select className="form-control" value={selected} disabled={busy} onChange={event => { setSelected(event.target.value); setStatus(''); }}>
              <option value="">Create a category</option>
              {categories.map(category => <option key={category.slug} value={category.slug}>
                {category.name}{category.active ? '' : ' (inactive)'}
              </option>)}
            </select>
          </label>
          <form key={current?.slug || 'new'} onSubmit={save}>
            <label className="form-group">Name<input className="form-control" name="name" defaultValue={current?.name} maxLength={80} required /></label>
            {!current && <>
              <label className="form-group">URL key<input className="form-control" name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={64} required /></label>
              <label className="form-group">Parent category
                <select className="form-control" name="parent">
                  <option value="">Top level</option>
                  {categories.filter(category => !category.parent).map(category => <option key={category.slug} value={category.slug}>{category.name}</option>)}
                </select>
              </label>
            </>}
            <label className="form-group">Sort position<input className="form-control" type="number" min="0" max="9999" name="position" defaultValue={current?.position ?? 0} required /></label>
            {current && <label className="form-group"><input type="checkbox" name="active" defaultChecked={current.active} /> Show in category navigation</label>}
            <button className="btn btn-primary" disabled={busy}>Save category</button>
          </form>
        </div>
      )}
    </>
  );
}
