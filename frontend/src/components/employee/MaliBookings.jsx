import { Link } from 'react-router-dom';
import SandboxPayment from '../common/SandboxPayment';
import { useSandboxPayments } from '../../services/sandboxPayments';
import { useCallback, useEffect, useState } from 'react';
import { customerAPI, staffAPI } from '../../services/api';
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

  return { ...list, services, busy, error, run, update, refresh, more: () => run(() => refresh(list.next)) };
}

function BookingForm({ services, update, run, busy, doctor, followUp, clearFollowUp }) {
  const [serviceId, setServiceId] = useState('');
  const selected = services.find(service => service._id === serviceId);
  if (!services.length) return <p>{doctor ? 'Consultations' : 'Gardening services'} are currently unavailable.</p>;
  return <form className="booking-fields" onSubmit={event => {
    event.preventDefault();
    const form = event.currentTarget;
    run(async () => {
      const data = new FormData(form);
      if (followUp) data.set('followUpFor', followUp._id);
      await update('', data);
      form.reset();
      setServiceId('');
      clearFollowUp?.();
    });
  }}>
    <label>Service <select name="serviceId" required value={serviceId} onChange={event => setServiceId(event.target.value)}>
      <option value="" disabled>Select a service</option>
      {services.map(service => <option key={service._id} value={service._id}>{service.name}{service.consultationMode && ' · ' + service.consultationMode}</option>)}
    </select></label>
    {(!doctor || selected?.consultationMode === 'home') && <label>Service address <textarea name="location" maxLength={500} required /></label>}
    <label>Contact number <input name="contact" type="tel" maxLength={30} required /></label>
    <label>Preferred date and time (IST) <input name="preferred" type="datetime-local" required /></label>
    <label>{doctor ? 'Symptoms' : 'Work requirements'} <textarea name="requirements" maxLength={1000} required={doctor} /></label>
    {doctor && <label>Plant history <textarea name="plantHistory" maxLength={1000} /></label>}
    {followUp && <p>Follow-up to {followUp.service.name} · {time(followUp.quote.start)} IST{' '}
      <button className="btn btn-outline" type="button" onClick={clearFollowUp}>Clear follow-up</button></p>}
    <label>{doctor ? 'Plant photo (optional)' : 'Site photo (optional)'} <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
    <button type="submit" className="btn btn-primary" disabled={busy}>{doctor ? 'Request consultation' : 'Request a visit'}</button>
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
      {booking.quote.lineItems && <>
        <dt>Consultation</dt><dd>{money(booking.quote.lineItems.consultation)}</dd>
        <dt>Treatment</dt><dd>{money(booking.quote.lineItems.treatment)}</dd>
        <dt>Materials</dt><dd>{money(booking.quote.lineItems.materials)}</dd>
      </>}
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
  const paid = payments.reduce((total, payment) => total + (payment.refundedAt ? 0 : payment.amount), 0);
  const [invoice, setInvoice] = useState(false);
  return <article className="work-task">
    <header><h3>{service.name}</h3><span className="work-status">{status}</span></header>
    <p>{location} · {contact}</p>
    {requirements && <p>{requirements}</p>}
    {booking.plantHistory && <p>Plant history · {booking.plantHistory}</p>}
    {booking.followUpFor && <p>Follow-up consultation</p>}
    {booking.verifiedCare && <section>
      <h4>Expert-verified findings</h4>
      <p>{booking.verifiedCare.diagnosis}</p>
      <p>{booking.verifiedCare.treatment}</p>
    </section>}
    <p>Preferred {time(booking.preferred)} IST</p>
    {booking.hasPhoto && <TaskPhoto api={api} path={path + '/photo'} label="View site photo" />}
    {quote?.start && <p>Visit {time(quote.start)} IST · {money(quote.total)} total · {money(quote.advance)} advance · {money(paid)} paid</p>}
    {quote?.lineItems && <p>Consultation {money(quote.lineItems.consultation)} · Treatment {money(quote.lineItems.treatment)} · Materials {money(quote.lineItems.materials)}</p>}
    {quote?.notes && <p>{quote.notes}</p>}
    {payments.map(payment => <p key={payment.kind}>{payment.kind === 'advance' ? 'Advance' : 'Balance'} recorded · {payment.reference}{payment.refundedAt && ' · Refunded'}</p>)}
    {booking.assignment?.staff && <p>Assigned to {booking.assignment.staff.name || booking.assignment.staff}</p>}
    {booking.invoice?.number && <>
      <button type="button" className="btn btn-outline" onClick={() => setInvoice(!invoice)}>View invoice</button>
      {invoice && <Invoice booking={booking} paid={paid} close={() => setInvoice(false)} />}
    </>}
    {feedback?.rating && <p>Feedback {feedback.rating}/5 {feedback.comment}</p>}
    {children}
  </article>;
}

function PreliminaryCare({ prefix, run, busy }) {
  const [guidance, setGuidance] = useState(null);
  return <section>
    <h2>Free preliminary plant care</h2>
    <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const symptom = new FormData(event.currentTarget).get('symptom');
      run(async () => {
        const { data } = await customerAPI.get(prefix + '/preliminary', { params: { symptom } });
        setGuidance(data.guidance);
      });
    }}>
      <label>What do you see? <select name="symptom" required>
        <option value="yellowing">Yellow leaves</option>
        <option value="wilting">Wilting</option>
        <option value="spots">Leaf spots</option>
        <option value="insects">Insects or webbing</option>
      </select></label>
      <button className="btn btn-outline" disabled={busy}>Check symptom</button>
    </form>
    {guidance && <div role="status"><p>{guidance.advice}</p><p>{guidance.uncertainty}</p></div>}
  </section>;
}

export function CustomerMaliBookings({ doctor = false }) {
  const sandbox = useSandboxPayments();
  const prefix = doctor ? '/customer/consultations' : '/customer/bookings';
  const [followUp, setFollowUp] = useState(null);
  const model = useBookings(customerAPI, prefix);
  const { bookings, next, busy, error, update, run, more } = model;
  return <main className="container booking-page">
    <header className="section-banner">
      <h1 className="page-title">{doctor ? 'Plant Doctor' : 'Book a Mali'}</h1>
      <p>{doctor ? 'Choose a consultation and describe what you see.' : 'Tell us what your garden needs and when you would like a visit.'}</p>
    </header>
    {error && <p role="alert">{error}</p>}
    {doctor && <Link to="/plant-guide">Compare a plant photo or find plants for your space</Link>}
    {doctor && <PreliminaryCare prefix={prefix} run={run} busy={busy} />}
    <section id="request-appointment" className="booking-request" aria-label={doctor ? "Consultation request" : "Visit request"}><BookingForm {...model} doctor={doctor} followUp={followUp} clearFollowUp={() => setFollowUp(null)} /></section>
    <h2>{doctor ? 'Consultation history' : 'Your bookings'}</h2>
    {!busy && !bookings.length && <p>You have no {doctor ? 'consultations' : 'gardening bookings'}.</p>}
    {bookings.map(booking => {
      const path = '/' + booking._id;
      const due = booking.status === 'accepted' && booking.quote.advance >= 100 && !booking.payments.length ? 'advance'
        : booking.status === 'completed' && !booking.payments.some(row => row.kind === 'balance' || row.refundedAt) &&
          booking.quote.total - (booking.payments.find(row => row.kind === 'advance')?.amount || 0) >= 100 ? 'balance' : null;
      const canCancel = ['requested', 'quoted', 'accepted'].includes(booking.status) && !booking.payments.length;
      return <BookingCard key={booking._id} booking={booking} path={prefix + path} api={customerAPI}>
        {booking.status === 'quoted' && <button type="button" className="btn btn-primary" disabled={busy}
          onClick={() => run(() => update(path + '/accept', { revision: booking.quote.revision }))}>Accept quote</button>}
        {doctor && booking.status === 'completed' &&
          <a className="btn btn-outline" href="#request-appointment" onClick={() => setFollowUp(booking)}>Request follow-up</a>}
        {canCancel && <button type="button" className="btn btn-outline" disabled={busy}
          onClick={() => run(() => update(path + '/cancel'))}>Cancel request</button>}
        {booking.status === 'accepted' && booking.quote.advance > 0 && !booking.payments.length &&
          <p>Contact the nursery to pay the advance and confirm your visit.</p>}
        {sandbox && due && <SandboxPayment scope="booking" subject={booking._id} kind={due} onPaid={model.refresh} disabled={busy} />}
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

function ServiceSettings({ services, busy, update, run, doctor }) {
  return <details>
    <summary>{doctor ? "Consultation modes and payment policy" : "Gardening services and payment policy"}</summary>
    <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const { name, duration, travel, advancePercent, consultationMode } = Object.fromEntries(new FormData(form));
      run(async () => {
        await update('/services', { name, duration: Number(duration), travel: Number(travel), advancePercent: Number(advancePercent), consultationMode });
        form.reset();
      });
    }}>
      <label>Service name <input name="name" maxLength={100} required /></label>
      {doctor && <label>Consultation mode <select name="consultationMode" required><option value="phone">Phone</option><option value="video">Video</option><option value="home">Home visit</option></select></label>}
      <label>Duration (minutes) <input name="duration" type="number" min={15} max={720} required /></label>
      <label>Travel buffer before and after (minutes) <input name="travel" type="number" min={0} max={180} defaultValue={0} required /></label>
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

function BookingOperations({ booking, api, prefix, update, run, busy, doctor }) {
  const path = '/' + booking._id;
  const [start, setStart] = useState(() => time(booking.quote?.start || booking.preferred).replace(' ', 'T'));
  const [staff, setStaff] = useState(null);
  const quotedTime = booking.quote?.start && time(booking.quote.start).replace(' ', 'T');
  const assignees = staff && staff.start === quotedTime ? staff.people : [];
  const hasAdvance = booking.payments.some(payment => payment.kind === 'advance');
  const canAssign = booking.status === 'accepted' && (!booking.quote.advance || hasAdvance);
  const balance = booking.quote?.total - booking.payments.reduce((total, payment) => total + (payment.refundedAt ? 0 : payment.amount), 0);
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
      const { total, notes, consultation, treatment, materials } = Object.fromEntries(new FormData(event.currentTarget));
      const amounts = doctor ? { consultation: Number(consultation), treatment: Number(treatment), materials: Number(materials) } : { total: Number(total) };
      run(async () => { await update(path + '/quote', { start, ...amounts, notes }); setStaff(null); });
    }}>
      <label>Visit date and time (IST) <input type="datetime-local" value={start} required
        onChange={event => { setStart(event.target.value); setStaff(null); }} /></label>
      <button type="button" className="btn btn-outline" disabled={busy || !start} onClick={() => findStaff(start)}>Check availability</button>
      {doctor ? ['consultation', 'treatment', 'materials'].map(kind => <label key={kind}>
        {kind[0].toUpperCase() + kind.slice(1)} charge (₹)
        <input name={kind} type="number" min={kind === 'consultation' ? 0.01 : 0} max={10000000} step={0.01} required
          defaultValue={booking.quote?.lineItems ? booking.quote.lineItems[kind] / 100 : kind === 'consultation' ? '' : 0} />
      </label>) : <label>Quote amount (₹) <input name="total" type="number" min={0.01} max={10000000} step={0.01} required
        defaultValue={booking.quote?.total ? booking.quote.total / 100 : ''} /></label>}
      <label>Quote notes <textarea name="notes" defaultValue={booking.quote?.notes || ''} maxLength={1000} /></label>
      <button type="submit" className="btn btn-primary" disabled={busy}>Send quote</button>
    </form>}
    {staff && <p>{staff.people.length ? 'Available: ' + staff.people.map(person => person.name).join(', ') : 'No one is available.'}</p>}
    {payment && <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const { method, reference } = Object.fromEntries(new FormData(event.currentTarget));
      run(() => update(path + '/payment', { kind: payment, method, reference }));
    }}>
      <label>Payment method <select name="method"><option value="cash">Cash</option><option value="offline_upi">Offline UPI</option></select></label>
      <label>Offline {payment} payment reference <input name="reference" maxLength={120} required /></label>
      <button type="submit" className="btn btn-outline" disabled={busy}>Record {payment} received</button>
    </form>}
    {canAssign && <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const staffId = new FormData(event.currentTarget).get('staffId');
      run(() => update(path + '/assign', { staffId }));
    }}>
      <button type="button" className="btn btn-outline" disabled={busy}
        onClick={() => findStaff(quotedTime)}>{doctor ? 'Find an expert' : 'Find Mali'} for accepted time</button>
      {!!assignees.length && <>
        <label>{doctor ? "Expert" : "Mali"} <select name="staffId" required>{assignees.map(person => <option key={person._id} value={person._id}>{person.name}</option>)}</select></label>
        <button type="submit" className="btn btn-primary" disabled={busy}>Confirm assignment</button>
      </>}
    </form>}
    {booking.status === 'scheduled' && <button type="button" className="btn btn-primary" disabled={busy}
      onClick={() => run(() => update(path + '/complete'))}>Verify completion and issue invoice</button>}
  </BookingCard>;
}

function ExpertSettings({ api, prefix, run, busy }) {
  const [staff, setStaff] = useState(null);
  async function refresh() {
    const { data } = await api.get(prefix + '/experts');
    setStaff(data.staff);
  }
  return <section>
    <h2>Qualified Plant Doctor staff</h2>
    <button className="btn btn-outline" type="button" onClick={() => run(refresh)} disabled={busy}>Load staff</button>
    {staff?.map(person => <p key={person._id}>{person.name}{' '}
      <button className="btn btn-outline" type="button" disabled={busy} onClick={() => run(async () => {
        await api.patch(prefix + '/experts/' + person._id, { qualified: !person.plantDoctor });
        await refresh();
      })}>{person.plantDoctor ? 'Revoke expert access' : 'Confirm qualifications and grant access'}</button>
    </p>)}
  </section>;
}

export function SupervisorMaliBookings({ api, prefix, owner = false, doctor = false }) {
  const model = useBookings(api, prefix);
  const { bookings, next, busy, error, more } = model;
  return <main className="booking-page">
    <h1 className="page-title">{doctor ? 'Plant Doctor consultations' : 'Mali bookings'}</h1>
    {error && <p role="alert">{error}</p>}
    {owner && <ServiceSettings {...model} doctor={doctor} />}
    {owner && doctor && <ExpertSettings api={api} prefix={prefix} run={model.run} busy={busy} />}
    {!busy && !bookings.length && <p>No {doctor ? "consultation" : "gardening"} requests.</p>}
    {bookings.map(booking => <BookingOperations key={booking._id + (booking.quote?.revision || '')} booking={booking} api={api} prefix={prefix} doctor={doctor} {...model} />)}
    {next && <button type="button" className="btn btn-outline" disabled={busy} onClick={more}>Load older bookings</button>}
  </main>;
}

export function ClinicianAppointments() {
  const prefix = '/staff/consultations';
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async signal => {
    const { data } = await staffAPI.get(prefix, { signal });
    setBookings(data.bookings);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal).catch(reason => { if (!controller.signal.aborted) setError(errorText(reason)); });
    return () => controller.abort();
  }, [refresh]);
  return <main className="booking-page">
    <h1 className="page-title">Assigned consultations</h1>
    {error && <p role="alert">{error}</p>}
    {bookings?.length === 0 && <p>No consultations assigned.</p>}
    {bookings?.map(booking => {
      const path = prefix + '/' + booking._id;
      return <BookingCard key={booking._id} booking={booking} path={path} api={staffAPI}>
        {booking.status === 'scheduled' && !booking.verifiedCare && <form className="booking-fields" onSubmit={async event => {
          event.preventDefault();
          setBusy(true);
          setError('');
          try {
            const report = Object.fromEntries(new FormData(event.currentTarget));
            await staffAPI.post(path + '/verify', report);
            await refresh();
          } catch (reason) { setError(errorText(reason)); }
          finally { setBusy(false); }
        }}>
          <p>Complete the appointment in My work before signing your findings.</p>
          <label>Verified findings <textarea name="diagnosis" maxLength={1000} required /></label>
          <label>Treatment recommendations <textarea name="treatment" maxLength={2000} required /></label>
          <button type="submit" className="btn btn-primary" disabled={busy}>Sign findings</button>
        </form>}
      </BookingCard>;
    })}
  </main>;
}
