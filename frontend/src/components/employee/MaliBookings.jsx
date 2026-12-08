import { useCallback, useEffect, useState } from 'react';
import { customerAPI } from '../../services/api';
import { TaskPhoto } from './WorkTasks';
import './maliBookings.css';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const money = paise => currency.format(paise / 100);
const time = value => clock.format(new Date(value));
const errorText = error => error.response?.data?.message || 'Could not reach the booking service.';

function useBookings(api, prefix) {
  const [list, setList] = useState({ bookings: [], next: null });
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const refresh = useCallback(async (before, signal) => {
    const { data } = await api.get(prefix, { params: { before }, signal });
    setList(previous => ({ ...data, bookings: before ? [...previous.bookings, ...data.bookings] : data.bookings }));
  }, [api, prefix]);

  const refreshServices = useCallback(async signal => {
    const { data } = await api.get(prefix + '/services', { signal });
    setServices(data.services);
  }, [api, prefix]);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    Promise.all([refresh(undefined, controller.signal), refreshServices(controller.signal)])
      .catch(reason => { if (!controller.signal.aborted) setError(errorText(reason)); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [refresh, refreshServices]);

  async function run(action) {
    setError('');
    setBusy(true);
    try { await action(); }
    catch (reason) { setError(errorText(reason)); }
    finally { setBusy(false); }
  }

  async function update(path, body, method = 'post') {
    await api[method](prefix + path, body);
    if (path.startsWith('/services')) await refreshServices();
    else await refresh();
  }

  return { ...list, services, busy, error, run, update, more: () => run(() => refresh(list.next)) };
}

function BookingForm({ services, update, run, busy }) {
  if (!services.length) return <p>Gardening services are currently unavailable.</p>;
  return <form className="booking-fields" onSubmit={event => {
    event.preventDefault();
    const form = event.currentTarget;
    run(async () => { await update('', new FormData(form)); form.reset(); });
  }}>
    <label>Service <select name="serviceId" required defaultValue="">
      <option value="" disabled>Select a gardening service</option>
      {services.map(service => <option key={service._id} value={service._id}>{service.name}</option>)}
    </select></label>
    <label>Service address <textarea name="location" maxLength={500} required /></label>
    <label>Contact number <input name="contact" type="tel" maxLength={30} required /></label>
    <label>Preferred date and time (IST) <input name="preferred" type="datetime-local" required /></label>
    <label>Work requirements <textarea name="requirements" maxLength={1000} /></label>
    <label>Site photo (optional) <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
    <button type="submit" className="btn btn-primary" disabled={busy}>Request a visit</button>
  </form>;
}

function Invoice({ booking, paid, close }) {
  return <section className="booking-invoice">
    <h2>Kushwaha Baag Nursery</h2>
    <p>Service invoice {booking.invoice.number}</p>
    <p>Issued {time(booking.invoice.issuedAt)} IST</p>
    <p>{booking.service.name} · {time(booking.quote.start)} IST</p>
    <p>{booking.location}</p>
    <dl>
      <dt>Total</dt><dd>{money(booking.quote.total)}</dd>
      <dt>Paid</dt><dd>{money(paid)}</dd>
      <dt>Balance due</dt><dd>{money(booking.quote.total - paid)}</dd>
    </dl>
    <button className="btn btn-primary" type="button" onClick={() => window.print()}>Print or save as PDF</button>{' '}
    <button className="btn btn-outline" type="button" onClick={close}>Close invoice</button>
  </section>;
}

function BookingCard({ booking, path, api, children }) {
  const { service, location, contact, requirements, status, quote, payments, feedback } = booking;
  const paid = payments.reduce((total, payment) => total + payment.amount, 0);
  const [invoice, setInvoice] = useState(false);
  return <article className="work-task">
    <header><h3>{service.name}</h3><span className="work-status">{status}</span></header>
    <p>{location} · {contact}</p>
    {requirements && <p>{requirements}</p>}
    <p>Preferred {time(booking.preferred)} IST</p>
    {booking.hasPhoto && <TaskPhoto api={api} path={path + '/photo'} label="View site photo" />}
    {quote?.start && <p>Visit {time(quote.start)} IST · {money(quote.total)} total · {money(quote.advance)} advance · {money(paid)} paid</p>}
    {quote?.notes && <p>{quote.notes}</p>}
    {payments.map(payment => <p key={payment.kind}>{payment.kind === 'advance' ? 'Advance' : 'Balance'} recorded · {payment.reference}</p>)}
    {booking.assignment?.staff && <p>Assigned to {booking.assignment.staff.name || booking.assignment.staff}</p>}
    {booking.invoice?.number && <>
      <button type="button" className="btn btn-outline" onClick={() => setInvoice(!invoice)}>View invoice</button>
      {invoice && <Invoice booking={booking} paid={paid} close={() => setInvoice(false)} />}
    </>}
    {feedback?.rating && <p>Feedback {feedback.rating}/5 {feedback.comment}</p>}
    {children}
  </article>;
}

export function CustomerMaliBookings() {
  const prefix = '/customer/bookings';
  const model = useBookings(customerAPI, prefix);
  const { bookings, next, busy, error, update, run, more } = model;
  return <main className="container booking-page">
    <h1>Book a Mali</h1>
    {error && <p role="alert">{error}</p>}
    <BookingForm {...model} />
    <h2>Your bookings</h2>
    {!busy && !bookings.length && <p>You have no gardening bookings.</p>}
    {bookings.map(booking => {
      const path = '/' + booking._id;
      const canCancel = ['requested', 'quoted', 'accepted'].includes(booking.status) && !booking.payments.length;
      return <BookingCard key={booking._id} booking={booking} path={prefix + path} api={customerAPI}>
        {booking.status === 'quoted' && <button type="button" className="btn btn-primary" disabled={busy}
          onClick={() => run(() => update(path + '/accept', { revision: booking.quote.revision }))}>Accept quote</button>}
        {canCancel && <button type="button" className="btn btn-outline" disabled={busy}
          onClick={() => run(() => update(path + '/cancel'))}>Cancel request</button>}
        {booking.status === 'accepted' && booking.quote.advance > 0 && !booking.payments.length &&
          <p>Contact the nursery to pay the advance and confirm your visit.</p>}
        {booking.status === 'completed' && !booking.feedback?.rating && <form className="booking-fields" onSubmit={event => {
          event.preventDefault();
          const { rating, comment } = Object.fromEntries(new FormData(event.currentTarget));
          run(() => update(path + '/feedback', { rating: Number(rating), comment }));
        }}>
          <label>Rating (1–5) <input type="number" name="rating" min={1} max={5} required /></label>
          <label>Comments <textarea name="comment" maxLength={1000} /></label>
          <button type="submit" className="btn btn-primary" disabled={busy}>Send feedback</button>
        </form>}
      </BookingCard>;
    })}
    {next && <button type="button" className="btn btn-outline" disabled={busy} onClick={more}>Load older bookings</button>}
  </main>;
}

function ServiceSettings({ services, busy, update, run }) {
  return <details>
    <summary>Gardening services and payment policy</summary>
    <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const { name, duration, travel, advancePercent } = Object.fromEntries(new FormData(form));
      run(async () => {
        await update('/services', { name, duration: Number(duration), travel: Number(travel), advancePercent: Number(advancePercent) });
        form.reset();
      });
    }}>
      <label>Service name <input name="name" maxLength={100} required /></label>
      <label>Duration (minutes) <input name="duration" type="number" min={15} max={720} required /></label>
      <label>Travel buffer before and after (minutes) <input name="travel" type="number" min={0} max={180} required /></label>
      <label>Advance (%) <input name="advancePercent" type="number" min={0} max={100} required /></label>
      <button type="submit" className="btn btn-primary" disabled={busy}>Add service</button>
    </form>
    {services.map(service => <p key={service._id}>
      {service.name} · {service.duration} min · {service.travel} min travel each way · {service.advancePercent}% advance{' '}
      <button type="button" className="btn btn-outline" disabled={busy}
        onClick={() => run(() => update('/services/' + service._id, { active: !service.active }, 'patch'))}>{service.active ? 'Archive' : 'Activate'}</button>
    </p>)}
  </details>;
}

function BookingOperations({ booking, api, prefix, update, run, busy }) {
  const path = '/' + booking._id;
  const [start, setStart] = useState(() => time(booking.quote?.start || booking.preferred).replace(' ', 'T'));
  const [staff, setStaff] = useState(null);
  const quotedTime = booking.quote?.start && time(booking.quote.start).replace(' ', 'T');
  const assignees = staff && staff.start === quotedTime ? staff.people : [];
  const hasAdvance = booking.payments.some(payment => payment.kind === 'advance');
  const canAssign = booking.status === 'accepted' && (!booking.quote.advance || hasAdvance);
  const balance = booking.quote?.total - booking.payments.reduce((total, payment) => total + payment.amount, 0);
  const canQuote = ['requested', 'quoted', 'accepted'].includes(booking.status);
  const payment = booking.status === 'accepted' && booking.quote.advance && !hasAdvance ? 'advance'
    : booking.status === 'completed' && balance > 0 ? 'balance' : null;

  function findStaff(value) {
    run(async () => {
      const { data } = await api.get(prefix + path + '/availability', { params: { start: value } });
      setStaff({ start: value, people: data.staff });
    });
  }

  return <BookingCard booking={booking} path={prefix + path} api={api}>
    {canQuote && <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const { total, notes } = Object.fromEntries(new FormData(event.currentTarget));
      run(async () => { await update(path + '/quote', { start, total: Number(total), notes }); setStaff(null); });
    }}>
      <label>Visit date and time (IST) <input type="datetime-local" value={start} required
        onChange={event => { setStart(event.target.value); setStaff(null); }} /></label>
      <button type="button" className="btn btn-outline" disabled={busy || !start} onClick={() => findStaff(start)}>Check availability</button>
      <label>Quote amount (₹) <input name="total" type="number" min={0.01} max={10000000} step={0.01} required
        defaultValue={booking.quote?.total ? booking.quote.total / 100 : ''} /></label>
      <label>Quote notes <textarea name="notes" defaultValue={booking.quote?.notes || ''} maxLength={1000} /></label>
      <button type="submit" className="btn btn-primary" disabled={busy}>Send quote</button>
    </form>}
    {staff && <p>{staff.people.length ? 'Available: ' + staff.people.map(person => person.name).join(', ') : 'No Mali available.'}</p>}
    {payment && <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const reference = new FormData(event.currentTarget).get('reference');
      run(() => update(path + '/payment', { kind: payment, reference }));
    }}>
      <label>Offline {payment} payment reference <input name="reference" maxLength={120} required /></label>
      <button type="submit" className="btn btn-outline" disabled={busy}>Record {payment} received</button>
    </form>}
    {canAssign && <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const staffId = new FormData(event.currentTarget).get('staffId');
      run(() => update(path + '/assign', { staffId }));
    }}>
      <button type="button" className="btn btn-outline" disabled={busy}
        onClick={() => findStaff(quotedTime)}>Find Mali for accepted time</button>
      {!!assignees.length && <>
        <label>Mali <select name="staffId" required>{assignees.map(person => <option key={person._id} value={person._id}>{person.name}</option>)}</select></label>
        <button type="submit" className="btn btn-primary" disabled={busy}>Confirm assignment</button>
      </>}
    </form>}
    {booking.status === 'scheduled' && <button type="button" className="btn btn-primary" disabled={busy}
      onClick={() => run(() => update(path + '/complete'))}>Verify completion and issue invoice</button>}
  </BookingCard>;
}

export function SupervisorMaliBookings({ api, prefix, owner = false }) {
  const model = useBookings(api, prefix);
  const { bookings, next, busy, error, more } = model;
  return <main className="booking-page">
    <h1>Mali bookings</h1>
    {error && <p role="alert">{error}</p>}
    {owner && <ServiceSettings {...model} />}
    {!busy && !bookings.length && <p>No gardening requests.</p>}
    {bookings.map(booking => <BookingOperations key={booking._id + (booking.quote?.revision || '')} booking={booking} api={api} prefix={prefix} {...model} />)}
    {next && <button type="button" className="btn btn-outline" disabled={busy} onClick={more}>Load older bookings</button>}
  </main>;
}
