import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { customerAPI } from '../../services/api';

export default function PlantCareTagPage() {
  const { id } = useParams();
  const [tag, setTag] = useState(null);
  const [error, setError] = useState('');
  const origin = import.meta.env.VITE_PUBLIC_STOREFRONT_URL || window.location.origin;

  useEffect(() => {
    const controller = new AbortController();
    const createTag = async () => {
      try {
        const url = new URL(`/plant-care/${id}`, origin).href;
        const { data } = await customerAPI.get(`/products/${id}`, { signal: controller.signal });
        const image = await QRCode.toDataURL(url, { width: 400, margin: 4 });
        if (!controller.signal.aborted) setTag({ id, name: data.product.name, image, url });
      } catch {
        if (!controller.signal.aborted) setError('Could not create the care tag. Check that the product is active and the storefront URL is valid.');
      }
    };
    setError('');
    createTag();
    return () => controller.abort();
  }, [id, origin]);

  return (
    <section>
      <Link to="/staff/products">← Products</Link>
      <h1>Plant care QR tag</h1>
      {error && <p role="status">{error}</p>}
      {tag?.id === id && (
        <>
          <article className="printable-plant-tag" style={{ background: 'white', color: 'black', padding: 12, width: 'fit-content' }}>
            <strong>{tag.name}</strong>
            <div>Scan for plant care</div>
            <img src={tag.image} width="160" height="160" alt="QR code for plant care" />
          </article>
          <p><a href={tag.url}>Open care guide</a></p>
          <a className="btn" href={tag.image} download={`plant-care-${id}.png`}>Download QR</a>
          <button className="btn btn-primary" onClick={() => window.print()}>Print label</button>
        </>
      )}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .printable-plant-tag, .printable-plant-tag * { visibility: visible; }
          .printable-plant-tag { position: fixed; inset: 0 auto auto 0; }
        }
      `}</style>
    </section>
  );
}
