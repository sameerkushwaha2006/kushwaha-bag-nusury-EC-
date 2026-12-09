import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerAPI, ownerAPI } from '../../services/api';
import './maliBookings.css';

const light = { shade: 'Shade', indirect: 'Bright indirect light', direct: 'Direct sunlight' };
const space = { small: 'Small indoor space', balcony: 'Balcony', garden: 'Garden' };
const effort = { low: 'Low maintenance', regular: 'Regular care' };

function Choice({ name, label, options, optional = false }) {
  return <label>{label} <select name={name} defaultValue="" required={!optional}>
    <option value="">{optional ? 'None selected' : 'Choose an option'}</option>
    {Object.entries(options).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
  </select></label>;
}

function Preferences() {
  return <>
    <Choice name="light" label="Light" options={light} />
    <Choice name="space" label="Space" options={space} />
    <Choice name="effort" label="Care routine" options={effort} />
  </>;
}

function PlantResults({ records }) {
  return records.map(({ product, botanicalName, light: sunlight, space: room, effort: care }) =>
    <article className="work-task" key={product._id}>
      <h3><Link to={'/product/' + product._id}>{product.name}</Link></h3>
      <p><i>{botanicalName}</i></p>
      <p>{light[sunlight]} · {space[room]} · {effort[care]}</p>
      {product.careTips?.water && <p>Water · {product.careTips.water}</p>}
      {product.careTips?.soil && <p>Soil · {product.careTips.soil}</p>}
      {product.pickupOnly && <p>Store pickup only.</p>}
    </article>
  );
}

function useOperation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (reason) { setError(reason.response?.data?.message || 'The plant guide is unavailable.'); }
    finally { setBusy(false); }
  }
  return { busy, error, run };
}

export function CustomerPlantGuide() {
  const [identification, setIdentification] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const { busy, error, run } = useOperation();
  return <main className="container booking-page">
    <h1 className="page-title">Plant guide</h1>
    {error && <p role="alert">{error}</p>}
    <section>
      <h2>Compare a plant photo</h2>
      <form className="booking-fields" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        run(async () => setIdentification((await customerAPI.post('/customer/plant-guide/identify', data)).data));
      }}>
        <label>Plant photo <input name="photo" type="file" required accept="image/jpeg,image/png,image/webp" /></label>
        <Choice name="symptom" label="Optional symptom" options={{ yellowing: 'Yellowing', wilting: 'Wilting', spots: 'Leaf spots', insects: 'Insects' }} optional />
        <button type="submit" className="btn btn-primary" disabled={busy}>Compare photo</button>
      </form>
      {identification && <>
        <p role="status">{identification.uncertainty}</p>
        {identification.guidance && <div><p>{identification.guidance.advice}</p><p>{identification.guidance.uncertainty}</p></div>}
        <PlantResults records={identification.matches} />
        <Link className="btn btn-outline" to="/consultations">Ask Plant Doctor</Link>
      </>}
    </section>
    <section>
      <h2>Find plants for your space</h2>
      <form className="booking-fields" onSubmit={event => {
        event.preventDefault();
        const params = Object.fromEntries(new FormData(event.currentTarget));
        run(async () => setRecommendations((await customerAPI.get('/customer/plant-guide/recommendations', { params })).data.recommendations));
      }}>
        <Preferences />
        <button type="submit" className="btn btn-primary" disabled={busy}>Show suitable plants</button>
      </form>
      {recommendations?.length === 0 && <p>No in-stock matches for these preferences.</p>}
      {recommendations && <PlantResults records={recommendations} />}
    </section>
  </main>;
}

export function OwnerPlantGuide() {
  const prefix = '/owner/plant-guide';
  const [data, setData] = useState(null);
  const { busy, error, run } = useOperation();
  const [loadError, setLoadError] = useState(false);
  const load = useCallback(async signal => setData((await ownerAPI.get(prefix, { signal })).data), []);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [load]);
  const products = Object.fromEntries((data?.products || []).map(product => [product._id, product.name + ' · ' + product.botanicalName]));
  return <main className="booking-page">
    <h1 className="page-title">Plant references</h1>
    {(error || loadError) && <p role="alert">{error || 'Could not load plant references.'}</p>}
    {data && <form className="booking-fields" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const product = data.get('product');
      data.delete('product');
      run(async () => {
        await ownerAPI.put(prefix + '/' + product, data);
        form.reset();
        await load();
      });
    }}>
      <Choice name="product" label="Published plant" options={products} />
      <Preferences />
      <label>Reference photo <input name="photo" type="file" required accept="image/jpeg,image/png,image/webp" /></label>
      <label><input name="verified" type="checkbox" value="true" required /> I verified the plant shown is the selected species.</label>
      <button className="btn btn-primary" type="submit" disabled={busy}>Save reference photo features</button>
    </form>}
    {data?.references.map(record => <article key={record._id} className="work-task">
      <h2>{record.product?.name || record.botanicalName}</h2>
      <p>{record.botanicalName} · {light[record.light]} · {space[record.space]} · {effort[record.effort]}</p>
      {record.active && record.product && <button className="btn btn-outline" type="button" disabled={busy} onClick={() => run(async () => {
        await ownerAPI.patch(prefix + '/' + record.product._id + '/archive');
        await load();
      })}>Archive reference</button>}
      {!record.active && <p>Archived</p>}
    </article>)}
  </main>;
}
