import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

function Home() {
  // 1. Separate states for our specific Home Page sections
  const [fashionItems, setFashionItems] = useState([]);
  const [beautyItems, setBeautyItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // 2. The Smart Fetcher!
  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        let foundFashion = [];
        let foundBeauty = [];
        let currentPage = 1;
        let totalPages = 2; // We set a default, but the backend will update this

        // Keep searching pages UNTIL we have 3 of each OR we run out of pages!
        while ((foundFashion.length < 3 || foundBeauty.length < 3) && currentPage <= totalPages) {
          const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/products?keyword=&pageNumber=${currentPage}`);
          const data = await response.json();
          
          totalPages = data.pages; // Update to the real total pages from your backend

          // Extract items from the current page
          const pageFashion = data.products.filter(item => item.category === 'fashion');
          const pageBeauty = data.products.filter(item => item.category === 'beauty');

          // Add them to our collection
          foundFashion = [...foundFashion, ...pageFashion];
          foundBeauty = [...foundBeauty, ...pageBeauty];

          currentPage++; // Turn the page and check again if we need more!
        }

        // Lock in exactly 3 items for the UI
        setFashionItems(foundFashion.slice(0, 3));
        setBeautyItems(foundBeauty.slice(0, 3));
        setLoading(false);
      } catch (error) {
        console.error('Error fetching home products:', error);
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  if (loading) {
    return <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><h2>Loading Store...</h2></div>;
  }

  return (
    <div className="home-page-wrapper" style={{ background: '#EAF4FE', minHeight: '100vh', paddingBottom: '80px' }}>
      
      {/* HERO SECTION */}
      <div className="hero-section" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', alignItems: 'center', padding: '60px 5%' }}>
        <div className="hero-text glass-panel" style={{ padding: '50px', borderRadius: '20px' }}>
          <h1 style={{ fontSize: '56px', fontFamily: 'var(--font-heading)', lineHeight: '1.1', marginBottom: '20px', color: '#111' }}>
            Elevate Your <br /> Everyday Style.
          </h1>
          <p style={{ fontSize: '16px', color: '#555', marginBottom: '30px', lineHeight: '1.6' }}>
            Discover our latest collection of premium fashion and beauty essentials crafted for modern living.
          </p>
          <Link to="/shop" style={{ textDecoration: 'none' }}>
            <button className="push-btn" style={{ margin: 0 }}>
              <span className="button_top" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 24px' }}>
                Shop The Collection <ArrowRight size={18} />
              </span>
            </button>
          </Link>
        </div>
        <div className="hero-image-container">
          <img 
            src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=80" 
            alt="Fashion Model" 
            style={{ width: '100%', height: '500px', objectFit: 'cover', borderRadius: '24px' }}
          />
        </div>
      </div>

      {/* FEATURED FASHION ROW */}
      <div style={{ padding: '40px 5%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '30px' }}>
          <h2 style={{ fontSize: '28px', fontFamily: 'var(--font-heading)', color: '#111' }}>Featured Fashion</h2>
          <Link to="/fashion" style={{ color: '#111', fontSize: '14px', fontWeight: '600', textDecoration: 'none' }}>View All</Link>
        </div>
        <div className="featured-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '30px' }}>
          {fashionItems.map((product) => (
            <div key={product._id} className="home-card glass-panel" style={{ padding: '20px', textAlign: 'center', background: '#fff', borderRadius: '16px' }}>
              <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <img src={product.images[0]} alt={product.name} style={{ width: '100%', height: '300px', objectFit: 'cover', borderRadius: '12px', marginBottom: '15px' }} />
                <h3 style={{ margin: '10px 0 5px 0', fontSize: '16px' }}>{product.name}</h3>
                <p style={{ color: '#666', fontSize: '14px' }}>₹{product.price.toLocaleString()}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* NEW: THE CINEMATIC EDITORIAL BANNER */}
      <div style={{
        width: '100%',
        height: '450px',
        backgroundImage: 'linear-gradient(rgba(0,0,0,0.2), rgba(0,0,0,0.7)), url("https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed', /* This creates the premium parallax scrolling effect */
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        color: '#fff',
        textAlign: 'center',
        padding: '20px',
        margin: '60px 0'
      }}>
        <h2 style={{ fontSize: '42px', fontFamily: 'var(--font-heading)', marginBottom: '15px', letterSpacing: '2px' }}>The Midnight Collection</h2>
        <p style={{ fontSize: '16px', maxWidth: '600px', marginBottom: '30px', color: '#eaeaea', fontWeight: '300', lineHeight: '1.6' }}>
          Bold, atmospheric, and meticulously crafted. Discover pieces designed to make a statement after dark.
        </p>
        <Link to="/fashion" style={{ textDecoration: 'none' }}>
          <button style={{ padding: '14px 32px', background: '#fff', color: '#111', border: 'none', borderRadius: '30px', fontWeight: '600', cursor: 'pointer', letterSpacing: '1px', textTransform: 'uppercase', fontSize: '13px', transition: 'transform 0.2s' }}>
            Explore The Lookbook
          </button>
        </Link>
      </div>

      {/* BEAUTY ESSENTIALS ROW */}
      <div style={{ padding: '40px 5%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '30px' }}>
          <h2 style={{ fontSize: '28px', fontFamily: 'var(--font-heading)', color: '#111' }}>Beauty Essentials</h2>
          <Link to="/beauty" style={{ color: '#111', fontSize: '14px', fontWeight: '600', textDecoration: 'none' }}>View All</Link>
        </div>
        <div className="featured-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '30px' }}>
          {beautyItems.map((product) => (
            <div key={product._id} className="home-card glass-panel" style={{ padding: '20px', textAlign: 'center', background: '#fff', borderRadius: '16px' }}>
              <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <img src={product.images[0]} alt={product.name} style={{ width: '100%', height: '300px', objectFit: 'cover', borderRadius: '12px', marginBottom: '15px' }} />
                <h3 style={{ margin: '10px 0 5px 0', fontSize: '16px' }}>{product.name}</h3>
                <p style={{ color: '#666', fontSize: '14px' }}>₹{product.price.toLocaleString()}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

export default Home;