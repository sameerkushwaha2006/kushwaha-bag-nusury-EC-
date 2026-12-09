import { useEffect, useState } from 'react';
import './maliBookings.css';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const indiaDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
const money = amount => currency.format(amount / 100);
const methods = { cash: 'Cash', offline_upi: 'Offline UPI', bank_transfer: 'Bank transfer' };
const kinds = { rent: 'Rent', utilities: 'Utilities', payroll: 'Payroll', transport: 'Transport', operations: 'Operations', other: 'Other' };

function Field({ name, label, type = 'text', value, options, optional = false, maxLength = 150 }) {
  const props = { name, defaultValue: value, required: !optional, maxLength };
  return <label>{label}{options ? <select {...props}>
    <option value="">Select</option>
    {Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select> : <input {...props} type={type} {...(type === 'number' && { min: 0, step: '0.01' })} />}</label>;
}

function Form({ busy, submit, label, children, reset = true }) {
  const [key, setKey] = useState(() => crypto.randomUUID());
  return <form className="booking-fields" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries([...new FormData(form)].map(([name, value]) => [
      name, ['subtotal', 'tax', 'rupees'].includes(name) ? Number(value) : value,
    ]));
    if (await submit({ ...data, key })) {
      if (reset) form.reset();
      setKey(crypto.randomUUID());
    }
  }}>
    {children}
    <button type="submit" className="btn btn-primary" disabled={busy}>{label}</button>
  </form>;
}

function SupplierFields({ supplier }) {
  return <>
    <Field name="name" label="Supplier name" value={supplier?.name} />
    <Field name="phone" label="Phone" type="tel" value={supplier?.phone} optional maxLength={30} />
    <Field name="email" label="Email" type="email" value={supplier?.email} optional maxLength={200} />
    <Field name="address" label="Address" value={supplier?.address} optional maxLength={500} />
    <Field name="gstin" label="GSTIN" value={supplier?.gstin} optional maxLength={15} />
  </>;
}

const reportColumns = { receipts: 'Receipts', refunds: 'Refunds', discounts: 'Discounts', outgoings: 'Outgoings', net: 'Cash result' };

function CashReport({ api, prefix, busy, run }) {
  const today = indiaDate.format(new Date());
  const [summary, setSummary] = useState(null);

  async function download() {
    const { from, through, group } = summary;
    const { data } = await api.get(prefix + '/reports', { params: { from, through, group, format: 'csv' }, responseType: 'blob' });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nursery-cash-report-' + from + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section>
    <h2>Cash-basis income and expenses</h2>
    <Form busy={busy} label="Run report" reset={false} submit={body => run(async () => {
      const { key, ...params } = body;
      const { data } = await api.get(prefix + '/reports', { params });
      setSummary(data);
    })}>
      <Field name="from" label="From (IST)" type="date" value={today.slice(0, 8) + '01'} />
      <Field name="through" label="Through (IST)" type="date" value={today} />
      <Field name="group" label="Group by" options={{ day: 'Day', month: 'Month', year: 'Year' }} value="day" />
    </Form>
    {summary && <>
      <dl>{Object.entries(reportColumns).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{money(summary.totals[key])}</dd></div>)}</dl>
      <p>Operating totals exclude sandbox payments. Receipts already reflect discounts.</p>
      <p>Supplier payments and recorded expenses enter this report on the date paid.</p>
      <div className="table-wrap"><table>
        <thead><tr><th>Period</th><th>Source</th><th>Method</th>{Object.values(reportColumns).map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{summary.rows.map(row => <tr key={[row.period, row.source, row.method].join(':')}>
          <td>{row.period}</td><td>{row.source.replaceAll('_', ' ')}</td><td>{(methods[row.method] || row.method.replaceAll('_', ' '))}</td>
          {Object.keys(reportColumns).map(key => <td key={key}>{money(row[key])}</td>)}
        </tr>)}</tbody>
      </table></div>
      <button className="btn btn-outline" type="button" onClick={() => run(download)} disabled={busy}>Export report CSV</button>
    </>}
  </section>;
}

export default function Accounting({ api, prefix, owner = false }) {
  const [lists, setLists] = useState({});
  const [profile, setProfile] = useState(undefined);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  async function load(name, before) {
    const { data } = await api.get(prefix + '/' + name, { params: { before } });
    setLists(previous => ({ ...previous, [name]: {
      next: data.next, rows: before ? [...previous[name].rows, ...data[name]] : data[name],
    } }));
  }
  async function reload() {
    await Promise.all(['suppliers', 'purchases', 'expenses'].map(name => load(name)));
  }
  useEffect(() => {
    const controller = new AbortController();
    const names = ['suppliers', 'purchases', 'expenses', 'profile'];
    Promise.all(names.map(name => api.get(prefix + '/' + name, { signal: controller.signal })))
      .then(results => {
        setLists(Object.fromEntries(names.slice(0, 3).map((name, index) => [name, { rows: results[index].data[name], next: results[index].data.next }])));
        setProfile(results[3].data.profile);
      }).catch(() => { if (!controller.signal.aborted) setError('Could not load accounting.'); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [api, prefix]);

  async function run(action) {
    setBusy(true);
    setError('');
    try { await action(); return true; }
    catch (reason) { setError(reason.response?.data?.message || 'Could not save the accounting record.'); return false; }
    finally { setBusy(false); }
  }
  const post = path => data => run(async () => { await api.post(prefix + path, data); await reload(); });
  const more = name => lists[name]?.next && <button className="btn btn-outline" type="button" disabled={busy}
    onClick={() => run(() => load(name, lists[name].next))}>Load more {name}</button>;
  const suppliers = lists.suppliers?.rows || [];

  return <main className="booking-page">
    <h1 className="page-title">Suppliers and accounting</h1>
    {error && <p role="alert">{error}</p>}
    {owner && profile !== undefined && <details><summary>Business and GST settings</summary>
      <Form label="Save business details" busy={busy} reset={false} submit={body => run(async () => {
        const { data } = await api.put(prefix + '/profile', body);
        setProfile(data.profile);
      })}>
        <Field name="legalName" label="Registered business name" value={profile?.legalName} />
        <Field name="address" label="Business address" value={profile?.address} maxLength={500} />
        <Field name="gstin" label="GSTIN, if registered" value={profile?.gstin} optional maxLength={15} />
        <Field name="stateCode" label="GST state code" value={profile?.stateCode} optional maxLength={2} />
      </Form>
    </details>}
    <section><h2>Suppliers</h2>
      <details><summary>Add a supplier</summary><Form label="Save supplier" busy={busy} submit={post('/suppliers')}><SupplierFields /></Form></details>
      {suppliers.map(supplier => <details key={supplier._id}><summary>{supplier.name} · {money(supplier.outstanding)} outstanding{!supplier.active && ' · Archived'}</summary>
        <Form label="Update supplier" reset={false} busy={busy} submit={body => run(async () => {
          await api.put(prefix + '/suppliers/' + supplier._id, { ...body, active: body.active === 'yes' });
          await reload();
        })}>
          <SupplierFields supplier={supplier} />
          <Field name="active" label="Accept new purchase bills" options={{ yes: 'Active', no: 'Archived' }} value={supplier.active ? 'yes' : 'no'} />
        </Form>
      </details>)}
      {more('suppliers')}
    </section>
    <section><h2>Purchase bills</h2>
      <details><summary>Record a supplier bill</summary>
        <Form label="Record purchase bill" busy={busy} submit={post('/purchases')}>
          <Field name="supplier" label="Supplier" options={Object.fromEntries(suppliers.filter(item => item.active).map(item => [item._id, item.name]))} />
          <Field name="reference" label="Supplier invoice reference" />
          <Field name="day" label="Invoice date" type="date" value={indiaDate.format(new Date())} />
          <Field name="description" label="Items or services purchased" maxLength={1000} />
          <Field name="subtotal" label="Before tax (₹)" type="number" />
          <Field name="tax" label="GST on supplier bill (₹)" type="number" value={0} />
        </Form>
      </details>
      {lists.purchases?.rows.map(purchase => <details key={purchase._id}>
        <summary>{purchase.supplier?.name} · {purchase.reference} · {money(purchase.outstanding)} due</summary>
        <p>{purchase.day} · {purchase.description}</p><p>Total {money(purchase.total)} · GST {money(purchase.tax)}</p>
        {purchase.payments.map(payment => <p key={payment.key}>{money(payment.amount)} · {methods[payment.method]} · {payment.reference}</p>)}
        {purchase.outstanding > 0 && <Form label="Record supplier payment" busy={busy} submit={post('/purchases/' + purchase._id + '/payments')}>
          <Field name="rupees" label="Payment (₹)" type="number" />
          <Field name="method" label="Method" options={methods} />
          <Field name="reference" label="Payment reference" />
        </Form>}
      </details>)}
      {more('purchases')}
    </section>
    <section><h2>Expenses</h2>
      <details><summary>Record an expense</summary><Form label="Record expense" submit={post('/expenses')} busy={busy}>
        <Field name="kind" label="Category" options={kinds} />
        <Field name="description" label="Description" maxLength={500} />
        <Field name="rupees" label="Paid (₹)" type="number" />
        <Field name="method" label="Method" options={methods} />
        <Field name="reference" label="Receipt reference" />
      </Form></details>
      {lists.expenses?.rows.map(expense => <p key={expense._id}>{kinds[expense.kind]} · {expense.description} · {money(expense.amount)} · {expense.reference}</p>)}
      {more('expenses')}
    </section>
    <CashReport api={api} prefix={prefix} busy={busy} run={run} />
  </main>;
}
