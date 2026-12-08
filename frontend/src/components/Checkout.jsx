import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  CreditCard,
  Banknote,
  Check,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react';
import { clearCart } from '../redux/cartSlice';
import { setOrder } from '../redux/orderSlice';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button, Input, EmptyState } from './ui';

const stripePublishableKey = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim();
const stripePromise = stripePublishableKey.startsWith('pk_')
  ? loadStripe(stripePublishableKey)
  : null;

const StripeCardCheckoutForm = ({
  totalPrice,
  shippingAddress,
  onOrderSaved,
  isProcessing,
  setIsProcessing,
  userInfo,
  onPaymentError,
}) => {
  const stripe = useStripe();
  const elements = useElements();

  const handleStripePayment = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    onPaymentError('');
    setIsProcessing(true);

    try {
      const intentRes = await fetch('/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify({ amount: totalPrice }),
      });

      const intentData = await intentRes.json();
      if (!intentRes.ok) {
        throw new Error(intentData.message || 'Failed to initialize card payment');
      }

      const { error, paymentIntent } = await stripe.confirmCardPayment(intentData.clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
          billing_details: {
            name: shippingAddress.fullName,
            address: {
              city: shippingAddress.city,
              postal_code: shippingAddress.postalCode,
              line1: shippingAddress.address,
            },
          },
        },
      });

      if (error) {
        const msg = error.message || 'Card authorization failed.';
        onPaymentError(msg);
        toast.error(`Payment failed: ${msg}`);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        await onOrderSaved(true);
      }
    } catch (error) {
      const msg = error?.message || 'Unable to process card payment. Please verify your details or choose Cash on Delivery.';
      onPaymentError(msg);
      toast.error(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleStripePayment} className="moises-checkout__card-form">
      <div className="moises-checkout__stripe-box">
        <CardElement
          options={{
            hidePostalCode: true,
            style: {
              base: {
                fontSize: '15px',
                color: '#18181B',
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                '::placeholder': { color: '#71717A' },
              },
              invalid: { color: '#B91C1C' },
            },
          }}
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isProcessing}
        disabled={!stripe || isProcessing}
        leftIcon={<Lock size={15} strokeWidth={1.75} />}
      >
        {isProcessing
          ? 'Authorizing Payment...'
          : `Pay ₹${totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
      </Button>
    </form>
  );
};

function Checkout() {
  const { cartItems } = useSelector((state) => state.cart);
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Shipping Details, 2: Payment & Review
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  const [shippingAddress, setShippingAddress] = useState({
    fullName: userInfo?.name || '',
    address: '',
    city: '',
    postalCode: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    const checkStripe = async () => {
      if (!stripePromise) return;
      try {
        const res = await fetch('/api/stripe/config');
        const data = await res.json();
        if (active && res.ok && data.configured) {
          setStripeConfigured(true);
          setPaymentMethod('card');
        }
      } catch {
        // Default safely to Cash on Delivery
      }
    };
    checkStripe();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;

    if (name === 'fullName' || name === 'city') {
      formattedValue = value.replace(/[^A-Za-z\s]/g, '');
    } else if (name === 'postalCode') {
      formattedValue = value.replace(/\D/g, '').slice(0, 6);
    }

    setShippingAddress((prev) => ({ ...prev, [name]: formattedValue }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateShipping = () => {
    const errs = {};
    if (!shippingAddress.fullName.trim() || shippingAddress.fullName.trim().length < 2) {
      errs.fullName = 'Please enter the recipient’s full name.';
    }
    if (!shippingAddress.address.trim() || shippingAddress.address.trim().length < 6) {
      errs.address = 'Please enter a complete street address.';
    }
    if (!shippingAddress.city.trim() || shippingAddress.city.trim().length < 2) {
      errs.city = 'Please enter a valid city.';
    }
    if (!/^\d{6}$/.test(shippingAddress.postalCode.trim())) {
      errs.postalCode = 'Please enter a valid 6-digit postal code.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleContinueToPayment = (e) => {
    e.preventDefault();
    if (!validateShipping()) {
      toast.error('Please review the highlighted shipping fields.');
      return;
    }
    setPaymentError('');
    setStep(2);
  };

  const itemsPrice = cartItems.reduce(
    (acc, item) => acc + Number(item.price || 0) * (item.cartQuantity || 1),
    0
  );
  const shippingPrice = itemsPrice === 0 ? 0 : itemsPrice > 999 ? 0 : 100;
  const taxPrice = Number((0.18 * itemsPrice).toFixed(2));
  const totalPrice = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));

  const saveOrderToBackend = async (isPaid) => {
    if (cartItems.length === 0) {
      toast.error('Your bag is empty.');
      return;
    }

    const payload = {
      cartItems: cartItems.map((item) => ({
        ...item,
        image: item.images ? item.images[0] : item.image,
      })),
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        streetAddress: shippingAddress.address.trim(),
        city: shippingAddress.city.trim(),
        postalCode: shippingAddress.postalCode.trim(),
      },
      totalPrice,
      isPaid,
    };

    const dbRes = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userInfo.token}`,
      },
      body: JSON.stringify(payload),
    });

    const dbData = await dbRes.json();
    if (!dbRes.ok) {
      throw new Error(dbData.message || 'Failed to save order.');
    }

    toast.success(isPaid ? 'Order placed and paid!' : 'Order confirmed with Cash on Delivery!');
    dispatch(setOrder(dbData));
    dispatch(clearCart());
    navigate('/order-success');
  };

  const handleCodSubmit = async (e) => {
    e.preventDefault();
    if (!validateShipping()) {
      setStep(1);
      return;
    }
    setPaymentError('');
    setIsProcessing(true);
    try {
      await saveOrderToBackend(false);
    } catch (error) {
      const msg = error?.message || 'Unable to place your order. Please try again.';
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const canUseCard = Boolean(stripePromise && stripeConfigured);

  if (!userInfo) {
    return (
      <div className="moises-checkout">
        <div className="moises-checkout__shell">
          <EmptyState
            icon={<Lock size={26} strokeWidth={1.6} />}
            title="Sign in to continue checkout"
            description="Your order details and shipping address are linked securely to your Moises account."
            action={
              <Button variant="primary" size="md" onClick={() => navigate('/login')}>
                Sign In
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="moises-checkout">
        <div className="moises-checkout__shell">
          <EmptyState
            icon={<ShoppingBag size={26} strokeWidth={1.6} />}
            title="Your bag is empty"
            description="Add pieces from the atelier before proceeding to checkout."
            action={
              <Button variant="primary" size="md" onClick={() => navigate('/shop')}>
                Browse Collection
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="moises-checkout">
      <div className="moises-checkout__shell">
        {/* Header & Step Progress */}
        <header className="moises-checkout__header">
          <Link to="/cart" className="moises-checkout__back">
            <ArrowLeft size={15} />
            <span>Return to Bag</span>
          </Link>

          <h1 className="moises-checkout__title">Secure Checkout</h1>

          <ol className="moises-checkout__steps" aria-label="Checkout progress">
            <li className={`moises-checkout__step ${step >= 1 ? 'is-active' : ''} ${step > 1 ? 'is-complete' : ''}`}>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="moises-checkout__step-btn"
              >
                <span className="moises-checkout__step-num tabular-nums">
                  {step > 1 ? <Check size={13} /> : '01'}
                </span>
                <span>Shipping Address</span>
              </button>
            </li>
            <li className={`moises-checkout__step ${step === 2 ? 'is-active' : ''}`}>
              <span className="moises-checkout__step-btn">
                <span className="moises-checkout__step-num tabular-nums">02</span>
                <span>Payment &amp; Review</span>
              </span>
            </li>
            <li className="moises-checkout__step">
              <span className="moises-checkout__step-btn">
                <span className="moises-checkout__step-num tabular-nums">03</span>
                <span>Confirmation</span>
              </span>
            </li>
          </ol>
        </header>

        <div className="moises-checkout__grid">
          {/* LEFT: Step-by-Step Forms */}
          <div className="moises-checkout__main">
            {step === 1 ? (
              <form onSubmit={handleContinueToPayment} noValidate className="moises-checkout__panel">
                <div className="moises-checkout__panel-head">
                  <span className="moises-checkout__panel-eyebrow">Step 01</span>
                  <h2>Delivery Destination</h2>
                </div>

                <div className="moises-checkout__fields">
                  <Input
                    id="checkout-fullName"
                    name="fullName"
                    label="Recipient Full Name"
                    placeholder="e.g. Aarav Mehta"
                    value={shippingAddress.fullName}
                    onChange={handleChange}
                    error={fieldErrors.fullName}
                    required
                  />

                  <Input
                    id="checkout-address"
                    name="address"
                    label="Street Address & Apartment"
                    placeholder="House / Building, Street, Locality"
                    value={shippingAddress.address}
                    onChange={handleChange}
                    error={fieldErrors.address}
                    required
                  />

                  <div className="moises-checkout__row-2">
                    <Input
                      id="checkout-city"
                      name="city"
                      label="City"
                      placeholder="e.g. Mumbai"
                      value={shippingAddress.city}
                      onChange={handleChange}
                      error={fieldErrors.city}
                      required
                    />

                    <Input
                      id="checkout-postalCode"
                      name="postalCode"
                      label="Postal Code (PIN)"
                      placeholder="6 digits"
                      inputMode="numeric"
                      maxLength={6}
                      value={shippingAddress.postalCode}
                      onChange={handleChange}
                      error={fieldErrors.postalCode}
                      required
                    />
                  </div>
                </div>

                <div className="moises-checkout__panel-foot">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    rightIcon={<ArrowRight size={16} strokeWidth={1.75} />}
                  >
                    Continue to Payment
                  </Button>
                </div>
              </form>
            ) : (
              <div className="moises-checkout__panel">
                {/* Summary of verified Step 1 Address */}
                <div className="moises-checkout__address-recap">
                  <div>
                    <span className="moises-checkout__panel-eyebrow">Delivering To</span>
                    <p className="moises-checkout__recap-name">{shippingAddress.fullName}</p>
                    <p className="moises-checkout__recap-addr">
                      {shippingAddress.address}, {shippingAddress.city} – {shippingAddress.postalCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={isProcessing}
                    className="moises-checkout__edit-link"
                  >
                    Edit
                  </button>
                </div>

                <div className="moises-checkout__panel-head">
                  <span className="moises-checkout__panel-eyebrow">Step 02</span>
                  <h2>Payment Method</h2>
                </div>

                {paymentError && (
                  <div role="alert" className="moises-checkout__error-banner">
                    <AlertCircle size={16} />
                    <span>{paymentError}</span>
                  </div>
                )}

                <div className="moises-checkout__method-list" role="radiogroup" aria-label="Payment method">
                  {canUseCard && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'card'}
                      onClick={() => {
                        setPaymentMethod('card');
                        setPaymentError('');
                      }}
                      className={`moises-checkout__method-btn ${paymentMethod === 'card' ? 'is-active' : ''}`}
                    >
                      <CreditCard size={18} strokeWidth={1.75} />
                      <div>
                        <strong>Credit / Debit Card</strong>
                        <span>Encrypted payment powered by Stripe</span>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === 'cod'}
                    onClick={() => {
                      setPaymentMethod('cod');
                      setPaymentError('');
                    }}
                    className={`moises-checkout__method-btn ${paymentMethod === 'cod' ? 'is-active' : ''}`}
                  >
                    <Banknote size={18} strokeWidth={1.75} />
                    <div>
                      <strong>Cash on Delivery</strong>
                      <span>Pay at your doorstep when your order arrives</span>
                    </div>
                  </button>
                </div>

                {paymentMethod === 'card' && canUseCard ? (
                  <Elements stripe={stripePromise}>
                    <StripeCardCheckoutForm
                      totalPrice={totalPrice}
                      shippingAddress={shippingAddress}
                      onOrderSaved={saveOrderToBackend}
                      isProcessing={isProcessing}
                      setIsProcessing={setIsProcessing}
                      userInfo={userInfo}
                      onPaymentError={setPaymentError}
                    />
                  </Elements>
                ) : (
                  <form onSubmit={handleCodSubmit} className="moises-checkout__cod-form">
                    <p className="moises-checkout__cod-note">
                      Total payable upon delivery:{' '}
                      <strong className="tabular-nums">
                        ₹{totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </strong>
                    </p>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      loading={isProcessing}
                      disabled={isProcessing}
                    >
                      {isProcessing
                        ? 'Confirming Order...'
                        : `Confirm COD Order · ₹${totalPrice.toLocaleString()}`}
                    </Button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={isProcessing}
                  className="moises-checkout__back-step"
                >
                  ← Back to Shipping Address
                </button>
              </div>
            )}
          </div>

          {/* RIGHT: Sticky Order Summary */}
          <aside className="moises-checkout__summary" aria-label="Order summary">
            <h2 className="moises-cart__summary-title">Order Summary</h2>

            <div className="moises-checkout__items-list">
              {cartItems.map((item) => {
                const thumb = item.images && item.images.length > 0 ? item.images[0] : item.image;
                const qty = item.cartQuantity || 1;
                return (
                  <div key={`${item._id}-${item.size || 'std'}`} className="moises-checkout__mini-item">
                    <div className="moises-checkout__mini-media">
                      {thumb && <img src={thumb} alt={item.name} referrerPolicy="no-referrer" />}
                      <span className="moises-checkout__mini-qty tabular-nums">{qty}</span>
                    </div>
                    <div className="moises-checkout__mini-info">
                      <p className="moises-checkout__mini-name">{item.name}</p>
                      <span className="moises-checkout__mini-meta">
                        {item.size ? `Size ${item.size}` : item.category}
                      </span>
                    </div>
                    <span className="moises-checkout__mini-price tabular-nums">
                      ₹{(Number(item.price || 0) * qty).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <dl className="moises-cart__totals">
              <div className="moises-cart__total-row">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">
                  ₹{itemsPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </dd>
              </div>
              <div className="moises-cart__total-row">
                <dt>Shipping</dt>
                <dd className="tabular-nums">
                  {shippingPrice === 0 ? 'Complimentary' : `₹${shippingPrice.toLocaleString()}`}
                </dd>
              </div>
              <div className="moises-cart__total-row">
                <dt>Estimated GST (18%)</dt>
                <dd className="tabular-nums">
                  ₹{taxPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </dd>
              </div>
              <div className="moises-cart__total-row is-grand">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">
                  ₹{totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default Checkout;