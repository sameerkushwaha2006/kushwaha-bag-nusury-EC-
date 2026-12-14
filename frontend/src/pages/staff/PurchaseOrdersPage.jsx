import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { staffAPI } from '../../services/api';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export default function PurchaseOrdersPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const requestId = useRef(null);
  const url = `/products/${id}/purchase-orders`;

  useEffect(() => {
    const controller = new AbortController();
    setProduct(null);
    setMessage('');
    requestId.current = null;
    staffAPI.get(url, { signal: controller.signal }).then(({ data }) => setProduct(data.product)).catch(() => {
      if (!controller.signal.aborted) setMessage('Purchase orders could not load.');
    });
    return () => controller.abort();
  }, [url]);

  const submit = async (form, action) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      form.reset();
      setMessage('Saved.');
      const { data } = await staffAPI.get(url);
      setProduct(data.product);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not sync purchase orders. Refresh and check the current status.');
    } finally {
      setBusy(false);
    }
  };

  const create = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    requestId.current ||= crypto.randomUUID();
    return submit(form, async () => {
      await staffAPI.post(url, {
        requestId: requestId.current,
        supplier: fields.get('supplier'),
        quantity: Number(fields.get('quantity')),
        unitCostPaise: Math.round(Number(fields.get('unitCost')) * 100)
      });
      requestId.current = null;
    });
  };

  const close = (event, orderId) => {
    event.preventDefault();
    const form = event.currentTarget;
    const status = event.nativeEvent.submitter?.value || 'received';
    const batch = new FormData(form).get('batch');
    return submit(form, () => staffAPI.patch(`${url}/${orderId}`, { status, batch }));
  };

  return (
    <section aria-labelledby="purchase-orders-title">
      <Link className="btn btn-outline" to="/staff/products">Back to products</Link>
      <h1 id="purchase-orders-title" style={{ marginBlock: 16 }}>
        {product ? `Purchase orders · ${product.name}` : 'Purchase orders'}
      </h1>
      <p role="status">{message}</p>
      {product && (
        <>
          <p style={{ marginBottom: 16 }}>Available stock: {product.stock}</p>
          <section className="card" style={{ padding: 20, marginBottom: 24 }}>
            <h2 style={{ marginBottom: 12 }}>New supplier order</h2>
            <form onSubmit={create} style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
              <label>Supplier<input className="form-control" name="supplier" maxLength={120} required /></label>
              <div className="form-row">
                <label>Quantity<input className="form-control" name="quantity" type="number" min={1} max={100000} required /></label>
                <label>Unit cost (₹)<input className="form-control" name="unitCost" type="number" min={0} max={1000000} step="0.01" required /></label>
              </div>
              <button className="btn btn-primary" disabled={busy}>Record purchase order</button>
            </form>
          </section>
          <h2>Open orders</h2>
          {product.openOrders.length === 0 && <p>No open purchase orders.</p>}
          {[...product.openOrders].reverse().map(order => (
            <article key={order._id} className="card" style={{ padding: 16, marginBlock: 12 }}>
              <strong>{order.supplier}</strong>
              <p>{order.quantity} plants · {currency.format(order.quantity * order.unitCostPaise / 100)}</p>
              <form onSubmit={event => close(event, order._id)} style={{ display: 'grid', gap: 8, maxWidth: 520, marginTop: 10 }}>
                <label>Received batch reference<input className="form-control" name="batch" maxLength={80} required /></label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" type="submit" value="received" disabled={busy}>Receive full order</button>
                  <button className="btn btn-outline" type="submit" value="cancelled" formNoValidate disabled={busy}>Cancel order</button>
                </div>
              </form>
            </article>
          ))}
          {product.recentOrders.length > 0 && (
            <section style={{ marginTop: 24 }}>
              <h2>Recently closed</h2>
              <ul style={{ paddingInlineStart: 20, marginTop: 8 }}>
                {[...product.recentOrders].reverse().map(order => (
                  <li key={order._id}>
                    {order.supplier} · {order.quantity} plants · {order.status}
                    {order.batch && ` · Batch ${order.batch}`}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
