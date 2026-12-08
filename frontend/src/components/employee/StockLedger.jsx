import { useEffect, useState } from 'react';

const reasons = { received: 'Stock received', damaged: 'Damage', dead: 'Dead plants', count_adjustment: 'Physical count', return: 'Returned to stock' };
const ledgerLabels = { ...reasons, opening: 'Opening stock', online_sale: 'Online sale', online_cancel: 'Online cancellation', pos_sale: 'Walk-in sale', pos_return: 'Walk-in return' };

export default function StockLedger({ api, prefix }) {
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [movements, setMovements] = useState(null);
  const [kind, setKind] = useState('received');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [version, reload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.get(prefix + '/products', { params: { search }, signal: controller.signal }).then(({ data }) => {
        setProducts(data.products);
        setSelected(id => data.products.some(product => product._id === id) ? id : null);
      }).catch(() => { if (!controller.signal.aborted) setMessage({ failed: true, text: 'Products could not load.' }); });
    }, 140);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [api, prefix, search, version]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    setMovements(null);
    api.get(`${prefix}/${selected}`, { signal: controller.signal }).then(({ data }) => setMovements(data.movements))
      .catch(() => { if (!controller.signal.aborted) setMessage({ failed: true, text: 'Movement history could not load.' }); });
    return () => controller.abort();
  }, [api, prefix, selected, version]);

  const product = products.find(item => item._id === selected);
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage(null);
    try {
      const { data } = await api.post(`${prefix}/${selected}`, {
        kind, quantity: Number(values.get('quantity')), expectedStock: product.stock, note: values.get('note'),
      });
      setProducts(current => current.map(item => item._id === selected ? { ...item, stock: data.stock } : item));
      form.reset();
      setMessage({ text: 'Stock movement recorded.' });
      reload(value => value + 1);
    } catch (error) {
      setMessage({ failed: true, text: error.response?.data?.message || 'Stock movement could not be recorded.' });
      if (error.response?.status === 409) reload(value => value + 1);
    } finally { setBusy(false); }
  }

  return <div className="work-page">
    <h1>Inventory ledger</h1>
    <label>Find a product<input className="form-control" type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
    <label>Product<select className="form-control" value={selected || ''} onChange={event => setSelected(event.target.value)} disabled={busy}>
      <option value="">Select a product</option>
      {products.map(item => <option key={item._id} value={item._id}>{item.name}{item.sku ? ` · ${item.sku}` : ''}</option>)}
    </select></label>
    {message && <p role={message.failed ? 'alert' : 'status'}>{message.text}</p>}
    {product && <>
      <h2>{product.name} · {product.stock} {product.stockUnit || 'piece'} in stock</h2>
      <form className="work-form" onSubmit={save}>
        <label>Reason<select className="form-control" value={kind} onChange={event => setKind(event.target.value)}>
          {Object.entries(reasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>{kind === 'count_adjustment' ? 'Counted stock' : 'Quantity'}<input className="form-control" name="quantity" type="number" min={kind === 'count_adjustment' ? 0 : 1} step={1} required /></label>
        <label className="work-wide">Note<textarea className="form-control" name="note" maxLength={500} /></label>
        <button className="btn btn-primary" disabled={busy}>Record stock movement</button>
      </form>
      <h2>Recent movements</h2>
      {movements?.length === 0 && <p>No recorded movements for this product.</p>}
      <div className="work-list">
        {movements?.map(movement => <article className="work-task" key={movement._id}>
          <strong>{ledgerLabels[movement.kind]} · {movement.delta > 0 ? '+' : ''}{movement.delta}</strong>
          <span>{movement.before} → {movement.after} · {new Date(movement.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
          {movement.note && <p>{movement.note}</p>}
        </article>)}
      </div>
    </>}
  </div>;
}
