import { useCallback, useEffect, useState } from 'react';
import { ownerAPI } from '../../services/api';
import '../../components/employee/maliBookings.css';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const subjects = { order: 'Merchandise order', booking: 'Service or consultation', garden: 'Garden project' };

export default function SandboxReconciliation() {
  const [state, setState] = useState('');
  const [list, setList] = useState({ payments: [], next: null });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (before, signal) => {
    const { data } = await ownerAPI.get('/owner/payments', { params: { state, before }, signal });
    setList(previous => ({ ...data, payments: before ? [...previous.payments, ...data.payments] : data.payments }));
  }, [state]);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError('');
    load(undefined, controller.signal).catch(() => {
      if (!controller.signal.aborted) setError('Could not load sandbox payments.');
    }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [load]);

  async function run(action) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (reason) { setError(reason.response?.data?.message || 'Could not complete the sandbox operation.'); }
    finally { setBusy(false); }
  }

  const action = (payment, name) => run(async () => {
    await ownerAPI.post('/owner/payments/' + payment.id + '/' + name);
    await load();
  });
  return <main className="booking-page">
    <h1 className="page-title">Sandbox payment reconciliation</h1>
    <label>Payment state{' '}
      <select value={state} onChange={event => setState(event.target.value)} disabled={busy}>
        <option value="">All</option>
        {['pending', 'paid', 'review', 'refunded'].map(value => <option key={value}>{value}</option>)}
      </select>
    </label>
    {error && <p role="alert">{error}</p>}
    {!busy && list.payments.length === 0 && <p>No payments match this state.</p>}
    {list.payments.map(payment => <article className="work-task" key={payment.id}>
      <h2>{subjects[payment.scope]} · {payment.kind}</h2>
      <p>{payment.subject} · {money.format(payment.amount / 100)} · {payment.state}</p>
      {payment.reason && <p>{payment.reason}</p>}
      {payment.refundStatus && <p>Refund {payment.refundStatus}</p>}
      {payment.state !== 'refunded' &&
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => action(payment, 'reconcile')}>Reconcile with provider</button>}
      {(payment.state === 'review' || (payment.scope === 'order' && payment.state === 'paid')) && !payment.refundStatus &&
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => {
          if (window.confirm('Request a full sandbox refund for this payment?')) void action(payment, 'refund');
        }}>Request sandbox refund</button>}
    </article>)}
    {list.next && <button type="button" className="btn btn-outline" onClick={() => run(() => load(list.next))} disabled={busy}>Load older payments</button>}
  </main>;
}
