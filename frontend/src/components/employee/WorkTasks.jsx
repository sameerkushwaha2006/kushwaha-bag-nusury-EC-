import { useEffect, useRef, useState } from 'react';
import { staffAPI } from '../../services/api';

const kinds = {
  watering: ['Watering', 'सिंचाई'],
  pruning: ['Pruning', 'छँटाई'],
  fertilizing: ['Fertilizer application', 'खाद डालना'],
  maintenance: ['Plant maintenance', 'पौधों की देखभाल'],
  packing: ['Packing', 'पैकिंग'],
  counting: ['Stock count', 'स्टॉक की गिनती'],
  garden_visit: ['Garden visit', 'बगीचे का दौरा'],
  treatment: ['Plant treatment', 'पौधों का उपचार'],
  stock_issue: ['Damage or loss report', 'नुकसान की रिपोर्ट'],
};
const statuses = {
  assigned: ['Assigned', 'सौंपा गया'], started: ['In progress', 'जारी'],
  completed: ['Completed', 'पूरा'], cancelled: ['Cancelled', 'रद्द'], reported: ['Reported', 'रिपोर्ट भेजी गई'],
};

function TaskCard({ task, translate, children }) {
  return <article className="work-task">
    <header><h2>{task.title}</h2><span className="work-status">{translate(...statuses[task.status])}</span></header>
    <p className="work-meta">{translate(...kinds[task.kind])} · <time dateTime={task.day}>{task.day}</time>
      {task.assignedTo?.name && ` · ${task.assignedTo.name}`}</p>
    {task.details && <p>{task.details}</p>}
    {task.completionNote && <p>{task.completionNote}</p>}
    {children}
  </article>;
}

export function TaskPhoto({ api, path, label }) {
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const resource = useRef(null);

  useEffect(() => () => {
    resource.current?.abort();
    if (resource.current?.url) URL.revokeObjectURL(resource.current.url);
  }, []);

  async function load() {
    setBusy(true);
    setError(false);
    const controller = new AbortController();
    resource.current = controller;
    try {
      const { data } = await api.get(path, { responseType: 'blob', signal: controller.signal });
      if (!controller.signal.aborted) {
        controller.url = URL.createObjectURL(data);
        setUrl(controller.url);
      }
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }

  return url ? <img className="work-photo" src={url} alt={label} />
    : <><button className="btn btn-outline" type="button" disabled={busy} onClick={load}>{label}</button>
      {error && <p role="alert">Photo could not be loaded.</p>}</>;
}

function useTaskList(api, prefix, day) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState('');
  const [version, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get(prefix, { params: day ? { day } : undefined, signal: controller.signal }).then(({ data }) => {
      setRecords(data);
      setError('');
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || 'Tasks could not be loaded.');
    });
    return () => controller.abort();
  }, [api, prefix, day, version]);
  return { records, error, refresh: () => refresh(value => value + 1) };
}

const english = text => text;
export function SupervisorTasks({ api, prefix }) {
  const [day, setDay] = useState('');
  const { records, error: loadError, refresh } = useTaskList(api, prefix, day);
  const [staff, setStaff] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get(prefix + '/assignees', { signal: controller.signal }).then(({ data }) => setStaff(data.staff))
      .catch(() => { if (!controller.signal.aborted) setError('Staff list could not be loaded.'); });
    return () => controller.abort();
  }, [api, prefix]);

  async function assign(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      await api.post(prefix, Object.fromEntries(new FormData(form)));
      const assignedDay = new FormData(form).get('day');
      form.reset();
      if (assignedDay !== records?.day) setDay(assignedDay);
      else refresh();
    } catch (err) { setError(err.response?.data?.message || 'Task could not be assigned.'); }
    finally { setBusy(false); }
  }

  async function change(task, status) {
    setBusy(true);
    setError('');
    try {
      await api.patch(`${prefix}/${task._id}/status`, { status });
      refresh();
    } catch (err) { setError(err.response?.data?.message || 'Task could not be updated.'); }
    finally { setBusy(false); }
  }

  return <div className="work-page">
    <h1 className="page-title">Staff assignments</h1>
    {(error || loadError) && <p role="alert">{error || loadError}</p>}
    {loadError && <button className="btn btn-outline" onClick={refresh}>Try again</button>}
    {records && <form className="work-form" onSubmit={assign}>
      <label>Task<input className="form-control" name="title" maxLength={120} required /></label>
      <label>Type<select className="form-control" name="kind">
        {Object.entries(kinds).filter(([key]) => key !== 'stock_issue').map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Assign to<select className="form-control" name="assignedTo" required>
        <option value="">Select active staff</option>
        {staff.map(account => <option key={account._id} value={account._id}>{account.name}</option>)}
      </select></label>
      <label>Date (India)<input className="form-control" type="date" name="day" key={records.day} defaultValue={records.day} required /></label>
      <label className="work-wide">Instructions<textarea className="form-control" name="details" maxLength={1000} /></label>
      <button className="btn btn-primary" disabled={busy || !staff.length}>Assign task</button>
    </form>}
    <h2>Assignments by date</h2>
    {records && <label>View date<input className="form-control" type="date" value={day || records.day}
      onChange={event => setDay(event.target.value)} /></label>}
    {!records && !loadError && <p role="status">Loading assignments…</p>}
    {records?.tasks.length === 0 && <p>No assignments for this date.</p>}
    <div className="work-list">
      {records?.tasks.map(task => <TaskCard key={task._id} task={task} translate={english}>
        <div className="work-actions">
          {task.hasPhoto && <TaskPhoto api={api} path={`${prefix}/${task._id}/photo`} label="View task photo" />}
          {task.status === 'reported' && <button className="btn btn-primary" disabled={busy} onClick={() => change(task, 'completed')}>Resolve report</button>}
          {['assigned', 'started'].includes(task.status) && <button className="btn btn-outline" disabled={busy} onClick={() => {
            if (window.confirm('Cancel this task?')) void change(task, 'cancelled');
          }}>Cancel task</button>}
        </div>
      </TaskCard>)}
    </div>
  </div>;
}

export function StaffTasks() {
  const [hindi, setHindi] = useState(false);
  const translate = (en, hi) => hindi ? hi : en;
  const { records, error: loadError, refresh } = useTaskList(staffAPI, '/staff/tasks');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function submit(event, task, status) {
    event?.preventDefault();
    const form = event?.currentTarget;
    setBusy(true);
    setError('');
    setNote('');
    try {
      if (!task) await staffAPI.post('/staff/tasks/stock-issues', new FormData(form));
      else {
        const data = form ? new FormData(form) : { status };
        if (form) data.set('status', status);
        await staffAPI.patch(`/staff/tasks/${task._id}/status`, data);
      }
      form?.reset();
      setNote('saved');
      refresh();
    } catch (err) { setError(err.response?.data?.message || translate('Your update could not be saved.', 'अपडेट सेव नहीं हो सका।')); }
    finally { setBusy(false); }
  }

  return <div className="work-page" lang={hindi ? 'hi' : 'en'}>
    <header className="work-heading"><h1 className="page-title">{translate('My work', 'मेरा काम')}</h1>
      <button className="btn btn-outline" type="button" onClick={() => setHindi(value => !value)}>{hindi ? 'English' : 'हिन्दी'}</button>
    </header>
    {(error || loadError) && <p role="alert">{error || loadError}</p>}
    {loadError && <button className="btn btn-outline" onClick={refresh}>{translate('Try again', 'फिर कोशिश करें')}</button>}
    {note && <p role="status">{translate('Update saved.', 'अपडेट सेव हो गया।')}</p>}
    {!records && !loadError && <p role="status">{translate('Loading work…', 'काम लोड हो रहा है…')}</p>}
    {records && <button className="btn btn-outline" onClick={refresh}>{translate('Refresh work', 'काम की सूची अपडेट करें')}</button>}
    {records?.tasks.length === 0 && <p>{translate('No work assigned today.', 'आज कोई काम नहीं सौंपा गया।')}</p>}
    <div className="work-list">
      {records?.tasks.map(task => <TaskCard key={task._id} task={task} translate={translate}>
        {task.status === 'assigned' && <button className="btn btn-primary" disabled={busy} onClick={() => submit(null, task, 'started')}>{translate('Start task', 'काम शुरू करें')}</button>}
        {task.status === 'started' && <form className="work-form" onSubmit={event => submit(event, task, 'completed')}>
          <label>{translate('Completion note', 'काम का विवरण')}<textarea className="form-control" name="completionNote" maxLength={1000} /></label>
          <label>{translate('Photo (optional)', 'फ़ोटो (वैकल्पिक)')}<input className="form-control" type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
          <button className="btn btn-primary" disabled={busy}>{translate('Complete task', 'काम पूरा करें')}</button>
        </form>}
        {task.hasPhoto && <TaskPhoto api={staffAPI} path={`/staff/tasks/${task._id}/photo`} label={translate('View task photo', 'काम की फ़ोटो देखें')} />}
      </TaskCard>)}
    </div>
    <details className="work-task">
      <summary>{translate('Report damage or plant loss', 'नुकसान या सूखे पौधे की रिपोर्ट करें')}</summary>
      <form className="work-form" onSubmit={event => submit(event)}>
        <label>{translate('What happened?', 'क्या हुआ?')}<input className="form-control" name="title" maxLength={120} required /></label>
        <label>{translate('Details', 'विवरण')}<textarea className="form-control" name="details" maxLength={1000} /></label>
        <label>{translate('Photo (optional)', 'फ़ोटो (वैकल्पिक)')}<input className="form-control" type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
        <button className="btn btn-primary" disabled={busy}>{translate('Send report', 'रिपोर्ट भेजें')}</button>
      </form>
    </details>
  </div>;
}
