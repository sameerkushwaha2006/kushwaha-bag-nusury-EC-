import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { customerAPI } from '../../services/api';

let sdkRequest;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  sdkRequest ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => { script.remove(); reject(new Error('Google sign-in could not load')); };
    document.head.append(script);
  }).catch(error => { sdkRequest = undefined; throw error; });
  return sdkRequest;
}

export default function GoogleCustomerSignIn({ linking = false, onSuccess, onExistingAccount }) {
  const [configured, setConfigured] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [registration, setRegistration] = useState(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [linked, setLinked] = useState(false);
  const heading = useRef(null);
  const { hash } = useLocation();
  const passwordRef = useRef('');
  const callback = useRef(onSuccess);
  const button = useRef(null);
  callback.current = onSuccess;

  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get('/customer/auth/google/config', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setConfigured(Boolean(data.clientId)); }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (linking && configured && hash === '#google-sign-in') heading.current?.focus();
  }, [linking, configured, hash]);

  async function submitGoogle(payload) {
    setBusy(true);
    setError('');
    try {
      const { data } = await customerAPI.post(`/customer/auth/google/${linking ? 'link' : 'login'}`,
        linking ? { ...payload, currentPassword: passwordRef.current } : payload);
      if (linking) {
        setLinked(true);
        setPassword('');
        passwordRef.current = '';
      } else callback.current(data);
    } catch (err) {
      if (!linking && err.response?.status === 409 &&
          err.response.data?.message === 'Sign in with your password and link Google from your profile' && onExistingAccount) {
        onExistingAccount();
      } else if (err.response?.data?.phoneRequired) setRegistration(payload);
      else {
        setRegistration(null);
        setStarted(false);
        setError(err.response?.data?.message || 'Google sign-in could not be completed.');
      }
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!started) return;
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([loadGoogle(), customerAPI.get('/customer/auth/google/config', config),
      customerAPI.post('/customer/auth/google/challenge', {}, config)]).then(([google, client, challenge]) => {
      if (controller.signal.aborted || !button.current) return;
      const nonce = challenge.data.nonce;
      google.initialize({
        client_id: client.data.clientId,
        nonce,
        callback: result => {
          if (!controller.signal.aborted) void submitGoogle({ nonce, credential: result.credential });
        },
      });
      button.current.replaceChildren();
      google.renderButton(button.current, { theme: 'outline', text: linking ? 'continue_with' : 'signin_with', size: 'large' });
    }).catch(() => {
      if (!controller.signal.aborted) {
        setError('Google sign-in could not load. Try again.');
        setStarted(false);
      }
    });
    return () => controller.abort();
  }, [started, linking]);

  if (!configured) return null;
  return <section id={linking ? 'google-sign-in' : undefined}
    className={linking ? 'google-settings card' : undefined}
    style={{ marginBlock: 16 }} aria-label={linking ? 'Link Google sign-in' : 'Google sign-in'}>
    {linking && <h2 ref={heading} tabIndex={-1}>Google sign-in</h2>}
    {linking && !linked && <p>Enter your current password, then choose the Google account with your verified customer email.</p>}
    {error && <p className="alert alert-error" role="alert">{error}</p>}
    {linked ? <p role="status">Google account linked. You can use Google the next time you sign in.</p> : registration ? <form onSubmit={event => { event.preventDefault(); void submitGoogle({ ...registration, phone }); }}>
      <label className="form-group">Phone number<input className="form-control" type="tel" pattern="[0-9]{10}" autoComplete="tel-national" value={phone} onChange={event => setPhone(event.target.value)} required /></label>
      <button className="btn btn-primary" disabled={busy}>Create customer account</button>
    </form> : <>
      {linking && <label className="form-group">Current password to link Google<input className="form-control" type="password" autoComplete="current-password" value={password} onChange={event => {
        passwordRef.current = event.target.value;
        setPassword(event.target.value);
      }} /></label>}
      {!started && <button type="button" className="btn btn-outline" disabled={linking && !password} onClick={() => setStarted(true)}>
        {linking ? 'Link Google account' : 'Continue with Google'}
      </button>}
      {started && <div ref={button} />}
    </>}
  </section>;
}
