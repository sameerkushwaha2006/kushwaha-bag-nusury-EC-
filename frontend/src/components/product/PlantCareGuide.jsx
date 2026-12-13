import { useState } from 'react';
import { Link } from 'react-router-dom';
import { customerAPI } from '../../services/api';

export default function PlantCareGuide({ productId, signedIn }) {
  const [guide, setGuide] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await customerAPI.post(`/products/${productId}/care-guide`);
      setGuide(data.guide);
    } catch (error) {
      setError(error.response?.data?.message || 'Care guide load nahi hua.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-label="AI plant care guide" style={{ marginBottom: 24 }}>
      {signedIn ? (
        !guide && <button className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Guide ban raha hai…' : 'AI care guide banao'}
        </button>
      ) : <Link to="/login">AI care guide ke liye login karo</Link>}
      <div aria-live="polite">
        {error && <p>{error}</p>}
        {guide && (
          <>
            <h3>AI care guide</h3>
            <p style={{ whiteSpace: 'pre-wrap' }}>{guide}</p>
          </>
        )}
      </div>
    </section>
  );
}
