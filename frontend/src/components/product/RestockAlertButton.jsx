import { useState } from 'react';
import { Link } from 'react-router-dom';
import { customerAPI } from '../../services/api';

export default function RestockAlertButton({ id, signedIn }) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const subscribe = async () => {
    setLoading(true);
    try {
      await customerAPI.post(`/products/${id}/restock-alert`);
      setSubscribed(true);
      setMessage('We’ll email you when this plant is back in stock.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Restock subscription failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section style={{ marginBlock: 20 }}>
      {signedIn ? (
        <button className="btn btn-primary" disabled={loading || subscribed} onClick={subscribe}>Email me when available</button>
      ) : <Link to="/login">Sign in for restock alerts</Link>}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
