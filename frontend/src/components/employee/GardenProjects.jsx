import SandboxPayment from '../common/SandboxPayment';
import { useSandboxPayments } from '../../services/sandboxPayments';
import { useCallback, useEffect, useState } from 'react';
import { customerAPI } from '../../services/api';
import { TaskPhoto } from './WorkTasks';
import './maliBookings.css';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const money = paise => currency.format(paise / 100);
const errorMessage = error => error.response?.data?.message || 'The project service is unavailable.';
const hasPayment = (project, kind) => project.payments.some(row => row.kind === kind && !row.refundedAt);
const numeric = ['budget', 'fee', 'materials', 'labour', 'transport', 'advance', 'rupees'];

function Field({ name, label, type = 'text', value, optional = false, choices, maxLength = 120 }) {
  const props = { name, defaultValue: value, required: !optional, maxLength };
  let field = <input {...props} type={type} {...(type === 'number' && { min: 0, step: '0.01', max: 10000000 })} />;
  if (choices) field = <select {...props}>
    <option value="">Choose an option</option>
    {choices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
  </select>;
  if (type === 'textarea') field = <textarea {...props} />;
  return <label>{label}{field}</label>;
}

function Amount({ name, label, value }) {
  return <Field name={name} label={label + ' (₹)'} type="number" value={value == null ? undefined : value / 100} />;
}

function ProjectForm({ label, busy, submit, children, upload = false, preserve = false }) {
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  return <form className="booking-fields" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = upload ? data : Object.fromEntries(Array.from(data, ([name, value]) => [
      name, numeric.includes(name) && typeof form.elements[name]?.valueAsNumber === 'number' ? Number(value) : value,
    ]));
    if (!upload) body.key = requestKey;
    if (await submit(body)) {
      if (!preserve) form.reset();
      setRequestKey(crypto.randomUUID());
    }
  }}>
    {children}
    <button type="submit" className="btn btn-primary" disabled={busy}>{label}</button>
  </form>;
}

function useProjects(api, prefix) {
  const [records, setRecords] = useState({ projects: [], next: null });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (before, signal) => {
    const { data } = await api.get(prefix, { params: { before }, signal });
    setRecords(previous => ({ ...data, projects: before ? [...previous.projects, ...data.projects] : data.projects }));
  }, [api, prefix]);

  useEffect(() => {
    const controller = new AbortController();
    load(undefined, controller.signal)
      .catch(reason => { if (!controller.signal.aborted) setError(errorMessage(reason)); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [load]);

  async function run(action) {
    setBusy(true);
    setError('');
    try { await action(); return true; }
    catch (reason) { setError(errorMessage(reason)); return false; }
    finally { setBusy(false); }
  }

  const post = (path, body) => run(async () => {
    const { data } = await api.post(prefix + path, body);
    setRecords(previous => {
      if (!path) return { ...previous, projects: [data.project, ...previous.projects] };
      return { ...previous, projects: previous.projects.map(project => project._id === data.project._id ? data.project : project) };
    });
  });
  return { ...records, busy, error, post, run, refresh: load, more: () => run(() => load(records.next)) };
}

function RequestProject({ post, busy }) {
  return <ProjectForm label="Request a garden project" submit={body => post('', body)} busy={busy} upload>
    <Field name="gardenType" label="Garden type" />
    <Field name="location" label="Site address" maxLength={500} />
    <Field name="contact" label="Contact number" type="tel" maxLength={30} />
    <Field name="space" label="Available space and dimensions" />
    <Field name="requirements" label="Your requirements" type="textarea" maxLength={1200} />
    <Field name="plants" label="Preferred plants" type="textarea" maxLength={500} optional />
    <Amount name="budget" label="Estimated budget" />
    <Field name="targetDate" label="Preferred completion date" type="date" />
    <label>Site photos (up to three) <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple /></label>
  </ProjectForm>;
}

function ProjectInvoice({ project }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="btn btn-outline" type="button" onClick={() => setOpen(!open)}>{open ? 'Close invoice' : 'View invoice'}</button>
    {open && <section className="booking-invoice">
      <h3>Kushwaha Baag Nursery</h3>
      <p>Garden project invoice {project.invoice.number}</p>
      <p>Issued {new Date(project.invoice.issuedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
      <p>{project.gardenType} · {project.location}</p>
      <dl>
        <dt>Materials</dt><dd>{money(project.quote.materials)}</dd>
        <dt>Labour</dt><dd>{money(project.quote.labour)}</dd>
        <dt>Transport</dt><dd>{money(project.quote.transport)}</dd>
        <dt>Consultation fee</dt><dd>{money(project.consultation.fee)}</dd>
        <dt>Total paid</dt><dd>{money(project.collected)}</dd>
      </dl>
      <button className="btn btn-primary" type="button" onClick={() => window.print()}>Print or save as PDF</button>
    </section>}
  </>;
}

function ProjectCard({ project, api, prefix, children }) {
  const { quote, consultation } = project;
  return <article className="work-task">
    <header><h3>{project.gardenType}</h3><span className="work-status">{project.status.replace('_', ' ')}</span></header>
    <p>{project.location} · {project.contact}</p>
    <p>{project.space} · Target {project.targetDate} · Budget {money(project.budget)}</p>
    <p>{project.requirements}</p>
    {project.plants && <p>Preferred plants · {project.plants}</p>}
    {Array.from({ length: project.photoCount }, (_, index) => <TaskPhoto key={index} api={api}
      path={prefix + '/' + project._id + '/photos/' + index} label={'View site photo ' + (index + 1)} />)}
    {consultation?.day && <p>Consultation · {consultation.day} {consultation.time} IST · {money(consultation.fee)}. {consultation.notes}</p>}
    {consultation?.review && <p>Site review · {consultation.review}</p>}
    {quote?.version && <>
      <h4>Project quotation</h4>
      <p>{quote.scope}</p>
      <p>Materials {money(quote.materials)} · Labour {money(quote.labour)} · Transport {money(quote.transport)}</p>
      <p>Total {money(quote.total)} · Advance {money(quote.advance)}</p>
    </>}
    {!!project.payments.length && <ul>{project.payments.map(row => <li key={row.kind}>{row.kind} · {money(row.amount)} · {row.reference}{row.refundedAt && ' · Refunded'}</li>)}</ul>}
    {!!project.work.length && <div><h4>Scheduled work</h4><ul>
      {project.work.map((row, index) => <li key={index}>{row.day} · {row.title}{row.materials && ' · ' + row.materials}</li>)}
    </ul></div>}
    {!!project.updates.length && <div><h4>Project updates</h4><ol>
      {project.updates.map((row, index) => <li key={index}>{row.message}</li>)}
    </ol></div>}
    {project.invoice?.number && <ProjectInvoice project={project} />}
    {children}
  </article>;
}

function QuoteForm({ project, submit, busy }) {
  return <ProjectForm label="Send quotation" submit={submit} busy={busy} preserve>
    <Field name="scope" label="Scope of work" type="textarea" maxLength={1600} value={project.quote?.scope} />
    <Amount name="materials" label="Materials" value={project.quote?.materials} />
    <Amount name="labour" label="Labour" value={project.quote?.labour} />
    <Amount name="transport" label="Transport" value={project.quote?.transport} />
    <Amount name="advance" label="Required advance" value={project.quote?.advance} />
  </ProjectForm>;
}

function ProjectOperations({ project, model, staff }) {
  const { status, quote, consultation } = project;
  const submit = action => body => model.post('/' + project._id + '/' + action, body);
  const unpaidConsultation = status === 'consultation' && consultation.fee > 0 && !hasPayment(project, 'consultation');
  const unpaidAdvance = status === 'approved' && quote.advance > 0 && !hasPayment(project, 'advance');
  const advance = project.payments.find(row => row.kind === 'advance')?.amount || 0;
  const unpaidBalance = status === 'in_progress' && quote.total > advance && !hasPayment(project, 'balance');
  const due = unpaidConsultation ? 'consultation' : unpaidAdvance ? 'advance' : unpaidBalance ? 'balance' : null;
  const maySchedule = (status === 'approved' && !unpaidAdvance) || status === 'in_progress';
  const { busy } = model;
  return <>
    {['requested', 'consultation'].includes(status) && <details open={status === 'requested'}>
      <summary>Site consultation</summary>
      <ProjectForm label="Confirm consultation" submit={submit('consultation')} busy={busy} preserve>
        <Field name="day" label="Consultation date" type="date" value={consultation?.day} />
        <Field name="time" label="Consultation time (IST)" type="time" value={consultation?.time} />
        <Amount name="fee" label="Consultation fee" value={consultation?.fee ?? 0} />
        <Field name="notes" label="Appointment notes" type="textarea" maxLength={1000} optional value={consultation?.notes} />
      </ProjectForm>
    </details>}
    {due && <ProjectForm label={'Record ' + due + ' payment'} busy={busy} submit={body => submit('payments')({ ...body, kind: due })}>
      <Field name="method" label="Payment method" choices={[{ value: 'cash', label: 'Cash' }, { value: 'offline_upi', label: 'Offline UPI' }]} />
      <Field name="reference" label="Offline payment reference" />
    </ProjectForm>}
    {status === 'consultation' && !unpaidConsultation && <ProjectForm label="Record site review" busy={busy} submit={submit('review')}>
      <Field name="notes" label="Review findings" type="textarea" maxLength={1200} />
    </ProjectForm>}
    {['reviewed', 'quoted'].includes(status) && <QuoteForm project={project} submit={submit('quote')} busy={busy} />}
    {maySchedule && <details>
      <summary>Schedule labour and materials</summary>
      <ProjectForm label="Assign project work" busy={busy} submit={submit('work')}>
        <Field name="staffId" label="Mali" choices={staff.map(person => ({ value: person._id, label: person.name }))} />
        <Field name="day" label="Work date" type="date" />
        <Field name="title" label="Work assignment" />
        <Field name="materials" label="Materials needed for this assignment" type="textarea" maxLength={1000} optional />
      </ProjectForm>
    </details>}
    {status === 'in_progress' && <ProjectForm label="Publish progress update" busy={busy} submit={submit('updates')}>
      <Field name="message" label="Customer progress update" type="textarea" maxLength={1500} />
    </ProjectForm>}
    {['approved', 'in_progress', 'completed'].includes(status) && <details>
      <summary>Costs and project margin</summary>
      <p>Payments received {money(project.collected)} · Costs {money(project.costTotal)} · Cash margin {money(project.cashMargin)}</p>
      {!!project.costs.length && <ul>{project.costs.map(row => <li key={row.key}>{row.kind} · {money(row.amount)} · {row.reference}</li>)}</ul>}
      <ProjectForm label="Record cost" busy={busy} submit={submit('costs')}>
        <Field name="kind" label="Cost type" choices={['materials', 'labour', 'transport'].map(kind => ({ value: kind, label: kind }))} />
        <Amount name="rupees" label="Cost" />
        <Field name="reference" label="Receipt or cost reference" />
      </ProjectForm>
    </details>}
    {status === 'in_progress' && !unpaidBalance && <button className="btn btn-primary" type="button" disabled={busy}
      onClick={() => submit('complete')()}>Verify work and issue invoice</button>}
  </>;
}

function CustomerProjectActions({ project, model, sandbox }) {
  const { status, consultation, quote, payments } = project;
  const advance = payments.find(row => row.kind === 'advance')?.amount || 0;
  const due = status === 'consultation' && consultation.fee >= 100 && !hasPayment(project, 'consultation') ? 'consultation'
    : status === 'approved' && quote.advance >= 100 && !hasPayment(project, 'advance') ? 'advance'
    : status === 'in_progress' && quote.total - advance >= 100 && !hasPayment(project, 'balance') ? 'balance' : null;
  return <>
    {status === 'quoted' && <button className="btn btn-primary" type="button" disabled={model.busy}
      onClick={() => model.post('/' + project._id + '/approve', { version: quote.version })}>Approve project quotation</button>}
    {sandbox && due && !payments.some(row => row.refundedAt) &&
      <SandboxPayment scope="garden" subject={project._id} kind={due} onPaid={model.refresh} disabled={model.busy} />}
  </>;
}

export default function GardenProjects({ api = customerAPI, prefix = '/customer/garden-projects' }) {
  const operations = api !== customerAPI;
  const sandbox = useSandboxPayments(!operations);
  const model = useProjects(api, prefix);
  const [staff, setStaff] = useState([]);
  const { projects, error, busy, next, more, post, run } = model;
  return <main className={'booking-page' + (operations ? '' : ' container')}>
    <h1 className="page-title">Garden development</h1>
    {error && <p role="alert">{error}</p>}
    {!operations && <RequestProject {...model} />}
    {operations && <button className="btn btn-outline" type="button" disabled={busy} onClick={() => run(async () => {
      const { data } = await api.get(prefix + '/assignees');
      setStaff(data.staff);
    })}>Load active staff</button>}
    <h2>{operations ? 'Project requests' : 'Your projects'}</h2>
    {!busy && !projects.length && <p>No garden projects.</p>}
    {projects.map(project => <ProjectCard key={project._id} project={project} api={api} prefix={prefix}>
      {operations ? <ProjectOperations project={project} model={model} staff={staff} /> : <CustomerProjectActions project={project} model={model} sandbox={sandbox} />}
    </ProjectCard>)}
    {next && <button className="btn btn-outline" type="button" disabled={busy} onClick={more}>Load older projects</button>}
  </main>;
}
