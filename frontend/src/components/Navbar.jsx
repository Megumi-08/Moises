import { useState, useRef, useEffect } from 'react';
import { Heart, User, ShoppingBag, Search, X, ArrowRight } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getCloudWishlist, clearLocalWishlist } from '../redux/wishlistSlice';
import { useSizeGuide } from '../context/useSizeGuide';
import { Navigation, IconButton, SearchBar } from './ui';

const LOGO_SRC = '/assets/images/Moises_Logo_on_a_Glossy_Halftone_Background_781176ec.png';

const PRIMARY_NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/fashion', label: 'Fashion' },
  { to: '/beauty', label: 'Beauty' },
  { to: '/ai-stylist', label: 'AI Stylist' },
];

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { openSizeGuide } = useSizeGuide();

  const [searchOpen, setSearchOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const desktopSearchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  const cartItems = useSelector((state) => state.cart.cartItems);
  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems) || [];
  const cartItemCount = cartItems
    ? cartItems.reduce((sum, item) => sum + (item.cartQuantity || 1), 0)
    : 0;
  const userInfo = useSelector((state) => state.auth.userInfo);

  const isHomeRoute = location.pathname === '/';

  useEffect(() => {
    if (userInfo?.token) {
      dispatch(getCloudWishlist());
    } else {
      dispatch(clearLocalWishlist());
    }
  }, [dispatch, userInfo?.token]);

  useEffect(() => {
    if (!searchOpen) return;
    const targetInput =
      window.innerWidth >= 1024 ? desktopSearchInputRef.current : mobileSearchInputRef.current;
    if (targetInput) {
      targetInput.focus();
    }
  }, [searchOpen]);

  const handleSearchSubmit = (submittedKeyword) => {
    const trimmed = (submittedKeyword ?? keyword).trim();
    if (trimmed) {
      navigate(`/shop?search=${encodeURIComponent(trimmed)}`);
      setKeyword('');
    } else {
      navigate('/shop');
    }
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const brand = (
    <Link
      to="/"
      className="ds-brand-link"
      aria-label="Moises Home"
      onClick={() => {
        setMobileMenuOpen(false);
        setSearchOpen(false);
      }}
    >
      {!logoError ? (
        <span className="ds-brand-logo">
          <img
            src={LOGO_SRC}
            alt="Moises"
            referrerPolicy="no-referrer"
            onError={() => setLogoError(true)}
            className="ds-brand-logo__img"
          />
        </span>
      ) : (
        <span className="ds-brand-fallback">Moises.</span>
      )}
    </Link>
  );

  const actions = (
    <>
      {/* Desktop inline expandable search */}
      <div className="ds-nav__desktop-search">
        {searchOpen ? (
          <div className="ds-nav__inline-search">
            <SearchBar
              ref={desktopSearchInputRef}
              compact
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSubmit={handleSearchSubmit}
              onClear={() => setKeyword('')}
              placeholder="Search pieces..."
            />
            <IconButton
              size="sm"
              variant="ghost"
              aria-label="Close search"
              onClick={() => setSearchOpen(false)}
            >
              <X size={15} strokeWidth={1.75} />
            </IconButton>
          </div>
        ) : (
          <IconButton
            size="md"
            aria-label="Search products"
            title="Search"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={17} strokeWidth={1.75} />
          </IconButton>
        )}
      </div>

      {/* Tablet & Mobile compact search toggle (opens full-width tray below bar) */}
      <IconButton
        size="md"
        aria-label={searchOpen ? 'Close search' : 'Open search'}
        aria-expanded={searchOpen}
        title="Search"
        onClick={() => setSearchOpen((prev) => !prev)}
        className="ds-nav__compact-search-btn"
      >
        {searchOpen ? <X size={17} strokeWidth={1.75} /> : <Search size={17} strokeWidth={1.75} />}
      </IconButton>

      <Link
        to="/wishlist"
        aria-label="Wishlist"
        title="Wishlist"
        className="ds-icon-btn ds-icon-btn--md ds-nav__wishlist-btn"
      >
        <Heart size={17} strokeWidth={1.75} />
      </Link>

      {userInfo ? (
        <Link
          to="/account"
          aria-label={`Account (${userInfo.name})`}
          title={`Hi, ${userInfo.name.split(' ')[0]}`}
          className="ds-icon-btn ds-icon-btn--md ds-icon-btn--charcoal"
        >
          <span className="moises-user-initial">
            {userInfo.name.charAt(0).toUpperCase()}
          </span>
        </Link>
      ) : (
        <Link
          to="/login"
          aria-label="Sign in"
          title="Account"
          className="ds-icon-btn ds-icon-btn--md"
        >
          <User size={17} strokeWidth={1.75} />
        </Link>
      )}

      <Link
        to="/cart"
        aria-label="Shopping bag"
        title="Shopping Bag"
        className="ds-icon-btn ds-icon-btn--md"
      >
        <ShoppingBag size={17} strokeWidth={1.75} />
        {cartItemCount > 0 && <span className="ds-icon-btn__count">{cartItemCount}</span>}
      </Link>
    </>
  );

  const searchPanel = searchOpen ? (
    <div className="ds-nav__mobile-search-tray">
      <SearchBar
        ref={mobileSearchInputRef}
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onSubmit={handleSearchSubmit}
        onClear={() => setKeyword('')}
        placeholder="Search fashion, skincare, fragrances..."
      />
    </div>
  ) : null;

  const mobileTopSlot = (
    <SearchBar
      value={keyword}
      onChange={(e) => setKeyword(e.target.value)}
      onSubmit={handleSearchSubmit}
      onClear={() => setKeyword('')}
      placeholder="Search products..."
    />
  );

  const mobileExtraLinks = [
    {
      id: 'size-fit-guide',
      label: 'Size & Fit Guide',
      onClick: () =>
        openSizeGuide({
          initialTab: location.pathname.includes('beauty') ? 'beauty' : 'clothing',
        }),
    },
  ];

  const mobileQuickLinksSlot = (
    <div className="bread-crumb-toggle-mobile-viewport__quick">
      <Link
        to="/wishlist"
        className="bread-crumb-toggle-mobile-viewport__quick-btn"
        onClick={() => setMobileMenuOpen(false)}
      >
        <Heart size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>Wishlist</span>
        {wishlistItems.length > 0 && (
          <span className="bread-crumb-toggle-mobile-viewport__quick-count tabular-nums">
            {wishlistItems.length}
          </span>
        )}
      </Link>
      <Link
        to="/cart"
        aria-label="Shopping Bag"
        className="bread-crumb-toggle-mobile-viewport__quick-btn"
        onClick={() => setMobileMenuOpen(false)}
      >
        <ShoppingBag size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>Bag</span>
        <span className="bread-crumb-toggle-mobile-viewport__quick-count tabular-nums">
          {cartItemCount}
        </span>
      </Link>
    </div>
  );

  const mobileFooterSlot = (
    <div className="bread-crumb-toggle-mobile-viewport__profile">
      <Link
        to={userInfo ? '/account' : '/login'}
        className="bread-crumb-toggle-mobile-viewport__profile-link"
        onClick={() => setMobileMenuOpen(false)}
      >
        <span className="bread-crumb-toggle-mobile-viewport__avatar" aria-hidden="true">
          {userInfo ? userInfo.name.charAt(0).toUpperCase() : <User size={16} strokeWidth={1.75} />}
        </span>
        <span className="bread-crumb-toggle-mobile-viewport__profile-meta">
          <strong>{userInfo ? userInfo.name : 'Moises'}</strong>
          <span>{userInfo ? 'Manage account & orders' : 'Sign in or create account'}</span>
        </span>
      </Link>

      <button
        type="button"
        onClick={() => {
          setMobileMenuOpen(false);
          navigate(userInfo ? '/account' : '/login');
        }}
        aria-label={userInfo ? 'Open account' : 'Sign in'}
        title={userInfo ? 'My Account' : 'Sign in'}
        className="bread-crumb-toggle-mobile-viewport__action-circle"
      >
        <ArrowRight size={16} strokeWidth={1.85} />
      </button>
    </div>
  );

  return (
    <Navigation
      brand={brand}
      links={PRIMARY_NAV_LINKS}
      actions={actions}
      transparentOverHero={isHomeRoute}
      searchPanel={searchPanel}
      mobileOpen={mobileMenuOpen}
      onToggleMobile={() => setMobileMenuOpen((prev) => !prev)}
      onCloseMobile={() => setMobileMenuOpen(false)}
      mobileTopSlot={mobileTopSlot}
      mobileQuickLinksSlot={mobileQuickLinksSlot}
      mobileFooterSlot={mobileFooterSlot}
      mobileExtraLinks={mobileExtraLinks}
    />
  );
}

export default Navbar;