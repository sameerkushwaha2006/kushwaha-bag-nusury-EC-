import { useCallback, useEffect, useState } from 'react';
import './maliBookings.css';

const indianDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const reliableText = {
  insufficient_history: 'At least 12 complete weeks and sales in six weeks are needed.',
  insufficient_recent_sales: 'No sales in the last four complete weeks.',
  unstable: 'The recent backtest error is too high for a restock estimate.',
};

export default function DemandForecast({ api, prefix }) {
  const [leadDays, setLeadDays] = useState(14);
  const [data, setData] = useState({ items: [], next: null });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (before, signal) => {
    const result = await api.get(prefix, { params: { leadDays, before }, signal });
    setData(previous => ({ ...result.data, items: before ? [...previous.items, ...result.data.items] : result.data.items }));
  }, [api, prefix, leadDays]);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError('');
    load(undefined, controller.signal).catch(reason => {
      if (!controller.signal.aborted) setError(reason.response?.data?.message || 'Demand report unavailable.');
    }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [load]);

  return <main className="booking-page">
    <h1 className="page-title">Demand and restocking</h1>
    <p>Estimates use completed sales through the last full week. Stockouts and unrecorded sales can hide demand.</p>
    <label>Supplier lead time{' '}
      <select value={leadDays} onChange={event => setLeadDays(Number(event.target.value))} disabled={busy}>
        {[7, 14, 21, 28].map(days => <option key={days} value={days}>{days} days</option>)}
      </select>
    </label>
    {error && <p role="alert">{error}</p>}
    {!data.items.length && !busy && <p>No active products to report.</p>}
    {data.items.map(item => <article key={item._id} className="work-task">
      <header><h2>{item.name}</h2>{item.belowThreshold && <span className="work-status">Low stock</span>}</header>
      <p>{item.sku && item.sku + ' · '}{item.available} {item.unit} saleable</p>
      {item.forecast.averageWeekly === null ? <p>{reliableText[item.forecast.reliability]}</p> :
        <p>Estimate {item.forecast.averageWeekly} {item.unit} per week. Suggested restock {item.forecast.suggestedRestock} {item.unit} for {data.leadDays} days.</p>}
      {item.forecast.backtestError !== null && <p>Recent backtest error {item.forecast.backtestError}% over four weeks.</p>}
      {!!item.trend.length && <details>
        <summary>Weekly sales by channel</summary>
        <div className="table-wrap"><table>
          <thead><tr><th>Week of</th><th>Online</th><th>Counter</th></tr></thead>
          <tbody>{item.trend.map(week => <tr key={week.from}>
            <td>{indianDate.format(new Date(week.from))}</td><td>{week.online}</td><td>{week.counter}</td>
          </tr>)}</tbody>
        </table></div>
      </details>}
    </article>)}
    {data.next && <button type="button" className="btn btn-outline" disabled={busy} onClick={async () => {
      setBusy(true);
      setError('');
      try { await load(data.next); }
      catch (reason) { setError(reason.response?.data?.message || 'Could not load more products.'); }
      finally { setBusy(false); }
    }}>Load more products</button>}
  </main>;
}
