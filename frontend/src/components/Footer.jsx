import { useRef, useState } from 'react';
import { Truck, RefreshCcw, ShieldCheck, Headphones, Lock, AlertCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from '../lib/notify';
import { useSizeGuide } from '../context/useSizeGuide';
import { selectAdminUserInfo, setAdminGatewaySession } from '../redux/authSlice';
import { recordLogoGatewayTap } from '../lib/adminGateway';
import { parseApiJson } from '../lib/accountValidation';
import { Modal, Button, Input } from './ui';

function Footer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const adminUser = useSelector((state) => selectAdminUserInfo(state.auth));
  const { openSizeGuide } = useSizeGuide();
  const [email, setEmail] = useState('');

  // Hidden 7-tap Moises logo admin gateway (temporary QA access)
  const tapHistoryRef = useRef([]);
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [gatewayConfigured, setGatewayConfigured] = useState(true);
  const [gatewayLoadingStatus, setGatewayLoadingStatus] = useState(false);
  const [codeword, setCodeword] = useState('');
  const [gatewayError, setGatewayError] = useState('');
  const [gatewaySubmitting, setGatewaySubmitting] = useState(false);

  const checkGatewayStatus = async () => {
    setGatewayLoadingStatus(true);
    try {
      const res = await fetch('/api/auth/admin-gateway/status');
      const data = await parseApiJson(res);
      if (res.ok && typeof data.configured === 'boolean') {
        setGatewayConfigured(data.configured);
      }
    } catch {
      // Keep default verify mode; server will inform if claim is needed
    } finally {
      setGatewayLoadingStatus(false);
    }
  };

  const handleLogoTap = () => {
    const result = recordLogoGatewayTap(tapHistoryRef.current, Date.now());
    tapHistoryRef.current = result.nextHistory;
    if (result.triggered) {
      setCodeword('');
      setGatewayError('');
      setGatewayOpen(true);
      checkGatewayStatus();
    }
  };

  const handleCloseGateway = () => {
    setGatewayOpen(false);
    setCodeword('');
    setGatewayError('');
  };

  const handleGatewaySubmit = async (e) => {
    e.preventDefault();
    const cleaned = codeword.trim();
    if (!cleaned) {
      setGatewayError('Please enter your codeword.');
      return;
    }

    setGatewaySubmitting(true);
    setGatewayError('');
    try {
      const endpoint = gatewayConfigured
        ? '/api/auth/admin-gateway'
        : '/api/auth/admin-gateway/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: cleaned }),
      });
      const data = await parseApiJson(res);

      if (!res.ok) {
        if (data?.needsClaim) {
          setGatewayConfigured(false);
          setGatewayError('Passcode is not initialized yet. Enter your codeword to set and unlock.');
        } else {
          setGatewayError(data.message || 'Verification failed.');
        }
        return;
      }

      if (!data?.token) {
        setGatewayError('Unable to establish console session.');
        return;
      }

      dispatch(setAdminGatewaySession(data));
      handleCloseGateway();
      navigate('/admin');
    } catch {
      setGatewayError('Unable to reach server. Check your connection and try again.');
    } finally {
      setGatewaySubmitting(false);
    }
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      toast.info('Please enter a valid email address.');
      return;
    }
    toast.success('Subscribed! Welcome to the Moises Style List.');
    setEmail('');
  };

  return (
    <footer className="footer-section">
      {/* Top Part: Trust Badges */}
      <div className="trust-badges">
        <div className="badge">
          <Truck strokeWidth={1.5} size={24} aria-hidden="true" />
          <div>
            <h4>Free Shipping</h4>
            <p>On orders over ₹999</p>
          </div>
        </div>
        <div className="badge">
          <RefreshCcw strokeWidth={1.5} size={24} aria-hidden="true" />
          <div>
            <h4>Easy Returns</h4>
            <p>30-day returns</p>
          </div>
        </div>
        <div className="badge">
          <ShieldCheck strokeWidth={1.5} size={24} aria-hidden="true" />
          <div>
            <h4>Secure Payment</h4>
            <p>100% protected</p>
          </div>
        </div>
        <div className="badge">
          <Headphones strokeWidth={1.5} size={24} aria-hidden="true" />
          <div>
            <h4>24/7 Support</h4>
            <p>We&apos;re here to help</p>
          </div>
        </div>
      </div>

      {/* Middle Part: Newsletter */}
      <div className="newsletter-banner">
        <div className="newsletter-content">
          <p className="newsletter-subtitle">GET 10% OFF YOUR FIRST ORDER</p>
          <h2>Join Our Style List</h2>
          <p>Sign up for exclusive offers, new arrivals, and style inspiration.</p>
          <form className="newsletter-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              aria-label="Email address"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit">Subscribe</button>
          </form>
        </div>
      </div>

      {/* Bottom Part: Dark Footer Links */}
      <div className="footer-dark">
        <div className="footer-grid">
          <div className="footer-brand">
            <h2>
              <button
                type="button"
                onClick={handleLogoTap}
                className="footer-brand__trigger"
                aria-label="Moises brand mark"
              >
                Moises.
              </button>
            </h2>
            <p>Timeless fashion for every moment. Designed with you in mind.</p>

            {adminUser && adminUser.role === 'admin' && (
              <div style={{ margin: '15px 0' }}>
                <Link
                  to="/admin"
                  style={{
                    color: '#E5C896',
                    fontSize: '12px',
                    fontWeight: '600',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    textDecoration: 'none',
                    border: '1px solid rgba(229, 200, 150, 0.34)',
                    padding: '6px 12px',
                    borderRadius: '4px',
                    backgroundColor: 'rgba(182, 138, 69, 0.14)',
                    display: 'inline-block',
                  }}
                >
                  ✦ Admin Dashboard
                </Link>
              </div>
            )}

            <div
              className="social-icons"
              style={{ marginTop: adminUser && adminUser.role === 'admin' ? '15px' : '0' }}
            >
              <Link to="/shop" className="footer-social-link">
                Instagram
              </Link>
              <Link to="/fashion" className="footer-social-link">
                Lookbook
              </Link>
              <Link to="/beauty" className="footer-social-link">
                Journal
              </Link>
            </div>
          </div>

          <div className="footer-links">
            <h4>Shop</h4>
            <Link to="/shop">All Products</Link>
            <Link to="/fashion">Fashion Edit</Link>
            <Link to="/beauty">Beauty Rituals</Link>
            <Link to="/ai-stylist">AI Stylist</Link>
          </div>

          <div className="footer-links">
            <h4>Customer Care</h4>
            <Link to="/account">My Account</Link>
            <Link to="/cart">Shopping Bag</Link>
            <Link to="/wishlist">Saved Wishlist</Link>
            <button
              type="button"
              onClick={() => openSizeGuide({ initialTab: 'clothing' })}
              className="footer-link-btn"
            >
              Size &amp; Fit Guide
            </button>
            <Link to="/checkout">Checkout</Link>
          </div>

          <div className="footer-links">
            <h4>Explore</h4>
            <Link to="/">Featured Story</Link>
            <Link to="/shop">Curated Catalog</Link>
            <Link to="/login">Sign In</Link>
          </div>
        </div>
        <div className="footer-copyright">
          <p>&copy; 2026 Moises Marketplace. All Rights Reserved.</p>
        </div>
      </div>

      {/* Hidden Admin Gateway Passcode Modal */}
      <Modal
        isOpen={gatewayOpen}
        onClose={handleCloseGateway}
        title={gatewayConfigured ? 'Admin Gateway' : 'Initialize Gateway Codeword'}
        size="sm"
      >
        <form onSubmit={handleGatewaySubmit} className="moises-gateway-form" noValidate>
          <p className="moises-gateway-subtitle">
            {gatewayConfigured
              ? 'Enter the access codeword to launch the Admin Console.'
              : 'No server codeword is saved yet. Enter your codeword to lock this gateway and unlock Admin Console.'}
          </p>
          <Input
            label={gatewayConfigured ? 'Codeword' : 'Set Gateway Codeword'}
            type="password"
            name="gatewayCodeword"
            autoComplete="off"
            autoFocus
            value={codeword}
            onChange={(e) => {
              setCodeword(e.target.value);
              setGatewayError('');
            }}
            placeholder="Enter codeword"
            leftIcon={<Lock size={15} strokeWidth={1.75} />}
            disabled={gatewayLoadingStatus || gatewaySubmitting}
          />

          {gatewayError && (
            <div className="moises-gateway-error" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{gatewayError}</span>
            </div>
          )}

          <div className="moises-gateway-actions">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCloseGateway}
              disabled={gatewaySubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={gatewaySubmitting || gatewayLoadingStatus}
            >
              {gatewayConfigured ? 'Unlock Console' : 'Save & Unlock'}
            </Button>
          </div>
        </form>
      </Modal>
    </footer>
  );
}

export default Footer;