import { useEffect, useRef, useState } from 'react';
import { customerAPI } from '../../services/api';

let checkoutScript;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  checkoutScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Checkout script unavailable.'));
    script.onerror = () => { script.remove(); reject(new Error('Checkout script unavailable.')); };
    document.head.append(script);
  }).catch(error => { checkoutScript = undefined; throw error; });
  return checkoutScript;
}

export default function SandboxPayment({ scope, subject, kind, onPaid, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(null);
  const timeout = useRef(null);
  useEffect(() => () => {
    active.current?.abort();
    clearTimeout(timeout.current);
  }, []);

  async function pay() {
    const controller = new AbortController();
    active.current?.abort();
    active.current = controller;
    setBusy(true);
    setMessage('');
    const { signal } = controller;
    try {
      const Razorpay = await loadCheckout();
      if (signal.aborted) return;
      const { data: { checkout } } = await customerAPI.post('/customer/payments/' + scope + '/' + subject + '/' + kind, {}, { signal });
      if (signal.aborted) return;
      const widget = new Razorpay({
        key: checkout.key,
        order_id: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: 'Kushwaha Baag Nursery',
        description: 'Sandbox payment',
        modal: { ondismiss: () => { if (!signal.aborted) setBusy(false); } },
        handler: () => {
          if (signal.aborted) return;
          setMessage('Waiting for server confirmation…');
          void verify(checkout.id, 0);
        },
      });
      widget.open();
    } catch (error) {
      if (signal.aborted) return;
      setMessage(error.response?.data?.message || 'Sandbox checkout could not start.');
      setBusy(false);
    }

    async function verify(id, attempt) {
      try {
        const { data } = await customerAPI.get('/customer/payments/' + id, { signal });
        if (signal.aborted) return;
        if (data.payment.state === 'paid') {
          await onPaid?.();
          if (!signal.aborted) setMessage('Sandbox payment verified.');
        } else if (data.payment.state === 'pending' && attempt < 11) {
          timeout.current = setTimeout(() => verify(id, attempt + 1), 1500);
          return;
        } else setMessage('Payment confirmation is pending or needs nursery review. Check your record before retrying.');
      } catch {
        if (!signal.aborted) setMessage('Payment status is unavailable. Check your record before retrying.');
      }
      if (!signal.aborted) setBusy(false);
    }
  }

  return <div>
    <button type="button" className="btn btn-outline" onClick={pay} disabled={busy || disabled}>
      {busy ? 'Processing sandbox payment…' : 'Pay with Razorpay test mode'}
    </button>
    {message && <p role="status">{message}</p>}
  </div>;
}
