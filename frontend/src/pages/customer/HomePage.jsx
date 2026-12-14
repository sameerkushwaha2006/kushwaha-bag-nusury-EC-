import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCatalog } from '../../services/catalog';
import { useLanguage } from '../../context/LanguageContext';
import ProductCard from '../../components/product/ProductCard';

const categories = [
  ['indoor', 'Indoor plants', 'घर के पौधे'],
  ['outdoor', 'Outdoor plants', 'बाहर के पौधे'],
  ['flowering', 'Flowering plants', 'फूल वाले पौधे'],
  ['fruit', 'Fruit trees', 'फलदार पेड़'],
  ['medicinal', 'Medicinal plants', 'औषधीय पौधे'],
  ['vegetable', 'Vegetables', 'सब्ज़ियाँ'],
  ['succulents', 'Succulents', 'रसीले पौधे'],
  ['bonsai', 'Bonsai', 'बोनसाई']
];

const collections = [
  { key: 'featured', title: 'Featured plants', hindi: 'चुनिंदा पौधे', href: '/shop?featured=true' },
  { key: 'bestsellers', title: 'Bestsellers', hindi: 'सबसे लोकप्रिय', href: '/shop?sort=popular' },
  { key: 'newest', title: 'New arrivals', hindi: 'नए पौधे', href: '/shop' }
];

export default function HomePage() {
  const { text } = useLanguage();
  const [catalog, setCatalog] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    getCatalog('/products/home', controller.signal)
      .then(setCatalog)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <main className="nursery-home">
      <section className="nursery-hero">
        <div className="nursery-hero-copy">
          <p className="eyebrow">{text('आलमपट्टी · गाज़ीपुर', 'Aalampatti · Ghazipur')}</p>
          <h1>{text('हरियाली घर लाएँ', <>Bring the<br />garden <em>home.</em></>)}</h1>
          <p className="hero-description">{text(
            'घर, बालकनी और बगीचे के लिए पौधे। गाज़ीपुर की हमारी नर्सरी से सीधे आपके दरवाज़े तक।',
            'Plants for your home, balcony and garden, delivered from our nursery in Ghazipur.'
          )}</p>
          <div className="hero-actions">
            <Link to="/shop" className="btn btn-primary">{text('पौधे देखें', 'Shop plants')} <span aria-hidden="true">›</span></Link>
            <Link to="/shop?featured=true" className="hero-text-link">{text('चुनिंदा पौधे', 'View featured plants')}</Link>
          </div>
        </div>
        <div className="nursery-hero-image" role="img" aria-label={text('मिट्टी के गमले में मॉन्स्टेरा', 'Monstera in a terracotta pot')} />
      </section>

      <div className="nursery-service-strip">
        <span>{text('₹500 से मुफ़्त डिलीवरी', 'Free delivery from ₹500')}</span>
        <span>{text('डिलीवरी पर भुगतान', 'Cash on delivery')}</span>
        <Link to="/identify-plant">{text('तस्वीर से पौधा पहचानें', 'Identify a plant from a photo')} <span aria-hidden="true">›</span></Link>
      </div>

      <div className="container nursery-collections">
        <section>
          <div className="collection-heading">
            <h2>{text('श्रेणी के अनुसार देखें', 'Explore the nursery')}</h2>
            <Link to="/shop" className="hero-text-link">{text('सभी पौधे', 'All plants')} ›</Link>
          </div>
          <div className="nursery-categories">
            {categories.map(([key, title, hindi]) => (
              <Link key={key} to={`/shop?category=${key}`}>
                {text(hindi, title)} <span aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </section>

        {collections.map(({ key, title, hindi, href }) => catalog[key]?.length > 0 && (
          <section key={key}>
            <div className="collection-heading">
              <h2>{text(hindi, title)}</h2>
              <Link to={href} className="hero-text-link">{text('सभी देखें', 'View all')} ›</Link>
            </div>
            <div className="products-grid">
              {catalog[key].map(product => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
