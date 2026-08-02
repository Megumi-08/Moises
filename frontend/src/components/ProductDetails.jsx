import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux'; 
import { addToCart } from '../redux/cartSlice';
import { addToCloudWishlist, removeFromCloudWishlist } from '../redux/wishlistSlice';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import ProductReviews from './ProductReviews'; // 👉 1. IMPORTED THE NEW REVIEWS SYSTEM!

function ProductDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();

  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('M'); 
  const [activeTab, setActiveTab] = useState('description');

  useEffect(() => {
    const fetchSingleProduct = async () => {
      try {
        const response = await fetch(`https://moises-backend-1p7d.onrender.com/api/products/${id}`);
        const data = await response.json();
        
        if (response.ok) {
          setProduct(data);
        }
      } catch (error) {
        console.error('Failed to fetch product:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSingleProduct();
  }, [id]);

  if (loading) {
    return <div style={{ padding: '100px', textAlign: 'center' }}><h2>Loading Product...</h2></div>;
  }

  if (!product) {
    return <div style={{ padding: '100px', textAlign: 'center' }}><h2>Product not found!</h2><Link to="/shop">Return to Shop</Link></div>;
  }

  const inWishlist = wishlistItems.some((item) => item._id === product._id);

  const handleAddToCart = () => {
    dispatch(addToCart({ ...product, cartQuantity: quantity, size: selectedSize }));
  };

  const handleToggleWishlist = () => {
    if (inWishlist) {
      dispatch(removeFromCloudWishlist(product));
    } else {
      dispatch(addToCloudWishlist(product)); 
    }
  };

  return (
    <div className="product-details-wrapper bg-gradient-sunrise" style={{ minHeight: '100vh', padding: '40px 5%' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Main Grid */}
        <div className="details-grid glass-panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '50px', padding: '40px', borderRadius: '20px', marginBottom: '40px' }}>
          
          <div className="gallery-container">
            <div style={{ position: 'relative', marginBottom: '20px' }}>
              <img src={product.images[0]} alt={product.name} style={{ width: '100%', height: 'auto', maxHeight: '700px', objectFit: 'contain', borderRadius: '12px' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px' }}>
              {[1, 2, 3, 4].map((num) => (
                <img key={num} src={product.images[0]} alt={`Thumbnail ${num}`} style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer', border: num === 1 ? '2px solid #111' : 'none', opacity: num === 1 ? '1' : '0.6' }} />
              ))}
            </div>
          </div>

          <div className="info-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <p style={{ textTransform: 'capitalize', color: '#666', fontSize: '13px', marginBottom: '5px' }}>{product.category}</p>
            <h1 style={{ fontSize: '36px', fontFamily: 'var(--font-heading)', margin: '0 0 10px 0' }}>{product.name}</h1>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '14px', color: '#555' }}>
              <span style={{ color: '#F59E0B', letterSpacing: '2px' }}>★★★★★</span> {product.ratings?.toFixed(1) || '0.0'} ({product.numReviews} Reviews)
            </div>
            
            <h2 style={{ fontSize: '28px', color: '#111', fontWeight: '600', margin: '0 0 25px 0' }}>₹{product.price.toLocaleString()}</h2>
            
            <p style={{ color: '#555', lineHeight: '1.6', marginBottom: '35px', fontSize: '15px' }}>
              {product.description}
            </p>

            <div style={{ marginBottom: '35px' }}>
              <p style={{ fontWeight: '600', marginBottom: '15px' }}>{product.category === 'fashion' ? 'Size:' : 'Volume:'}</p>
              {product.category === 'fashion' ? (
                <div style={{ display: 'flex', gap: '10px' }}>
                  {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                    <button key={size} onClick={() => setSelectedSize(size)} style={{ padding: '10px 15px', borderRadius: '4px', cursor: 'pointer', background: selectedSize === size ? '#D1A354' : 'transparent', color: selectedSize === size ? '#fff' : '#111', border: '1px solid #ccc', fontWeight: '500', transition: 'all 0.2s' }}>{size}</button>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '10px 20px', border: '1px solid #ddd', display: 'inline-block', borderRadius: '4px', fontWeight: '500', background: '#f9f9f9' }}>Standard</div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', border: '1px solid #ddd', padding: '12px 20px', borderRadius: '4px', background: '#fff' }}>
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><Minus size={16} /></button>
                <span style={{ fontWeight: '600', width: '20px', textAlign: 'center' }}>{quantity}</span>
                <button onClick={() => setQuantity(Math.max(1, Math.min(quantity + 1, product.stock)))} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><Plus size={16} /></button>
              </div>

              <button className="push-btn" onClick={handleAddToCart} style={{ flex: 1, margin: 0 }} disabled={product.stock === 0}>
                <span className="button_top" style={{ padding: '14px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
                  <ShoppingBag size={18} /> {product.stock > 0 ? 'Add To Cart' : 'Out of Stock'}
                </span>
              </button>

              <div className="tooltip">
                <button 
                  type="button" 
                  aria-label="trigger" 
                  className={`sizer trigger ${inWishlist ? 'active' : ''}`} 
                  onClick={handleToggleWishlist}
                  style={{ color: inWishlist ? '#ef4444' : 'currentColor' }} 
                >
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    className="sizer heart" 
                    viewBox="0 0 256 256" 
                    strokeWidth="0" 
                    fill="currentColor" 
                    stroke="currentColor"
                  >
                    <path 
                      className="fill" 
                      style={{ 
                        opacity: inWishlist ? 1 : 0.2, 
                        fill: inWishlist ? '#ef4444' : 'currentColor' 
                      }} 
                      d="M232,102c0,66-104,122-104,122S24,168,24,102A54,54,0,0,1,78,48c22.59,0,41.94,12.31,50,32,8.06-19.69,27.41-32,50-32A54,54,0,0,1,232,102Z"
                    ></path>
                    <path 
                      style={{ fill: inWishlist ? '#ef4444' : 'currentColor' }} 
                      d="M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z"
                    ></path>
                  </svg>
                  <svg className="sizer checkround" viewBox="0 0 44 44">
                    <path transform="translate(-2.000000, -2.000000)" d="M 39.7428882,11.5937758 C35.2809627,6.53125861 30.0333333,4 24,4 C12.95,4 4,12.95 4,24 C4,35.05 12.95,44 24,44 C35.05,44 44,35.05 44,24 C44,19.3 42.5809627,15.1645919 39.7428882,11.5937758"></path>
                  </svg>
                </button>
                <div className="content">{inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}</div>
              </div>

            </div>
          </div>
        </div>

        {/* TABS SECTION */}
        <div style={{ background: '#fff', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', gap: '30px', borderBottom: '1px solid #eee', paddingBottom: '15px', marginBottom: '30px' }}>
            {['description', 'additional information', 'reviews'].map((tab) => (
              <button 
                key={tab} 
                onClick={() => setActiveTab(tab)}
                style={{ background: 'none', border: 'none', fontSize: '16px', textTransform: 'capitalize', cursor: 'pointer', fontWeight: activeTab === tab ? '600' : '400', color: activeTab === tab ? '#111' : '#888', position: 'relative' }}
              >
                {tab}
                {activeTab === tab && <div style={{ position: 'absolute', bottom: '-16px', left: 0, right: 0, height: '2px', background: '#111' }} />}
              </button>
            ))}
          </div>

          <div style={{ color: '#555', lineHeight: '1.8' }}>
            {activeTab === 'description' && (
              <p>{product.description}</p>
            )}
            {activeTab === 'additional information' && (
              <ul style={{ paddingLeft: '20px' }}>
                <li><strong>Stock Status:</strong> {product.stock > 0 ? `${product.stock} units available` : 'Out of Stock'}</li>
                <li><strong>Category:</strong> <span style={{ textTransform: 'capitalize' }}>{product.category}</span></li>
                <li><strong>Shipping:</strong> Usually ships within 24 hours</li>
              </ul>
            )}
            
            {/* 👉 2. THE REVIEWS INJECTION */}
            {activeTab === 'reviews' && (
              <ProductReviews product={product} /> 
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default ProductDetails;