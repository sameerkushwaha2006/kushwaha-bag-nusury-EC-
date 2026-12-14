import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

const labels = {
  sunlight: ['धूप', 'Light'],
  water: ['पानी', 'Watering'],
  soil: ['मिट्टी', 'Soil'],
  fertilizer: ['खाद', 'Fertilizer'],
  temperature: ['तापमान', 'Temperature']
};

export default function PlantCarePage() {
  const { id } = useParams();
  const { text } = useLanguage();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    customerAPI.get(`/products/${id}`, { signal: controller.signal })
      .then(({ data }) => setResult({ id, product: data.product }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ id, product: null });
      });
    return () => controller.abort();
  }, [id]);

  if (result?.id !== id) return <main className="container page-wrap">{text('लोड हो रहा है…', 'Loading care guide…')}</main>;
  if (!result.product) return <main className="container page-wrap">{text('पौधा उपलब्ध नहीं है।', 'Plant unavailable.')}</main>;

  const plant = result.product;
  const tips = Object.entries(labels).filter(([key]) => plant.careTips?.[key]);

  return (
    <main className="container page-wrap feature-page">
      <article className="feature-panel">
        <p className="eyebrow">{text('पौधे की देखभाल', 'Plant care')}</p>
        <h1>{text(plant.nameHindi || plant.name, plant.name)}</h1>
        {tips.length > 0 ? (
          <dl>
            {tips.map(([key, names]) => (
              <div key={key} style={{ marginBlock: 16 }}>
                <dt><strong>{text(...names)}</strong></dt>
                <dd>{plant.careTips[key]}</dd>
              </div>
            ))}
          </dl>
        ) : <p>{text('इस पौधे के लिए देखभाल की जानकारी अभी उपलब्ध नहीं है।', 'Care tips are not available for this plant yet.')}</p>}
        <Link to={`/product/${id}`}>{text('पौधे की जानकारी देखें', 'View plant details')}</Link>
      </article>
    </main>
  );
}
