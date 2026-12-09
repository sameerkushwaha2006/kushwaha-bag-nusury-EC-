import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ownerAPI } from '../../services/api';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export default function OwnerOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    ownerAPI.get('/owner/overview', { signal: controller.signal }).then(({ data }) => setStats(data.stats))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);

  return <div className="work-page">
    <h1 className="page-title">Operations overview</h1>
    {error && <p role="alert">Could not load the overview. <button className="btn btn-outline" onClick={() => retry(attempt + 1)}>Try again</button></p>}
    {!error && !stats && <p role="status">Loading overview…</p>}
    {stats && <div className="overview-metrics">
      {[
        ['Orders today', stats.todayOrders], ['Open orders', stats.pendingOrders],
        ['Online revenue today', currency.format(stats.todayRevenue)], ['Low-stock products', stats.lowStock],
      ].map(([label, value]) => <article className="overview-metric" key={label}><h2>{label}</h2><strong>{value}</strong></article>)}
    </div>}
    <div className="work-actions"><Link className="btn btn-primary" to="/owner/tasks">Staff assignments</Link><Link className="btn btn-outline" to="/owner/products">Product catalogue</Link></div>
  </div>;
}
