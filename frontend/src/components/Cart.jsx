import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, Heart, ShieldCheck, Truck } from 'lucide-react';
import { toast } from '../lib/notify';
import { removeFromCart, decreaseCart, increaseCart, clearCart } from '../redux/cartSlice';
import { Button, EmptyState } from './ui';

function Cart() {
  const cartItems = useSelector((state) => state.cart.cartItems) || [];
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [imgErrors, setImgErrors] = useState({});

  const totalCount = cartItems.reduce((sum, item) => sum + (item.cartQuantity || 1), 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.cartQuantity || 1),
    0
  );
  const freeShippingThreshold = 999;
  const shipping = subtotal === 0 ? 0 : subtotal > freeShippingThreshold ? 0 : 100;
  const tax = Number((0.18 * subtotal).toFixed(2));
  const total = subtotal + shipping + tax;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  const handleIncrease = (item) => {
    if (item.stock && item.cartQuantity >= item.stock) {
      toast.info(`Only ${item.stock} units available in stock.`);
      return;
    }
    dispatch(increaseCart(item));
  };

  const handleDecrease = (item) => {
    dispatch(decreaseCart(item));
  };

  const handleRemove = (item) => {
    dispatch(removeFromCart(item));
    toast.info(`Removed ${item.name} from bag`);
  };

  const handleProceedToCheckout = () => {
    if (cartItems.length === 0) {
      toast.info('Your shopping bag is empty.');
      return;
    }
    if (!userInfo) {
      toast.info('Please log in to complete your purchase.');
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="moises-cart">
      <div className="moises-cart__shell">
        <header className="moises-cart__header">
          <div>
            <p className="moises-section__eyebrow">Shopping Bag</p>
            <h1 className="moises-cart__title">Your Curated Selection</h1>
          </div>
          {cartItems.length > 0 && (
            <div className="moises-cart__header-meta">
              <span className="tabular-nums">
                {totalCount} {totalCount === 1 ? 'piece' : 'pieces'}
              </span>
              <button
                type="button"
                onClick={() => {
                  dispatch(clearCart());
                  toast.info('Shopping bag cleared');
                }}
                className="moises-cart__clear-btn"
              >
                Clear Bag
              </button>
            </div>
          )}
        </header>

        {cartItems.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={28} strokeWidth={1.6} />}
            title="Your shopping bag is empty"
            description="Explore our tailored wardrobe pieces and botanical skincare essentials, or revisit your saved wishlist."
            action={
              <div className="moises-cart__empty-actions">
                <Button variant="primary" size="md" onClick={() => navigate('/shop')}>
                  Explore Collection
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => navigate('/wishlist')}
                  leftIcon={<Heart size={15} strokeWidth={1.75} />}
                >
                  View Wishlist
                </Button>
              </div>
            }
          />
        ) : (
          <div className="moises-cart__grid">
            {/* LEFT: Bounded Scrollable Cart Items List */}
            <div className="moises-cart__items">
              <div
                className="moises-cart__scroll"
                role="region"
                aria-label="Shopping bag items"
                data-lenis-prevent="true"
              >
                {cartItems.map((item) => {
                  const imgSrc = item.images && item.images.length > 0 ? item.images[0] : item.image;
                  const qty = item.cartQuantity || 1;
                  const lineTotal = Number(item.price || 0) * qty;
                  const hasError = Boolean(imgErrors[item._id]);

                  return (
                    <article key={`${item._id}-${item.size || 'std'}`} className="moises-cart-item">
                      <Link to={`/product/${item._id}`} className="moises-cart-item__media">
                        {imgSrc && !hasError ? (
                          <img
                            src={imgSrc}
                            alt={item.name}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [item._id]: true }))
                            }
                            className="moises-cart-item__img"
                          />
                        ) : (
                          <div className="moises-product-card__fallback">
                            <span className="moises-product-card__fallback-cat">{item.category}</span>
                          </div>
                        )}
                      </Link>

                      <div className="moises-cart-item__details">
                        <div className="moises-cart-item__top">
                          <div>
                            <div className="moises-cart-item__meta">
                              <span className="is-capitalize">{item.category || 'Collection'}</span>
                              {item.size && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Size: {item.size}</span>
                                </>
                              )}
                              {item.color && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.color}</span>
                                </>
                              )}
                            </div>
                            <Link to={`/product/${item._id}`} className="moises-cart-item__title">
                              {item.name}
                            </Link>
                          </div>

                          <div className="moises-cart-item__pricing">
                            <span className="moises-cart-item__line-total tabular-nums">
                              ₹{lineTotal.toLocaleString()}
                            </span>
                            {qty > 1 && (
                              <span className="moises-cart-item__unit tabular-nums">
                                ₹{Number(item.price || 0).toLocaleString()} each
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="moises-cart-item__controls">
                          <div className="moises-cart-item__stepper" role="group" aria-label={`Quantity for ${item.name}`}>
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => handleDecrease(item)}
                              className="moises-cart-item__step-btn"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="moises-cart-item__qty slashed-zero">{qty}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => handleIncrease(item)}
                              className="moises-cart-item__step-btn"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemove(item)}
                            className="moises-cart-item__remove"
                            aria-label={`Remove ${item.name} from bag`}
                          >
                            <Trash2 size={15} strokeWidth={1.75} />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="moises-cart__continue">
                <Link to="/shop" className="moises-editorial__text-link">
                  <span>Continue Shopping</span>
                  <ArrowRight size={14} className="moises-cta-arrow" />
                </Link>
              </div>
            </div>

            {/* RIGHT: Sticky Order Summary */}
            <aside className="moises-cart__summary" aria-label="Order summary">
              <h2 className="moises-cart__summary-title">Order Summary</h2>

              <div className="moises-cart__shipping-note">
                <Truck size={15} strokeWidth={1.75} />
                <span>
                  {remainingForFreeShipping === 0
                    ? 'You have unlocked complimentary shipping.'
                    : `Add ₹${remainingForFreeShipping.toLocaleString()} more for complimentary shipping.`}
                </span>
              </div>

              <dl className="moises-cart__totals">
                <div className="moises-cart__total-row">
                  <dt>Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})</dt>
                  <dd className="tabular-nums">
                    ₹{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </dd>
                </div>

                <div className="moises-cart__total-row">
                  <dt>Shipping</dt>
                  <dd className="tabular-nums">
                    {shipping === 0 ? 'Complimentary' : `₹${shipping.toLocaleString()}`}
                  </dd>
                </div>

                <div className="moises-cart__total-row">
                  <dt>Estimated GST (18%)</dt>
                  <dd className="tabular-nums">
                    ₹{tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </dd>
                </div>

                <div className="moises-cart__total-row is-grand">
                  <dt>Estimated Total</dt>
                  <dd className="tabular-nums">
                    ₹{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </dd>
                </div>
              </dl>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleProceedToCheckout}
                rightIcon={<ArrowRight size={16} strokeWidth={1.75} />}
              >
                {userInfo ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              </Button>

              <div className="moises-cart__trust">
                <ShieldCheck size={15} strokeWidth={1.75} />
                <span>Encrypted Stripe card payments &amp; Cash on Delivery supported</span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;