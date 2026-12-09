import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ownerAPI } from '../../services/api';
import EmployeeLayout from '../../components/employee/EmployeeLayout';

const navigation = [
  { to: '/owner/overview', icon: '📊', label: 'Overview' },
  { to: '/owner/delivery', icon: '⇄', label: 'Delivery & pickup' },
  { to: '/owner/pos', icon: '₹', label: 'Point of sale' },
  { to: '/owner/orders', icon: '📦', label: 'Orders' },
  { to: '/owner/coupons', icon: '🎁', label: 'Coupons' },
  { to: '/owner/consultations', icon: '♧', label: 'Plant Doctor' },
  { to: '/owner/garden-projects', icon: '♧', label: 'Garden projects' },
  { to: '/owner/plant-guide', icon: '♧', label: 'Plant references' },
  { to: '/owner/support', icon: '☏', label: 'Support' },
  { to: '/owner/demand', icon: '📈', label: 'Demand and restocking' },
  { to: '/owner/accounting', icon: '₹', label: 'Accounting' },
  { to: '/owner/payments', icon: '₹', label: 'Sandbox payments' },
  { to: '/owner/bookings', icon: '♧', label: 'Mali bookings' },
  { to: '/owner/tasks', icon: '✓', label: 'Assignments' },
  { to: '/owner/employees', icon: '👥', label: 'Employees' },
  { to: '/owner/inventory', icon: '📋', label: 'Inventory ledger' },
  { to: '/owner/products', icon: '🪴', label: 'Products' },
  { to: '/owner/categories', icon: '🌿', label: 'Categories' },
];
const managerPermissions = { reports: 'Reports', orders: 'Orders', customers: 'Customers', inventory: 'Inventory', notifications: 'Notifications', catalogue: 'Catalogue', pricing: 'Pricing', tasks: 'Assignments', archiveProducts: 'Archive products', pos: 'Point of sale', posReturns: 'POS returns', coupons: 'Coupons', bookings: 'Mali bookings', plantDoctor: 'Plant Doctor', gardenProjects: 'Garden projects', accounting: 'Accounting', support: 'Support' };
const staffPermissions = { manageProducts: 'Products', manageOrders: 'Orders', manageStock: 'Stock', manageCoupons: 'Coupons' };

export function OwnerLoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { data } = await ownerAPI.post('/owner/login', fields);
      sessionStorage.setItem('ownerToken', data.token);
      navigate('/owner/overview', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Owner sign-in is unavailable.');
    } finally { setBusy(false); }
  }

  return (
    <main className="storefront-auth">
      <section className="portal-auth-panel">
      <h1 className="page-title">Owner sign-in</h1>
      <form onSubmit={signIn} style={{ maxWidth: 400 }}>
        <label className="form-group">Email<input className="form-control" type="email" name="email" autoComplete="username" required /></label>
        <label className="form-group">Password<input className="form-control" type="password" name="password" autoComplete="current-password" required /></label>
        <label className="form-group">Authenticator code<input className="form-control" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>Sign in</button>
      </form>
      </section>
    </main>
  );
}

export function OwnerLayout() {
  const [account, setAccount] = useState(undefined);
  const [failure, setFailure] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!sessionStorage.getItem('ownerToken')) { setAccount(null); return; }
    const controller = new AbortController();
    ownerAPI.get('/owner/me', { signal: controller.signal }).then(({ data }) => setAccount(data.owner)).catch(error => {
      if (controller.signal.aborted) return;
      if ([401, 403].includes(error.response?.status)) {
        sessionStorage.removeItem('ownerToken');
        setAccount(null);
      } else setFailure(true);
    });
    return () => controller.abort();
  }, [attempt]);

  function logout() {
    const request = ownerAPI.post('/owner/logout', {}, { timeout: 5000, headers: { Authorization: `Bearer ${sessionStorage.getItem('ownerToken')}` } });
    sessionStorage.removeItem('ownerToken');
    request.catch(error => {
      if (error.response?.status !== 401) window.alert('Signed out on this device. Server sign-out could not be confirmed.');
    });
  }

  if (failure) return <main className="container page-wrap"><p role="alert">Owner workspace could not load.</p>
    <button className="btn btn-outline" onClick={() => { setFailure(false); retry(attempt + 1); }}>Try again</button>
  </main>;
  if (account === undefined) return <p role="status">Loading Owner workspace…</p>;
  if (account === null) return <Navigate to="/owner/login" replace />;
  return <EmployeeLayout title="Owner workspace" account={account} links={navigation} logout={logout} loginPath="/owner/login" />;
}

export function OwnerEmployeesPage() {
  const [employees, setEmployees] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState('');
  const [attempt, retry] = useState(0);
  const navigate = useNavigate();

  function report(error) {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('ownerToken');
      navigate('/owner/login', { replace: true });
    } else setError(error.response?.data?.message || 'Employee request could not be completed.');
  }

  useEffect(() => {
    const controller = new AbortController();
    ownerAPI.get('/owner/employees', { signal: controller.signal }).then(({ data }) => setEmployees(data.employees))
      .catch(err => { if (!controller.signal.aborted) report(err); });
    return () => controller.abort();
  }, [attempt]);

  async function addEmployee(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    setInvite('');
    try {
      const { data } = await ownerAPI.post('/owner/employees', Object.fromEntries(new FormData(form)));
      setEmployees(records => [...(records || []), data.employee]);
      setInvite(`${window.location.origin}/employees/activate#${data.token}`);
      form.reset();
    } catch (err) { report(err); }
    finally { setBusy(false); }
  }

  async function updateEmployee(record, changes) {
    setBusy(true);
    setError('');
    try {
      const { data } = await ownerAPI.patch(`/owner/employees/${record.role}/${record._id}`, changes);
      setEmployees(records => records.map(item => item._id === record._id ? data.employee : item));
    } catch (err) { report(err); }
    finally { setBusy(false); }
  }

  async function resetInvitation(record) {
    if (record.isActive && !window.confirm('Sign out this employee and require a new password?')) return;
    setBusy(true);
    setInvite('');
    setError('');
    try {
      const { data } = await ownerAPI.post(`/owner/employees/${record.role}/${record._id}/invitation`);
      setEmployees(records => records.map(item => item._id === record._id ? data.employee : item));
      setInvite(`${window.location.origin}/employees/activate#${data.token}`);
    } catch (err) { report(err); }
    finally { setBusy(false); }
  }

  return (
    <>
      <h1 className="page-title">Employees</h1>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={addEmployee} style={{ maxWidth: 480, marginBlock: 24 }}>
        <h2>Invite employee</h2>
        <label className="form-group">Name<input className="form-control" name="name" maxLength={100} required /></label>
        <label className="form-group">Email<input className="form-control" name="email" type="email" required /></label>
        <label className="form-group">Role<select className="form-control" name="role"><option value="staff">Staff</option><option value="manager">Manager</option></select></label>
        <button className="btn btn-primary" disabled={busy}>Create invitation</button>
      </form>
      {invite && <label className="form-group">Private activation link
        <input className="form-control" value={invite} readOnly onFocus={event => event.target.select()} />
        Share this link directly with the employee. It expires in 24 hours.
      </label>}
      {employees === null && (error
        ? <button className="btn btn-outline" onClick={() => { setError(''); retry(attempt + 1); }}>Try again</button>
        : <p role="status">Loading employees…</p>)}
      {employees?.length === 0 && <p>No employees yet.</p>}
      {employees?.map(record => (
        <article key={record._id} style={{ borderTop: '1px solid var(--border)', paddingBlock: 16, overflowWrap: 'anywhere' }}>
          <h2>{record.name}</h2>
          <p>{record.email} · {record.role} · {record.pending ? 'Activation pending' : record.isActive ? 'Active' : 'Inactive'}</p>
          {!record.pending && <button className="btn btn-outline" disabled={busy} onClick={() => updateEmployee(record, { isActive: !record.isActive })}>
            {record.isActive ? 'Deactivate' : 'Reactivate'}
          </button>}
          <button className="btn btn-outline" disabled={busy} onClick={() => resetInvitation(record)}>
            {record.pending ? 'Replace invitation' : 'Reset password'}
          </button>
          {<fieldset style={{ padding: 12, marginTop: 10 }} disabled={busy}>
            <legend>Permissions</legend>
            {Object.entries(record.role === 'staff' ? staffPermissions : managerPermissions).map(([key, label]) => <label key={key} style={{ display: 'block' }}>
              <input type="checkbox" checked={record.permissions ? Boolean(record.permissions[key]) : record.role === 'manager'}
                onChange={event => updateEmployee(record, { permissions: record.role === 'staff' ? { [key]: event.target.checked }
                  : { ...Object.fromEntries(Object.keys(managerPermissions).map(permission => [permission, record.permissions ? Boolean(record.permissions[permission]) : true])), [key]: event.target.checked } })} /> {label}
            </label>)}
          </fieldset>}
          {record.role === 'manager' && <details style={{ marginTop: 12 }}>
            <summary>Coupon limits</summary>
            <form className="work-form" onSubmit={event => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              void updateEmployee(record, { couponLimits: { maxPercent: Number(values.get('percent')), maxAmount: Number(values.get('amount')) } });
            }}>
              <label>Maximum percentage<input className="form-control" name="percent" type="number" min="0" max="100" step="0.01"
                defaultValue={record.couponLimits?.maxPercent ?? ''} required /></label>
              <label>Maximum discount (₹)<input className="form-control" name="amount" type="number" min="0" step="0.01"
                defaultValue={record.couponLimits?.maxAmount ?? ''} required /></label>
              <button className="btn btn-outline" disabled={busy}>Save coupon limits</button>
            </form>
          </details>}
        </article>
      ))}
    </>
  );
}

export function EmployeeActivationPage() {
  const [token] = useState(() => window.location.hash.slice(1));
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (token) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [token]);

  async function activate(event) {
    event.preventDefault();
    const { password, confirmation } = Object.fromEntries(new FormData(event.currentTarget));
    if (password !== confirmation) { setError('Passwords do not match.'); return; }
    setBusy(true);
    setError('');
    try { await ownerAPI.post('/employees/activate', { token, password }); setDone(true); }
    catch (err) { setError(err.response?.data?.message || 'Activation is unavailable.'); }
    finally { setBusy(false); }
  }

  return <main className="container page-wrap">
    <h1 className="page-title">Activate employee account</h1>
    {done ? <p>Account activated. Continue to <Link to="/staff/login">Staff sign-in</Link> or <Link to="/manager/login">Manager sign-in</Link>.</p>
      : !token ? <p>Open the private invitation link from the Owner.</p>
      : <form onSubmit={activate} style={{ maxWidth: 400 }}>
        <label className="form-group">New password<input className="form-control" type="password" name="password" minLength={12} autoComplete="new-password" required /></label>
        <label className="form-group">Confirm password<input className="form-control" type="password" name="confirmation" minLength={12} autoComplete="new-password" required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>Activate account</button>
      </form>}
  </main>;
}
