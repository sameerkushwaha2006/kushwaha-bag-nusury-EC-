import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import './maliBookings.css';

function Answer({ answer }) {
  if (!answer?.text) return null;
  return <div>
    <p>{answer.text}</p>
    <Link to={answer.href}>{answer.source}</Link>
  </div>;
}

function Ask({ api, prefix, busy, run, show, refresh }) {
  const [question, setQuestion] = useState('');
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [answer, setAnswer] = useState(null);
  const [notice, setNotice] = useState('');

  async function openTicket() {
    const { data } = await api.post(prefix, { question, key });
    show(data.ticket);
    setNotice('Your ticket was sent to the nursery.');
    await refresh();
  }

  return <section>
    <h2>Ask the nursery</h2>
    <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      run(async () => {
        setNotice('');
        const { data } = await api.post(prefix + '/ask', { question });
        setAnswer(data.answer);
        if (data.needsHuman) await openTicket();
      });
    }}>
      <label>What can we help with? <textarea value={question} maxLength={500} required
        onChange={event => {
          setQuestion(event.target.value);
          setKey(crypto.randomUUID());
          setAnswer(null);
          setNotice('');
        }} /></label>
      <button className="btn btn-primary" type="submit" disabled={busy}>Get an answer</button>
      <button className="btn btn-outline" type="button" disabled={busy || !question.trim()} onClick={() => run(openTicket)}>Ask a person</button>
    </form>
    {answer && <Answer answer={answer} />}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

function Thread({ ticket, busy, owner, staff, reply, resolve, retry }) {
  return <article className="work-task">
    <header><h2>{ticket.summary}</h2><span className="work-status">{ticket.status}</span></header>
    <Answer answer={ticket.assistantAnswer} />
    <ol>{ticket.messages.map(message => <li key={message._id}>
      <strong>{message.role === 'customer' ? 'Customer' : 'Nursery support'}</strong>
      <p>{message.text}</p>
    </li>)}</ol>
    {ticket.status !== 'resolved' && <form className="booking-fields" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      if (await reply(new FormData(form).get('text'))) form.reset();
    }}>
      <label>Reply <textarea name="text" maxLength={2000} required /></label>
      <button className="btn btn-primary" type="submit" disabled={busy}>Send reply</button>
    </form>}
    {staff && ticket.status === 'answered' &&
      <button className="btn btn-outline" type="button" disabled={busy} onClick={resolve}>Mark resolved</button>}
    {staff && ticket.notices?.map(notice => <p key={notice._id}>Email to {notice.audience} · {notice.state}{' '}
      {owner && ['pending', 'failed'].includes(notice.state) && <button type="button" className="btn btn-outline" disabled={busy}
        onClick={() => retry(notice._id)}>Retry email</button>}
    </p>)}
  </article>;
}

export default function Support({ api = customerAPI, prefix = '/customer/support', owner = false }) {
  const staff = api !== customerAPI;
  const [list, setList] = useState({ tickets: [], next: null });
  const [ticket, setTicket] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async (before, signal) => {
    const { data } = await api.get(prefix, { params: { before, status }, signal });
    setList(previous => ({ ...data, tickets: before ? [...previous.tickets, ...data.tickets] : data.tickets }));
  }, [api, prefix, status]);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    refresh(undefined, controller.signal).catch(() => {
      if (!controller.signal.aborted) setError('Could not load support tickets.');
    }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [refresh]);

  async function run(action) {
    setError('');
    setBusy(true);
    try { await action(); return true; }
    catch (reason) { setError(reason.response?.data?.message || 'Could not complete the support request.'); return false; }
    finally { setBusy(false); }
  }
  const show = id => run(async () => {
    const path = prefix + '/' + id;
    const { data } = await api.get(path);
    setTicket(data.ticket);
    if (!staff && data.ticket.unread) {
      const read = await api.post(path + '/read', { lastReplyAt: data.ticket.lastReplyAt });
      setTicket(read.data.ticket);
      await refresh();
    }
  });
  const act = (path, body) => run(async () => {
    const { data } = await api.post(prefix + '/' + ticket._id + '/' + path, body);
    setTicket(data.ticket);
    await refresh();
  });

  return <main className={'booking-page' + (staff ? '' : ' container')}>
    <h1 className="page-title">Support</h1>
    {error && <p role="alert">{error}</p>}
    {!staff && <Ask api={api} prefix={prefix} busy={busy} run={run} show={setTicket} refresh={refresh} />}
    <section>
      <h2>{staff ? 'Support tickets' : 'Your tickets'}</h2>
      {staff && <label>Ticket status <select value={status} onChange={event => setStatus(event.target.value)} disabled={busy}>
        <option value="">All</option><option value="open">Open</option><option value="answered">Answered</option><option value="resolved">Resolved</option>
      </select></label>}
      {!busy && list.tickets.length === 0 && <p>No tickets in this view.</p>}
      <ul>{list.tickets.map(item => <li key={item._id}>
        <button className="btn btn-outline" type="button" onClick={() => show(item._id)} disabled={busy}>
          {item.summary} · {item.status}{!staff && item.unread && ' · New reply'}
        </button>
      </li>)}</ul>
      {list.next && <button className="btn btn-outline" type="button" disabled={busy}
        onClick={() => run(() => refresh(list.next))}>Load older tickets</button>}
    </section>
    {ticket && <Thread key={ticket._id} ticket={ticket} busy={busy} owner={owner} staff={staff}
      reply={text => act('reply', { text })} resolve={() => act('resolve')} retry={notice => act('notices/' + notice + '/retry')} />}
  </main>;
}
