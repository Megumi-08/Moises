import { Truck, RefreshCcw, ShieldCheck, Headphones } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

function Footer() {
  // 1. Check the Redux vault to see who is currently logged in
  const { userInfo } = useSelector((state) => state.auth);

  return (
    <footer className="footer-section">
      
      {/* Top Part: Trust Badges */}
      <div className="trust-badges">
        <div className="badge">
          <Truck strokeWidth={1.5} size={28} />
          <div>
            <h4>Free Shipping</h4>
            <p>On orders over ₹999</p>
          </div>
        </div>
        <div className="badge">
          <RefreshCcw strokeWidth={1.5} size={28} />
          <div>
            <h4>Easy Returns</h4>
            <p>30-day returns</p>
          </div>
        </div>
        <div className="badge">
          <ShieldCheck strokeWidth={1.5} size={28} />
          <div>
            <h4>Secure Payment</h4>
            <p>100% protected</p>
          </div>
        </div>
        <div className="badge">
          <Headphones strokeWidth={1.5} size={28} />
          <div>
            <h4>24/7 Support</h4>
            <p>We're here to help</p>
          </div>
        </div>
      </div>

      {/* Middle Part: Newsletter */}
      <div className="newsletter-banner">
        <div className="newsletter-content">
          <p className="newsletter-subtitle">GET 10% OFF YOUR FIRST ORDER</p>
          <h2>Join Our Style List</h2>
          <p>Sign up for exclusive offers, new arrivals, and style inspiration.</p>
          <div className="newsletter-form">
            <input type="email" placeholder="Enter your email" />
            <button>Subscribe</button>
          </div>
        </div>
      </div>

      {/* Bottom Part: Dark Footer Links */}
      <div className="footer-dark">
        <div className="footer-grid">
          
          <div className="footer-brand">
            <h2>Moises.</h2>
            <p>Timeless fashion for every moment. Designed with you in mind.</p>
            
            {/* 2. THE SECRET DOOR: Only renders if the user is an Admin */}
            {userInfo && userInfo.role === 'admin' && (
              <div style={{ margin: '15px 0' }}>
                <Link to="/admin" style={{ 
                  color: '#10B981', 
                  fontSize: '12px', 
                  fontWeight: '600', 
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  padding: '6px 12px',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  display: 'inline-block'
                }}>
                  ✦ Admin Dashboard
                </Link>
              </div>
            )}

            <div className="social-icons" style={{ marginTop: userInfo && userInfo.role === 'admin' ? '15px' : '0' }}>
              <a href="/" style={{color: '#aaa', textDecoration: 'none', fontSize: '14px'}}>Instagram</a>
              <a href="/" style={{color: '#aaa', textDecoration: 'none', fontSize: '14px'}}>Facebook</a>
              <a href="/" style={{color: '#aaa', textDecoration: 'none', fontSize: '14px'}}>Twitter</a>
            </div>
          </div>

          <div className="footer-links">
            <h4>Shop</h4>
            <a href="/">All Products</a>
            <a href="/">New Arrivals</a>
            <a href="/">Women</a>
            <a href="/">Men</a>
          </div>

          <div className="footer-links">
            <h4>Customer Care</h4>
            <a href="/">Contact Us</a>
            <a href="/">Shipping & Delivery</a>
            <a href="/">Returns</a>
            <a href="/">FAQ</a>
          </div>

          <div className="footer-links">
            <h4>About Us</h4>
            <a href="/">Our Story</a>
            <a href="/">Sustainability</a>
            <a href="/">Careers</a>
          </div>

        </div>
        <div className="footer-copyright">
          <p>&copy; 2026 Moises Marketplace. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;