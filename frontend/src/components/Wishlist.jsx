import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  X,
  ShoppingBag,
  Heart,
  Copy,
  Check,
  Trash2,
  ArrowRight,
  Share2,
} from 'lucide-react';
import {
  getCloudWishlist,
  removeFromCloudWishlist,
  clearLocalWishlist,
} from '../redux/wishlistSlice';
import { addToCart } from '../redux/cartSlice';
import { toast } from '../lib/notify';
import { buildWishlistShareUrl, truncateMiddle } from '../lib/textFormat';
import { Button, EmptyState } from './ui';

function Wishlist() {
  const rawWishlistItems = useSelector((state) => state.wishlist.wishlistItems);
  const wishlistItems = useMemo(() => rawWishlistItems || [], [rawWishlistItems]);
  const userInfo = useSelector((state) => state.auth.userInfo);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [imgErrors, setImgErrors] = useState({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (userInfo) {
      dispatch(getCloudWishlist());
    }
  }, [dispatch, userInfo]);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://moises.store';
    return buildWishlistShareUrl(origin, wishlistItems);
  }, [wishlistItems]);

  const displayShareUrl = useMemo(() => truncateMiddle(shareUrl, 40), [shareUrl]);

  const handleAddSingle = (item) => {
    if (Number(item.stock ?? 0) === 0) {
      toast.info('This piece is currently out of stock.');
      return;
    }
    const chosenSize =
      item.size || (item.category === 'fashion' ? 'M' : 'Standard');
    dispatch(addToCart({ ...item, cartQuantity: 1, size: chosenSize }));
    toast.success(`${item.name} added to bag`);
  };

  const handleAddAllToCart = () => {
    const available = wishlistItems.filter((item) => Number(item.stock ?? 1) > 0);
    if (available.length === 0) {
      toast.warning('No in-stock wishlist items available to add.');
      return;
    }
    available.forEach((item) => {
      const chosenSize =
        item.size || (item.category === 'fashion' ? 'M' : 'Standard');
      dispatch(addToCart({ ...item, cartQuantity: 1, size: chosenSize }));
    });
    toast.success(
      `Added ${available.length} ${available.length === 1 ? 'piece' : 'pieces'} to bag`
    );
  };

  const handleRemoveItem = (item) => {
    dispatch(removeFromCloudWishlist(item));
  };

  const handleClearWishlist = () => {
    dispatch(clearLocalWishlist());
  };

  const handleCopyShareLink = async () => {
    try {
      let didCopy = false;
      if (navigator?.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(shareUrl);
          didCopy = true;
        } catch {
          didCopy = false;
        }
      }
      if (!didCopy) {
        const helper = document.createElement('textarea');
        helper.value = shareUrl;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.left = '-9999px';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        didCopy = document.execCommand('copy');
        document.body.removeChild(helper);
      }
      if (didCopy) {
        setCopied(true);
        toast.success('Wishlist link copied to clipboard.');
        window.setTimeout(() => setCopied(false), 2400);
      } else {
        toast.error('Unable to copy link automatically. Please copy from the field.');
      }
    } catch {
      toast.error('Unable to copy link automatically. Please copy from the field.');
    }
  };

  return (
    <div className="moises-wishlist">
      <div className="moises-wishlist__shell">
        <header className="moises-wishlist__header">
          <div>
            <p className="moises-section__eyebrow">Saved Curation</p>
            <h1 className="moises-wishlist__title">Wishlist</h1>
          </div>
          {wishlistItems.length > 0 && (
            <div className="moises-wishlist__header-meta">
              <span className="tabular-nums">
                {wishlistItems.length} {wishlistItems.length === 1 ? 'saved piece' : 'saved pieces'}
              </span>
              <button
                type="button"
                onClick={handleClearWishlist}
                className="moises-wishlist__clear-btn"
              >
                <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Clear Wishlist</span>
              </button>
            </div>
          )}
        </header>

        {wishlistItems.length === 0 ? (
          <EmptyState
            icon={<Heart size={28} strokeWidth={1.6} />}
            title="Your wishlist is empty"
            description="Bookmark silhouettes and skincare rituals while browsing so you can revisit or transfer them to your bag anytime."
            action={
              <Button variant="primary" size="md" onClick={() => navigate('/shop')}>
                Explore Collection
              </Button>
            }
          />
        ) : (
          <div className="moises-wishlist__panel">
            {/* Desktop Column Header */}
            <div className="moises-wishlist__head-row" aria-hidden="true">
              <span />
              <span>Product</span>
              <span>Price</span>
              <span>Availability</span>
              <span className="moises-wishlist__head-action">Action</span>
            </div>

            {/* Bounded Scroll Container across Mobile, Tablet & Desktop */}
            <div
              className="moises-wishlist__scroll"
              role="region"
              aria-label="Saved wishlist items"
              data-lenis-prevent="true"
            >
              {wishlistItems.map((item) => {
                const key = item._id || item.id;
                const imgSrc =
                  item.images && item.images.length > 0 ? item.images[0] : item.image;
                const hasError = Boolean(imgErrors[key]);
                const stockCount = item.stock ?? 10;
                const isOutOfStock = stockCount === 0;
                const isLowStock = stockCount > 0 && stockCount <= 5;
                const stockText = isOutOfStock
                  ? 'Out of Stock'
                  : isLowStock
                    ? `Low Stock — Only ${stockCount} left`
                    : 'In Stock';

                return (
                  <article key={key} className="moises-wishlist__item">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      className="moises-wishlist__remove"
                    >
                      <X size={16} strokeWidth={1.75} />
                    </button>

                    <div className="moises-wishlist__product">
                      <Link
                        to={`/product/${item._id}`}
                        className="moises-wishlist__media"
                      >
                        {imgSrc && !hasError ? (
                          <img
                            src={imgSrc}
                            alt={item.name}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [key]: true }))
                            }
                            className="moises-wishlist__img"
                          />
                        ) : (
                          <div className="moises-product-card__fallback">
                            <span className="moises-product-card__fallback-cat">
                              {item.category || 'Moises'}
                            </span>
                          </div>
                        )}
                      </Link>

                      <div className="moises-wishlist__copy">
                        <div className="moises-wishlist__tags">
                          {item.category && (
                            <span className="is-capitalize">{item.category}</span>
                          )}
                          {item.color && <span>{item.color}</span>}
                          {item.size && <span>Size {item.size}</span>}
                        </div>
                        <Link
                          to={`/product/${item._id}`}
                          className="moises-wishlist__name"
                        >
                          {item.name}
                        </Link>
                      </div>
                    </div>

                    <div className="moises-wishlist__meta-row">
                      <div className="moises-wishlist__price tabular-nums">
                        ₹{Number(item.price || 0).toLocaleString()}
                      </div>

                      <div
                        className={`moises-wishlist__stock ${
                          isOutOfStock
                            ? 'is-out'
                            : isLowStock
                              ? 'is-low'
                              : 'is-in'
                        }`}
                      >
                        <span className="moises-wishlist__stock-dot" aria-hidden="true" />
                        <span>{stockText}</span>
                      </div>
                    </div>

                    <div className="moises-wishlist__action">
                      <Button
                        variant={isOutOfStock ? 'secondary' : 'primary'}
                        size="sm"
                        disabled={isOutOfStock}
                        onClick={() => handleAddSingle(item)}
                        leftIcon={<ShoppingBag size={14} strokeWidth={1.75} />}
                      >
                        {isOutOfStock ? 'Sold Out' : 'Add to Bag'}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Footer Controls */}
            <div className="moises-wishlist__footer">
              <div className="moises-wishlist__share">
                <span className="moises-wishlist__share-label">
                  <Share2 size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Share Link</span>
                </span>
                <div className="moises-wishlist__share-box">
                  <input
                    type="text"
                    readOnly
                    value={displayShareUrl}
                    title={shareUrl}
                    aria-label="Shareable wishlist link"
                    className="moises-wishlist__share-input slashed-zero"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCopyShareLink}
                    leftIcon={
                      copied ? (
                        <Check size={14} strokeWidth={2} />
                      ) : (
                        <Copy size={14} strokeWidth={1.75} />
                      )
                    }
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>

              <div className="moises-wishlist__bulk">
                <Link to="/shop" className="moises-editorial__text-link">
                  <span>Continue Browsing</span>
                  <ArrowRight size={14} className="moises-cta-arrow" />
                </Link>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleAddAllToCart}
                  leftIcon={<ShoppingBag size={15} strokeWidth={1.75} />}
                >
                  Add All to Bag
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Wishlist;