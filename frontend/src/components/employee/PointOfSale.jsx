import { useEffect, useRef, useState } from 'react';
import './pointOfSale.css';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const show = paise => rupees.format(paise / 100);
const unitPrice = item => Math.round((item.discountPrice > 0 ? item.discountPrice : item.price) * 100);
const linePrice = item => Math.round(unitPrice(item) * item.quantity / (item.stockUnit === 'g' ? 1000 : 1));

export default function PointOfSale({ api, prefix, allowDiscount = true, allowReturns = true }) {
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);
  const [tender, setTender] = useState('cash');
  const [reference, setReference] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [sale, setSale] = useState(null);
  const [closing, setClosing] = useState(null);
  const [sales, setSales] = useState([]);
  const [returnError, setReturnError] = useState('');
  const [returning, setReturning] = useState(false);
  const [closingError, setClosingError] = useState('');
  const [closingBusy, setClosingBusy] = useState(false);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const checkoutAttempt = useRef(null);
  const subtotal = items.reduce((sum, item) => sum + linePrice(item), 0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearchError(false);
      api.get(prefix + '/products', { params: { search }, signal: controller.signal })
        .then(({ data }) => setProducts(data.products))
        .catch(() => { if (!controller.signal.aborted) setSearchError(true); });
    }, 140);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [api, prefix, search, revision]);

  useEffect(() => {
    const controller = new AbortController();
    api.get(prefix + '/closing', { signal: controller.signal }).then(({ data }) => setClosing(data))
      .catch(() => { if (!controller.signal.aborted) setClosingError('Daily POS totals could not load.'); });
    return () => controller.abort();
  }, [api, prefix, revision]);

  useEffect(() => {
    if (!allowReturns) return;
    const controller = new AbortController();
    api.get(prefix, { signal: controller.signal }).then(({ data }) => setSales(data.sales))
      .catch(() => { if (!controller.signal.aborted) setReturnError('Recent sales could not load.'); });
    return () => controller.abort();
  }, [api, prefix, allowReturns, revision]);

  async function returnSale(event, record) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (!window.confirm(`Confirm the full ${record.tender === 'cash' ? 'cash' : 'UPI'} refund has been given to the customer?`)) return;
    setReturning(true);
    setReturnError('');
    try {
      const { data } = await api.post(`${prefix}/${record._id}/return`, {
        note: values.get('note'), restock: values.has('restock'), reference: values.get('reference'),
      });
      if (sale?._id === record._id) setSale(data.sale);
      refresh(value => value + 1);
    } catch (err) { setReturnError(err.response?.data?.message || 'Return could not be recorded.'); }
    finally { setReturning(false); }
  }

  async function closeRegister(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (!window.confirm('Close POS sales for today?')) return;
    setClosingBusy(true);
    setClosingError('');
    try {
      const { data } = await api.post(prefix + '/closing', { countedCash: Number(values.get('countedCash')), note: values.get('note') });
      setClosing(data);
    } catch (err) { setClosingError(err.response?.data?.message || 'POS closing could not be recorded.'); }
    finally { setClosingBusy(false); }
  }

  function add(product) {
    setItems(current => current.some(item => item._id === product._id)
      ? current.map(item => item._id === product._id ? { ...product, quantity: Math.min(product.stock, item.quantity + (product.stockUnit === 'g' ? 100 : 1)) } : item)
      : [...current, { ...product, quantity: product.stockUnit === 'g' ? Math.min(product.stock, 100) : 1 }]);
  }

  async function charge(event) {
    event.preventDefault();
    if (!items.length || busy || closing?.records.closedAt) return;
    const payment = {
      items: items.map(item => ({ product: item._id, quantity: item.quantity })), tender,
      couponCode, ...(tender === 'offline_upi' && { reference }), discount: allowDiscount ? Number(discount || 0) : 0,
    };
    const signature = JSON.stringify(payment);
    if (checkoutAttempt.current?.signature !== signature)
      checkoutAttempt.current = { signature, key: crypto.randomUUID() };
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(prefix, payment, { headers: { 'Idempotency-Key': checkoutAttempt.current.key } });
      setSale(data.sale);
      checkoutAttempt.current = null;
      setItems([]);
      setReference('');
      setDiscount('');
      setCouponCode('');
      refresh(value => value + 1);
    } catch (error) { setError(error.response?.data?.message || 'Sale could not be confirmed. Retry with the same details.'); }
    finally { setBusy(false); }
  }

  return <div className="work-page pos-work">
    <h1 className="page-title">Point of sale</h1>
    {sale && <section className="work-task pos-receipt">
      <h2>Kushwaha Baag Nursery · Walk-in receipt</h2>
      <p>Sale {sale._id} · {sale.tender === 'cash' ? 'Cash' : 'Offline UPI'}</p>
      <ul>{sale.lines.map(line => <li key={line.product}>{line.name} × {line.quantity}{line.stockUnit === 'g' ? ' g' : ''} · {show(line.lineTotalPaise ?? line.pricePaise * line.quantity)}</li>)}</ul>
      {sale.discountPaise > 0 && <p>Discount {show(sale.discountPaise)}</p>}
      <strong>{sale.returnedAt ? 'Refund recorded' : 'Total paid'} {show(sale.totalPaise)}</strong>
      <button className="btn btn-outline" onClick={() => window.print()}>Print receipt</button>
    </section>}
    <section className="work-task">
      <label className="form-group">Find a product by name or SKU
        <input className="form-control" type="search" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
      {searchError && <p role="alert">Products could not load.</p>}
      <ul className="pos-results">
        {products.map(product => <li key={product._id}>
          <span>{product.name}{product.variantLabel ? ` · ${product.variantLabel}` : ''}<small>{product.sku || product.stockUnit} · {product.stock} available</small></span>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => add(product)}>
            Add {show(unitPrice(product))}{product.stockUnit === 'g' ? '/kg' : ''}
          </button>
        </li>)}
      </ul>
    </section>
    <form className="work-task" onSubmit={charge}>
      <h2>Current sale</h2>
      {!items.length && <p>Add a product to start.</p>}
      {items.map(item => <div className="pos-line" key={item._id}>
        <span>{item.name}{item.variantLabel ? ` · ${item.variantLabel}` : ''}</span>
        <label>{item.stockUnit === 'g' ? 'Grams' : 'Quantity'}<input className="form-control" type="number" min="1" max={item.stock} step="1" required disabled={busy}
          value={item.quantity} onChange={event => {
            const quantity = event.target.value === '' ? '' : Number(event.target.value);
            setItems(lines => lines.map(row => row._id === item._id ? { ...row, quantity } : row));
          }} /></label>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setItems(lines => lines.filter(row => row._id !== item._id))}>Remove</button>
      </div>)}
      <label>Tender<select className="form-control" value={tender} disabled={busy} onChange={event => setTender(event.target.value)}>
        <option value="cash">Cash</option><option value="offline_upi">Offline UPI</option>
      </select></label>
      {tender === 'offline_upi' && <label>UPI transaction reference<input className="form-control" value={reference} disabled={busy}
        onChange={event => setReference(event.target.value)} required pattern="[A-Za-z0-9-]{6,64}" /></label>}
      <label>Coupon code<input className="form-control" value={couponCode} maxLength={80} disabled={busy || Number(discount) > 0}
        onChange={event => setCouponCode(event.target.value)} /></label>
      {allowDiscount && <label>Discount (₹)<input className="form-control" type="number" min={0} step="0.01"
        value={discount} disabled={busy || Boolean(couponCode.trim())} onChange={event => setDiscount(event.target.value)} /></label>}
      <strong>{couponCode.trim() ? 'Subtotal before coupon ' : 'Estimated total '}{show(subtotal - Math.round(Number(discount || 0) * 100))}</strong>
      {error && <p role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy || !items.length || Boolean(closing?.records.closedAt)}>Record payment and complete sale</button>
    </form>
    <section className="work-task" aria-label="Daily POS closing">
      <h2>Daily POS closing</h2>
      {closingError && <p role="alert">{closingError}</p>}
      {closing && <>
        <p>{closing.day} · {closing.records.sales} sales · {closing.records.returns || 0} returns · Net cash {show(closing.records.cashPaise)} · Net UPI {show(closing.records.upiPaise)}</p>
        {closing.records.closedAt ? <p role="status">Closed · Counted {show(closing.records.countedCashPaise)} · Difference {show(closing.records.differencePaise)}</p>
          : <form className="work-form" onSubmit={closeRegister}>
            <label>Counted POS cash (₹)<input className="form-control" name="countedCash" type="number" min={0} step="0.01" required /></label>
            <label>Note<input className="form-control" name="note" maxLength={500} /></label>
            <button className="btn btn-outline" disabled={closingBusy || busy || !(closing.records.sales || closing.records.returns)}>Close register</button>
          </form>}
      </>}
    </section>
    {allowReturns && <section className="work-task">
      <h2>Recent sales and returns</h2>
      {returnError && <p role="alert">{returnError}</p>}
      {!sales.length && <p>No recent sales.</p>}
      {sales.map(record => <details key={record._id}>
        <summary>{record._id} · {show(record.totalPaise)}{record.returnedAt ? ' · Returned' : ''}</summary>
        {!record.returnedAt && <form className="work-form" onSubmit={event => returnSale(event, record)}>
          <label>Return reason<input className="form-control" name="note" maxLength={500} required /></label>
          {record.tender === 'offline_upi' && <label>Refund reference<input className="form-control" name="reference" required pattern="[A-Za-z0-9-]{6,64}" /></label>}
          <label style={{ display: 'flex', gap: 6 }}><input type="checkbox" name="restock" /> Restock all items in this sale</label>
          <button className="btn btn-outline" disabled={returning || Boolean(closing?.records.closedAt)}>Record full refund</button>
        </form>}
      </details>)}
    </section>}
  </div>;
}
