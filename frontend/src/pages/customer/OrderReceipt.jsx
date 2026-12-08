import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import './orderReceipt.css';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export default function OrderReceipt() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get(`/orders/${id}`, { signal: controller.signal }).then(({ data }) => setOrder(data.order))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id]);

  if (error) return <main className="container page-wrap"><p role="alert">Order summary unavailable.</p><Link to="/orders">Back to orders</Link></main>;
  if (!order) return <main className="container page-wrap"><p role="status">Loading order summary…</p></main>;

  const recipient = order.deliveryAddress;
  const paid = order.paymentStatus === 'paid';
  return <main className="container page-wrap printable-order">
    <div className="order-print-actions"><Link to="/orders">Back to orders</Link>
      <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print or save as PDF</button>
    </div>
    <div className="order-paper">
      <h1>{paid ? 'Payment receipt' : 'Order summary'}</h1>
      <h2>Kushwaha Baag Nursery</h2>
      <p>{order.orderNumber} · {new Date(order.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
      <p>Payment {paid ? 'received' : 'pending'} · {order.fulfillment === 'pickup' ? 'Store pickup' : 'Local delivery'}</p>
      <address>{order.fulfillment === 'pickup' ? order.pickupLocation : [recipient?.name, recipient?.street, recipient?.city, recipient?.state, recipient?.pincode].filter(Boolean).join(', ')}</address>
      <table>
        <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
        <tbody>{order.items.map(item => <tr key={item._id}>
          <td>{item.name}{item.variantLabel ? ` · ${item.variantLabel}` : ''}{item.sku && <small>{item.sku}</small>}</td>
          <td>{item.quantity}</td><td>{money.format(item.price)}</td><td>{money.format(item.price * item.quantity)}</td>
        </tr>)}</tbody>
      </table>
      <dl>
        <dt>Items</dt><dd>{money.format(order.subtotal)}</dd>
        <dt>Delivery</dt><dd>{money.format(order.deliveryCharge)}</dd>
        {order.discount > 0 && <><dt>Discount</dt><dd>−{money.format(order.discount)}</dd></>}
        <dt><strong>Total</strong></dt><dd><strong>{money.format(order.totalAmount)}</strong></dd>
      </dl>
    </div>
  </main>;
}
