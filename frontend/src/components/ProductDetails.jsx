import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Minus,
  Plus,
  ShoppingBag,
  Star,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Truck,
  ShieldCheck,
  RotateCcw,
  ArrowRight,
  PackageSearch,
  Ruler,
} from 'lucide-react';
import { toast } from '../lib/notify';
import { addToCart } from '../redux/cartSlice';
import { addToCloudWishlist, removeFromCloudWishlist } from '../redux/wishlistSlice';
import { useSizeGuide } from '../context/useSizeGuide';
import ProductReviews from './ProductReviews';
import ProductCard from './ProductCard';
import { Button, Badge, LoadingSkeleton, EmptyState, Modal, SectionHeading, WishlistHeartButton } from './ui';
import { scrollToAnchor } from '../hooks/useLenisScroll';

const FASHION_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

function ProductDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { openSizeGuide } = useSizeGuide();

  const { userInfo } = useSelector((state) => state.auth);
  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems) || [];

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imgErrorMap, setImgErrorMap] = useState({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('M');
  const [activeTab, setActiveTab] = useState('description');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const tabsRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const loadProduct = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setFetchError('');

      try {
        const response = await fetch(`/api/products/${id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Product not found');
        }
        if (cancelled) return;

        setProduct(data);
        setActiveImageIdx(0);
        setImgErrorMap({});
        setQuantity(1);
        setSelectedSize(data.category === 'fashion' ? 'M' : 'Standard');

        try {
          const relRes = await fetch(
            `/api/products?category=${encodeURIComponent(data.category || '')}&pageNumber=1`
          );
          if (relRes.ok && !cancelled) {
            const relData = await relRes.json();
            const others = (relData.products || [])
              .filter((item) => item._id !== data._id)
              .slice(0, 4);
            setRelatedProducts(others);
          }
        } catch {
          if (!cancelled) setRelatedProducts([]);
        }
      } catch (error) {
        if (!cancelled) {
          setFetchError(error?.message || 'Unable to load product details.');
          setProduct(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const refreshAfterReview = useCallback(async () => {
    try {
      const response = await fetch(`/api/products/${id}`);
      if (response.ok) {
        const data = await response.json();
        setProduct(data);
      }
    } catch {
      // Keep current product state if refresh fails
    }
  }, [id]);

  if (loading) {
    return (
      <div className="moises-pdp">
        <div className="moises-pdp__shell">
          <div className="moises-pdp__grid">
            <LoadingSkeleton variant="card" count={1} />
            <LoadingSkeleton variant="card" count={1} />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="moises-pdp">
        <div className="moises-pdp__shell">
          <EmptyState
            icon={<PackageSearch size={26} strokeWidth={1.6} />}
            title="Piece Not Found"
            description={fetchError || 'This item may have been archived or moved.'}
            action={
              <Button variant="primary" size="md" onClick={() => navigate('/shop')}>
                Return to Collection
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : [];
  const currentImg = images[activeImageIdx] || images[0] || '';
  const hasCurrentImgError = Boolean(imgErrorMap[activeImageIdx]);

  const inWishlist = wishlistItems.some((item) => item._id === product._id);
  const isFashion = product.category === 'fashion';
  const isOutOfStock = product.stock === 0;
  const maxStock = Math.max(1, product.stock || 1);

  const originalPrice = Number(product.originalPrice || product.compareAtPrice || 0);
  const currentPrice = Number(product.price || 0);
  const computedDiscount =
    product.discountPercentage > 0
      ? Math.round(product.discountPercentage)
      : originalPrice > currentPrice && currentPrice > 0
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;

  const stockLabel = isOutOfStock
    ? 'Out of Stock'
    : product.stock <= 5
      ? `Low Stock — Only ${product.stock} left`
      : 'In Stock · Ready to Ship';

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const chosenSize = isFashion ? selectedSize : 'Standard';
    dispatch(addToCart({ ...product, cartQuantity: quantity, size: chosenSize }));
    toast.success(
      `${quantity} × ${product.name}${isFashion ? ` (${chosenSize})` : ''} added to bag`
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2600);
  };

  const handleToggleWishlist = () => {
    if (!userInfo) {
      toast.info('Please log in to save items to your wishlist.');
      navigate('/login');
      return;
    }
    if (inWishlist) {
      dispatch(removeFromCloudWishlist(product));
    } else {
      dispatch(addToCloudWishlist(product));
    }
  };

  const handleCycleImage = (dir) => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev + dir + images.length) % images.length);
  };

  const handleJumpToReviews = () => {
    setActiveTab('reviews');
    if (tabsRef.current) {
      scrollToAnchor('#pdp-tabs');
    }
  };

  return (
    <div className="moises-pdp">
      <div className="moises-pdp__shell">
        {/* Clean Unboxed Breadcrumb */}
        <nav className="moises-pdp__breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/shop">Shop</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/${product.category || 'shop'}`} className="is-capitalize">
            {product.category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="is-current">{product.name}</span>
        </nav>

        {/* Contiguous 2-Column PDP Split: Sticky Gallery Left + Purchase Module Right */}
        <div className="moises-pdp__grid">
          {/* LEFT: Gallery */}
          <div className="moises-pdp__gallery">
            <div className="moises-pdp__stage">
              {currentImg && !hasCurrentImgError ? (
                <img
                  key={currentImg}
                  src={currentImg}
                  alt={product.name}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrorMap((prev) => ({ ...prev, [activeImageIdx]: true }))
                  }
                  className="moises-pdp__main-img"
                  onClick={() => setLightboxOpen(true)}
                />
              ) : (
                <div className="moises-product-card__fallback" aria-label={product.name}>
                  <span className="moises-product-card__fallback-cat">{product.category}</span>
                  <span className="moises-product-card__fallback-title">{product.name}</span>
                </div>
              )}

              {computedDiscount > 0 && (
                <div className="moises-pdp__badge">
                  <Badge tone="charcoal">-{computedDiscount}%</Badge>
                </div>
              )}

              {currentImg && !hasCurrentImgError && (
                <button
                  type="button"
                  aria-label="Enlarge product image"
                  onClick={() => setLightboxOpen(true)}
                  className="moises-pdp__zoom-btn"
                >
                  <Maximize2 size={16} strokeWidth={1.75} />
                </button>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => handleCycleImage(-1)}
                    className="moises-pdp__nav-arrow is-prev"
                  >
                    <ChevronLeft size={18} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => handleCycleImage(1)}
                    className="moises-pdp__nav-arrow is-next"
                  >
                    <ChevronRight size={18} strokeWidth={1.75} />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="moises-pdp__thumbs" role="tablist" aria-label="Product gallery views">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={activeImageIdx === idx}
                    aria-label={`View angle ${idx + 1}`}
                    onClick={() => setActiveImageIdx(idx)}
                    className={`moises-pdp__thumb-btn ${activeImageIdx === idx ? 'is-active' : ''}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Contiguous Purchase Module */}
          <div className="moises-pdp__info">
            <div className="moises-pdp__meta-line">
              <span className="is-capitalize">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className={isOutOfStock ? 'is-danger' : 'is-available'}>
                {stockLabel}
              </span>
            </div>

            <h1 className="moises-pdp__title">{product.name}</h1>

            <div className="moises-pdp__price-rating">
              <div className="moises-pdp__price-block">
                <span className="moises-pdp__price tabular-nums">
                  ₹{currentPrice.toLocaleString()}
                </span>
                {originalPrice > currentPrice && (
                  <span className="moises-pdp__compare tabular-nums">
                    ₹{originalPrice.toLocaleString()}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleJumpToReviews}
                className="moises-pdp__rating-link tabular-nums"
              >
                <Star size={14} fill="#C69749" stroke="#C69749" />
                <span>{Number(product.ratings || 0).toFixed(1)}</span>
                <span className="is-muted">({product.numReviews || 0} reviews)</span>
              </button>
            </div>

            <p className="moises-pdp__description">{product.description}</p>

            {/* Variant / Size Selection */}
            <div className="moises-pdp__variants">
              <div className="moises-pdp__variant-header">
                <span>
                  {isFashion ? 'Select Size' : 'Edition / Volume'}{' '}
                  <strong className="moises-pdp__variant-selected">
                    · {isFashion ? selectedSize : 'Standard'}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    openSizeGuide({
                      initialTab: isFashion ? 'clothing' : 'beauty',
                      currentSize: selectedSize,
                      productName: product.name,
                      onApplySize: isFashion ? (sz) => setSelectedSize(sz) : null,
                    })
                  }
                  className="moises-pdp__fit-trigger"
                >
                  <Ruler size={13} strokeWidth={1.85} aria-hidden="true" />
                  <span>{isFashion ? 'Size & Fit Guide' : 'Volume & Routine Guide'}</span>
                </button>
              </div>

              {isFashion ? (
                <div className="moises-pdp__size-grid" role="group" aria-label="Select size">
                  {FASHION_SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={selectedSize === size}
                      onClick={() => setSelectedSize(size)}
                      className={`moises-pdp__size-btn ${selectedSize === size ? 'is-active' : ''}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="moises-pdp__size-grid">
                  <button type="button" aria-pressed="true" className="moises-pdp__size-btn is-active">
                    Standard Size
                  </button>
                </div>
              )}
            </div>

            {/* Quantity Stepper + Primary Buy CTA + Wishlist */}
            <div className="moises-pdp__purchase-row">
              <div className="moises-pdp__qty" role="group" aria-label="Quantity">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1 || isOutOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="moises-pdp__qty-btn"
                >
                  <Minus size={15} />
                </button>
                <span className="moises-pdp__qty-val tabular-nums">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= maxStock || isOutOfStock}
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  className="moises-pdp__qty-btn"
                >
                  <Plus size={15} />
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                leftIcon={<ShoppingBag size={17} strokeWidth={1.75} />}
                className="moises-pdp__add-btn"
              >
                {isOutOfStock
                  ? 'Out of Stock'
                  : addedFeedback
                    ? 'Added to Bag'
                    : `Add to Bag · ₹${(currentPrice * quantity).toLocaleString()}`}
              </Button>

              <WishlistHeartButton
                size="lg"
                checked={inWishlist}
                ariaLabel={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                onToggle={handleToggleWishlist}
                className="moises-pdp__wish-btn"
              />
            </div>

            {addedFeedback && (
              <div className="moises-pdp__post-add">
                <span>Item added to your shopping bag.</span>
                <Link to="/cart" className="moises-pdp__view-bag">
                  <span>View Bag</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}

            {/* Service Guarantees */}
            <div className="moises-pdp__assurances">
              <div className="moises-pdp__assurance-item">
                <Truck size={16} strokeWidth={1.75} />
                <span>Complimentary shipping over ₹999 · Dispatches within 24h</span>
              </div>
              <div className="moises-pdp__assurance-item">
                <RotateCcw size={16} strokeWidth={1.75} />
                <span>14-day effortless returns & size exchanges</span>
              </div>
              <div className="moises-pdp__assurance-item">
                <ShieldCheck size={16} strokeWidth={1.75} />
                <span>Verified Moises craftsmanship & secure checkout</span>
              </div>
            </div>
          </div>
        </div>

        {/* Editorial Details & Reviews Tabs */}
        <section id="pdp-tabs" ref={tabsRef} className="moises-pdp__tabs-panel">
          <div className="moises-pdp__tab-list" role="tablist" aria-label="Product details tabs">
            {[
              { id: 'description', label: 'Details & Story' },
              { id: 'specifications', label: 'Specifications & Care' },
              { id: 'reviews', label: `Reviews (${product.numReviews || 0})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`moises-pdp__tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="moises-pdp__tab-content">
            {activeTab === 'description' && (
              <div className="moises-pdp__prose">
                <p>{product.description}</p>
              </div>
            )}

            {activeTab === 'specifications' && (
              <dl className="moises-pdp__specs">
                <div className="moises-pdp__spec-row">
                  <dt>Category</dt>
                  <dd className="is-capitalize">{product.category}</dd>
                </div>
                <div className="moises-pdp__spec-row">
                  <dt>Availability</dt>
                  <dd>{isOutOfStock ? 'Currently Sold Out' : `${product.stock} units ready to ship`}</dd>
                </div>
                <div className="moises-pdp__spec-row">
                  <dt>{isFashion ? 'Sizing Range' : 'Format'}</dt>
                  <dd>{isFashion ? 'S, M, L, XL, XXL (True to tailored fit)' : 'Full Retail Size'}</dd>
                </div>
                <div className="moises-pdp__spec-row">
                  <dt>Dispatch</dt>
                  <dd>Ships within 24 business hours in recyclable archival packaging</dd>
                </div>
              </dl>
            )}

            {activeTab === 'reviews' && (
              <ProductReviews product={product} onReviewSubmitted={refreshAfterReview} />
            )}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="moises-pdp__related" aria-label="Related products">
            <SectionHeading
              eyebrow="Curated Pairings"
              title="You May Also Like"
              action={
                <Link to={`/${product.category || 'shop'}`} className="moises-section__link">
                  <span>View Category</span>
                  <ArrowRight size={15} className="moises-cta-arrow" />
                </Link>
              }
            />
            <div className="moises-pdp__related-grid">
              {relatedProducts.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Compact Sticky Purchase Bar (<= 15% viewport height) */}
      <div className="moises-pdp__mobile-bar">
        <div className="moises-pdp__mobile-meta">
          <span className="moises-pdp__mobile-name">{product.name}</span>
          <span className="moises-pdp__mobile-price tabular-nums">
            ₹{currentPrice.toLocaleString()}
          </span>
        </div>
        <Button
          variant="primary"
          size="md"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          leftIcon={<ShoppingBag size={15} />}
        >
          {isOutOfStock ? 'Sold Out' : 'Add to Bag'}
        </Button>
      </div>

      {/* Fullscreen Image Lightbox Modal */}
      <Modal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={product.name}
        size="lg"
      >
        <div className="moises-pdp__lightbox">
          {currentImg && (
            <img
              src={currentImg}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="moises-pdp__lightbox-img"
            />
          )}
        </div>
      </Modal>
    </div>
  );
}

export default ProductDetails;