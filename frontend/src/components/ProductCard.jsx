import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingBag, Star } from 'lucide-react';
import { toast } from '../lib/notify';
import { addToCart } from '../redux/cartSlice';
import { addToCloudWishlist, removeFromCloudWishlist } from '../redux/wishlistSlice';
import SpotlightCard from './reactbits/SpotlightCard';
import { Button, Badge, WishlistHeartButton } from './ui';

function ProductCard({ product, layout = 'grid', className = '', style = {} }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [secondaryImgError, setSecondaryImgError] = useState(false);
  const [quickSize, setQuickSize] = useState('M');

  const { userInfo } = useSelector((state) => state.auth);
  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems) || [];
  const inWishlist = wishlistItems.some((item) => item._id === product._id);

  const isFashion = product.category === 'fashion';
  const isOutOfStock = product.stock === 0;

  const originalPrice = Number(product.originalPrice || product.compareAtPrice || 0);
  const currentPrice = Number(product.price || 0);
  const computedDiscount =
    product.discountPercentage > 0
      ? Math.round(product.discountPercentage)
      : originalPrice > currentPrice && currentPrice > 0
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;

  const handleQuickAdd = (e, sizeOverride) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    const chosenSize = sizeOverride || (isFashion ? quickSize : 'Standard');
    dispatch(
      addToCart({
        ...product,
        cartQuantity: 1,
        size: chosenSize,
      })
    );
    toast.success(`${product.name}${isFashion ? ` (${chosenSize})` : ''} added to bag`);
  };

  const handleToggleWishlist = (e) => {
    e.stopPropagation();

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

  const stockLabel =
    isOutOfStock
      ? 'Out of Stock'
      : product.stock <= 5
        ? `Only ${product.stock} left`
        : 'In Stock';

  const primarySrc = product.images && product.images.length > 0 ? product.images[0] : '';
  const secondarySrc =
    product.images && product.images.length > 1 ? product.images[1] : '';

  const hasRating = Number(product.ratings || 0) > 0 || Number(product.numReviews || 0) > 0;

  return (
    <SpotlightCard
      className={`moises-product-card ${layout === 'list' ? 'moises-product-card--list' : ''} ${className}`}
      style={style}
    >
      <div className="moises-product-card__media">
        <Link to={`/product/${product._id}`} className="moises-product-card__image-link">
          {primarySrc && !imgError ? (
            <>
              <img
                src={primarySrc}
                alt={product.name}
                decoding="async"
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgError(true)}
                className={`moises-product-card__img ${secondarySrc && !secondaryImgError ? 'has-secondary' : ''}`}
              />
              {secondarySrc && !secondaryImgError && (
                <img
                  src={secondarySrc}
                  alt={`${product.name} alternate view`}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setSecondaryImgError(true)}
                  className="moises-product-card__img moises-product-card__img--secondary"
                />
              )}
            </>
          ) : (
            <div className="moises-product-card__fallback" aria-label={product.name}>
              <span className="moises-product-card__fallback-cat">{product.category}</span>
              <span className="moises-product-card__fallback-title">{product.name}</span>
            </div>
          )}
        </Link>

        {computedDiscount > 0 && (
          <div className="moises-product-card__discount-tag">
            <Badge tone="charcoal">-{computedDiscount}%</Badge>
          </div>
        )}

        <WishlistHeartButton
          checked={inWishlist}
          ariaLabel={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          onToggle={handleToggleWishlist}
          size="card"
          className="moises-product-card__wish"
        />

        {layout === 'grid' && (
          <div className="moises-product-card__quick-bar">
            {isFashion && !isOutOfStock && (
              <div
                className="moises-product-card__quick-sizes"
                role="group"
                aria-label="Quick select size"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                {['S', 'M', 'L'].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setQuickSize(sz);
                    }}
                    className={`moises-product-card__size-chip ${quickSize === sz ? 'is-active' : ''}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            )}

            <Button
              variant="primary"
              size="sm"
              fullWidth
              disabled={isOutOfStock}
              onClick={(e) => handleQuickAdd(e)}
              leftIcon={<ShoppingBag size={14} strokeWidth={1.75} />}
            >
              {isOutOfStock
                ? 'Sold Out'
                : isFashion
                  ? `Quick Add · ${quickSize}`
                  : 'Quick Add'}
            </Button>
          </div>
        )}
      </div>

      <div className="moises-product-card__body">
        <Link to={`/product/${product._id}`} className="moises-product-card__link-area">
          <div className="moises-product-card__meta">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                isOutOfStock
                  ? 'is-out-of-stock'
                  : product.stock <= 5
                    ? 'is-low-stock'
                    : ''
              }
            >
              {stockLabel}
            </span>
          </div>

          <h3 className="moises-product-card__title">{product.name}</h3>

          {layout === 'list' && product.description && (
            <p className="moises-product-card__excerpt">{product.description}</p>
          )}

          <div className="moises-product-card__footer">
            <div className="moises-product-card__price-group">
              <span className="moises-product-card__price tabular-nums">
                ₹{currentPrice.toLocaleString()}
              </span>
              {originalPrice > currentPrice && (
                <span className="moises-product-card__compare tabular-nums">
                  ₹{originalPrice.toLocaleString()}
                </span>
              )}
            </div>

            {hasRating && (
              <span className="moises-product-card__rating tabular-nums">
                <Star size={13} fill="#B68A45" color="#B68A45" />
                <span>{Number(product.ratings || 0).toFixed(1)}</span>
                {product.numReviews > 0 && (
                  <span className="moises-product-card__reviews">({product.numReviews})</span>
                )}
              </span>
            )}
          </div>
        </Link>

        {/* Dedicated touch-friendly Quick Add bar for mobile/tablet & list mode */}
        <div
          className={`moises-product-card__touch-actions ${layout === 'list' ? 'is-always-visible' : ''}`}
        >
          <Button
            variant={isOutOfStock ? 'secondary' : 'outline'}
            size="sm"
            fullWidth
            disabled={isOutOfStock}
            onClick={(e) => handleQuickAdd(e)}
            leftIcon={<ShoppingBag size={14} strokeWidth={1.75} />}
          >
            {isOutOfStock ? 'Sold Out' : 'Add to Bag'}
          </Button>
        </div>
      </div>
    </SpotlightCard>
  );
}

export default ProductCard;
