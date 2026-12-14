import { useEffect, useState } from 'react';
import { customerAPI } from '../../services/api';

export default function IdentifyPlantPage() {
  const [available, setAvailable] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [result, setResult] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    customerAPI.get('/products/identification')
      .then(({ data }) => setAvailable(data.available))
      .catch(() => setMessage('Could not check plant identification availability.'));
  }, []);

  const submit = async event => {
    event.preventDefault();
    if (!photo) return;
    if (photo.size > 2 * 1024 * 1024) return setMessage('Choose a photo up to 2 MB.');
    const form = new FormData();
    form.append('photo', photo);
    setLoading(true);
    setResult('');
    setMessage('');
    try {
      const { data } = await customerAPI.post('/products/identification', form);
      setResult(data.identification);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Plant identification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container page-wrap feature-page">
      <article className="feature-panel">
        <h1>Identify a plant</h1>
        {available ? (
          <form onSubmit={submit} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
            <p>Choose a clear photo of the plant. The image is sent to OpenAI to suggest possible matches.</p>
            <label>Plant photo (JPEG or PNG)
              <input className="custom-input" type="file" accept="image/jpeg,image/png" required
                onChange={event => { setPhoto(event.target.files[0]); setResult(''); setMessage(''); }} />
            </label>
            <button className="btn btn-primary" disabled={!photo || loading}>{loading ? 'Identifying…' : 'Identify plant'}</button>
          </form>
        ) : <p>Plant identification is currently unavailable.</p>}
        {message && <p role="status">{message}</p>}
        {result && <section aria-live="polite"><h2>Possible matches</h2><p style={{ whiteSpace: 'pre-wrap' }}>{result}</p></section>}
      </article>
    </main>
  );
}
