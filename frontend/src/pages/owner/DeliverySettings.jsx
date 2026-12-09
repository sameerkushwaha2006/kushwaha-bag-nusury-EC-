import { useEffect, useState } from 'react';
import { ownerAPI } from '../../services/api';

export default function DeliverySettings() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    ownerAPI.get('/delivery', { signal: controller.signal }).then(({ data }) => setSettings(data.settings)).catch(() => {
      if (!controller.signal.aborted) setError('Delivery settings are unavailable.');
    });
    return () => controller.abort();
  }, []);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setSaved(false);
    setBusy(true);
    try {
      const { data } = await ownerAPI.put('/delivery', {
        deliveryFee: Number(form.get('deliveryFee')),
        freeDeliveryAt: form.get('freeDeliveryAt') === '' ? null : Number(form.get('freeDeliveryAt')),
        pincodes: form.get('pincodes').split(/[\s,]+/).filter(Boolean),
        pickupEnabled: form.has('pickupEnabled'),
        pickupLocation: form.get('pickupLocation'),
      });
      setSettings(data.settings);
      setSaved(true);
    } catch (err) { setError(err.response?.data?.message || 'Delivery settings could not be saved.'); }
    finally { setBusy(false); }
  }

  return <div className="work-page">
    <h1 className="page-title">Delivery and pickup</h1>
    {error && <p role="alert">{error}</p>}
    {saved && <p role="status">Fulfillment settings saved.</p>}
    {!settings && !error && <p role="status">Loading settings…</p>}
    {settings && <form className="work-form" onSubmit={save}>
      <label>Delivery fee (₹)<input className="form-control" name="deliveryFee" type="number" min="0" step="0.01" defaultValue={settings.deliveryFee} required /></label>
      <label>Free delivery from (₹)<input className="form-control" name="freeDeliveryAt" type="number" min="0" step="0.01" defaultValue={settings.freeDeliveryAt ?? ''} placeholder="Leave blank to disable" /></label>
      <label className="work-wide">Local pincodes<textarea className="form-control" name="pincodes" defaultValue={settings.pincodes.join(', ')} placeholder="Separate pincodes with commas" /></label>
      <p className="work-wide">A blank pincode list keeps delivery available without a pincode filter.</p>
      <label style={{ display: 'flex', gap: 10 }}><input type="checkbox" name="pickupEnabled" defaultChecked={settings.pickupEnabled} /> Offer store pickup</label>
      <label className="work-wide">Pickup address<textarea className="form-control" name="pickupLocation" defaultValue={settings.pickupLocation} maxLength={500} /></label>
      <button className="btn btn-primary" disabled={busy}>Save fulfillment settings</button>
    </form>}
  </div>;
}
