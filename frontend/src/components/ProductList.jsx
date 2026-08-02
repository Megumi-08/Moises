import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Loader from './Loader';

function ProductList({ category }) {
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get('page')) || 1;
  const searchKeyword = searchParams.get('search') || '';

  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        let apiUrl = `https://moises-backend-1p7d.onrender.com/api/products?pageNumber=${page}`;
        if (category !== 'all') {
          apiUrl += `&category=${category}`;
        }
        if (searchKeyword) {
          apiUrl += `&keyword=${searchKeyword}`;
        }

        const response = await fetch(apiUrl);
        const data = await response.json();
        
        setAllProducts(data.products); 
        setTotalPages(data.pages);
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch products:', error);
        setLoading(false);
      }
    };

    fetchProducts();
  }, [page, category, searchKeyword]); 

  const displayedProducts = allProducts.filter((product) => {
    let isMatch = true;
    if (minPrice && product.price < Number(minPrice)) isMatch = false;
    if (maxPrice && product.price > Number(maxPrice)) isMatch = false;
    if (minRating && (product.ratings || 0) < minRating) isMatch = false;
    return isMatch;
  });

  let pageTitle = "Shop All";
  let bgClass = "bg-gradient-sunrise"; 

  if (searchKeyword) {
    pageTitle = `Search Results for "${searchKeyword}"`;
  } else if (category === 'fashion') {
    pageTitle = "Fashion Collection";
    bgClass = "bg-gradient-fashion"; 
  } else if (category === 'beauty') {
    pageTitle = "Beauty Essentials";
    bgClass = "bg-gradient-beauty"; 
  }

  return (
    <div className={`product-page-wrapper ${bgClass}`} style={{ minHeight: '100vh', padding: '40px 20px' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        <h1 style={{ fontSize: '42px', marginBottom: '40px', color: '#111', fontFamily: 'var(--font-heading)', textAlign: 'center' }}>
          {pageTitle}
        </h1>

        {/* 👉 THE FIX: Replaced inline styles with 'shop-page-layout' class */}
        <div className="shop-page-layout">
          
          <div className="filter-sidebar glass-panel" style={{ padding: '30px', position: 'sticky', top: '100px', height: 'fit-content' }}>
            <h3 style={{ marginBottom: '20px', fontSize: '18px', borderBottom: '1px solid rgba(0,0,0,0.1)', paddingBottom: '10px' }}>Filters</h3>
            
            <div style={{ marginBottom: '25px' }}>
              <h4 style={{ fontSize: '14px', marginBottom: '15px', color: '#555' }}>Price Range (₹)</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input 
                  type="number" 
                  placeholder="From" 
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', background: '#fff' }} 
                />
                <span style={{ color: '#888', fontWeight: '600' }}>-</span>
                <input 
                  type="number" 
                  placeholder="To" 
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', background: '#fff' }} 
                />
              </div>
            </div>

            <div style={{ marginBottom: '30px' }}>
              <h4 style={{ fontSize: '14px', marginBottom: '15px', color: '#555' }}>Customer Reviews</h4>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '14px' }}>
                <input type="radio" name="rating" onChange={() => setMinRating(4)} style={{ marginRight: '10px' }}/> ★★★★ & Up
              </label>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '14px' }}>
                <input type="radio" name="rating" onChange={() => setMinRating(3)} style={{ marginRight: '10px' }}/> ★★★ & Up
              </label>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '14px' }}>
                <input type="radio" name="rating" onChange={() => setMinRating(0)} style={{ marginRight: '10px' }}/> Any Rating
              </label>
            </div>

            <button 
              className="push-btn" 
              style={{ width: '100%' }}
              onClick={() => { setMinPrice(''); setMaxPrice(''); setMinRating(0); }}
            >
              <span className="button_top" style={{ padding: '10px' }}>Clear Filters</span>
            </button>
          </div>

          <div style={{ minHeight: '1600px' }}>
            {loading ? (
              <div style={{ height: '600px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Loader text="Fetching..." /> 
              </div>
            ) : (
              <>
                {displayedProducts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '100px 0' }}>
                    <h2 style={{ color: '#555' }}>No products found.</h2>
                    <p style={{ color: '#888' }}>Try adjusting your filters or search keyword.</p>
                  </div>
                ) : (
                  /* 👉 THE FIX: Replaced inline styles with 'mobile-product-grid' class */
                  <div className="mobile-product-grid">
                    {displayedProducts.map((product) => (
                      <div key={product._id} className="home-card glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
                        <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                          <img src={product.images[0]} alt={product.name} className="card-image" style={{ borderRadius: '8px', marginBottom: '15px', width: '100%', height: '250px', objectFit: 'cover' }} />
                          <h3 style={{ margin: '10px 0 5px 0', fontSize: '16px' }}>{product.name}</h3>
                          <p style={{ color: '#666', fontSize: '13px', marginBottom: '10px', textTransform: 'capitalize' }}>{product.category}</p>
                          <p style={{ fontWeight: '600' }}>₹{product.price.toLocaleString()}</p>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}

                {totalPages > 1 && displayedProducts.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '50px' }}>
                    {[...Array(totalPages).keys()].map((x) => (
                      <button
                        key={x + 1}
                        onClick={() => {
                          const newParams = new URLSearchParams(searchParams);
                          newParams.set('page', x + 1);
                          setSearchParams(newParams);
                          window.scrollTo(0, 0); 
                        }}
                        style={{
                          padding: '10px 18px',
                          borderRadius: '8px',
                          border: 'none',
                          background: page === x + 1 ? '#111' : '#fff',
                          color: page === x + 1 ? '#fff' : '#111',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                          cursor: 'pointer',
                          fontWeight: '600',
                          transition: 'all 0.2s'
                        }}
                      >
                        {x + 1}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductList;