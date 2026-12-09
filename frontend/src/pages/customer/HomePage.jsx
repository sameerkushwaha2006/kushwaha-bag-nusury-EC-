import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';
import './HomePage.css';
import nurseryHero from '../../assets/nursery-hero.webp';
import { useDeliverySettings } from './useDeliverySettings';

const shelves = [
  { title: 'Featured plants', query: 'featured=true' },
  { title: 'Bestsellers', query: 'sort=popular' },
  { title: 'New arrivals', query: '' },
];

export default function HomePage() {
  const { settings } = useDeliverySettings();
  const [catalogue, setCatalogue] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.allSettled([
      customerAPI.get('/products/categories', config),
      ...shelves.map(({ query }) => customerAPI.get('/products', {
        ...config, params: { ...Object.fromEntries(new URLSearchParams(query)), limit: 8 },
      })),
    ]).then(([categories, ...rows]) => {
      if (!controller.signal.aborted) setCatalogue({ categories, rows });
    });
    return () => controller.abort();
  }, [attempt]);

  const categories = catalogue?.categories.value?.data.categories ?? [];
  const rows = catalogue?.rows.map(result => result.value?.data.products ?? []) ?? [];
  const failed = catalogue && [catalogue.categories, ...catalogue.rows].some(result => result.status === 'rejected');

  return (
    <main className="nursery-home" id="storefront-content">
      <section className="nursery-hero" aria-labelledby="nursery-home-title">
        <div className="nursery-intro">
          <p className="nursery-location">Plant nursery in Ghazipur</p>
          <h1 id="nursery-home-title">Bring a little green home.</h1>
          <p>Explore plants for your home and garden, with care tips to help them thrive.</p>
          <Link className="btn btn-primary btn-lg nursery-shop-link" to="/shop">Shop plants <span aria-hidden="true">→</span></Link>
        </div>
        <img className="nursery-photo" src={nurseryHero} width="1440" height="960" alt="Rubber plants and ferns in terracotta pots in a sunlit nursery" fetchPriority="high" />
      </section>
      <div className="nursery-delivery">Cash on delivery{settings?.pickupEnabled && ' · Store pickup'}{settings?.freeDeliveryAt != null && ` · Free delivery from ₹${settings.freeDeliveryAt}`}</div>
      <div className="nursery-shelves">
        {!catalogue && <div role="status" className="nursery-loading">Loading plants…<div aria-hidden="true" /></div>}
        {failed && <div role="alert" className="nursery-message">Some plants could not load. <button onClick={() => { setCatalogue(null); setAttempt(attempt + 1); }}>Try again</button></div>}
        {catalogue && !failed && !rows.some(row => row.length) && <p className="nursery-message">The online catalogue is currently empty.</p>}
        {categories.length > 0 && (
          <section>
            <h2>Shop by category</h2>
            <ul className="nursery-categories">
              {categories.map(category => (
                <li key={category._id}><Link to={`/shop?category=${encodeURIComponent(category._id)}`}>{category.name || category._id} <span aria-hidden="true">→</span></Link></li>
              ))}
            </ul>
          </section>
        )}
        {rows.map((products, index) => products.length > 0 && (
          <section key={shelves[index].title}>
            <div className="nursery-shelf-heading">
              <h2>{shelves[index].title}</h2>
              <Link to={shelves[index].query ? `/shop?${shelves[index].query}` : '/shop'}>View all</Link>
            </div>
            <div className="nursery-product-grid">
              {products.map(product => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        ))}
        <section className="nursery-service">
          <div>
            <h2>Garden services</h2>
            <p>Book a gardener, get help with a plant, or plan a garden in Ghazipur.</p>
            <Link className="btn btn-primary" to="/bookings">Book a Mali <span aria-hidden="true">→</span></Link>
            <div className="nursery-service-links">
              <Link to="/consultations">Plant Doctor</Link>
              <Link to="/garden-projects">Garden development</Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
