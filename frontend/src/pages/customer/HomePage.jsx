import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customerAPI } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';
import './HomePage.css';

const shelves = [
  { title: 'Featured plants', query: 'featured=true' },
  { title: 'Bestsellers', query: 'sort=popular' },
  { title: 'New arrivals', query: '' },
];

const categoryNames = {
  indoor: 'Indoor plants', outdoor: 'Outdoor plants', medicinal: 'Medicinal plants',
  flowering: 'Flowering plants', fruit: 'Fruit trees', vegetable: 'Vegetable plants',
  succulents: 'Succulents', bonsai: 'Bonsai', seasonal: 'Seasonal plants', herb: 'Herbs',
};

export default function HomePage() {
  const [catalogue, setCatalogue] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [brokenPhotos, setBrokenPhotos] = useState([]);
  const navigate = useNavigate();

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
  const heroProduct = rows.flat().find(product => product.images?.[0] && !brokenPhotos.includes(product.images[0]));
  const failed = catalogue && [catalogue.categories, ...catalogue.rows].some(result => result.status === 'rejected');

  function searchPlants(event) {
    event.preventDefault();
    if (search.trim()) navigate(`/shop?search=${encodeURIComponent(search.trim())}`);
  }

  return (
    <main className="nursery-home" id="storefront-content">
      <div className={heroProduct ? 'nursery-hero has-photo' : 'nursery-hero'}>
        <div className="nursery-intro">
          <p className="nursery-location">Kushwaha Baag Nursery · Ghazipur</p>
          <h1>Bring a little green home.</h1>
          <p>Explore plants for your home and garden, with care tips to help them thrive.</p>
          <form className="nursery-search" role="search" aria-label="Plant catalogue" onSubmit={searchPlants}>
            <label htmlFor="home-plant-search">Find a plant</label>
            <div>
              <input id="home-plant-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Try tulsi or bonsai" />
              <button type="submit">Search</button>
            </div>
          </form>
          <Link className="nursery-shop-link" to="/shop">Browse all plants <span aria-hidden="true">→</span></Link>
        </div>
        {heroProduct && (
          <Link className="nursery-photo" to={`/product/${heroProduct._id}`}>
            <img src={heroProduct.images[0]} alt={heroProduct.name} fetchPriority="high" onError={() => setBrokenPhotos(urls => [...urls, heroProduct.images[0]])} />
            <span>{heroProduct.name} <span aria-hidden="true">↗</span></span>
          </Link>
        )}
      </div>
      <div className="nursery-delivery">Cash on delivery · Free delivery on orders of ₹500 or more</div>
      <div className="nursery-shelves">
        {!catalogue && <div role="status" className="nursery-loading">Loading plants…<div aria-hidden="true" /></div>}
        {failed && <div role="alert" className="nursery-message">Some plants could not load. <button onClick={() => { setCatalogue(null); setAttempt(attempt + 1); }}>Try again</button></div>}
        {catalogue && !failed && !rows.some(row => row.length) && <p className="nursery-message">The online catalogue is currently empty.</p>}
        {categories.length > 0 && (
          <section>
            <h2>Browse by category</h2>
            <ul className="nursery-categories">
              {categories.map(category => (
                <li key={category._id}><Link to={`/shop?category=${encodeURIComponent(category._id)}`}>{categoryNames[category._id] || category._id} <span aria-hidden="true">→</span></Link></li>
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
      </div>
    </main>
  );
}
