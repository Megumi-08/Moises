import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { clearCart } from '../redux/cartSlice';
import { setOrder } from '../redux/orderSlice';

// 👉 1. IMPORT STRIPE
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

// 👉 2. INITIALIZE STRIPE WITH YOUR PUBLISHABLE KEY
const stripePromise = loadStripe('pk_test_51Tp1DnRWgzUxNVtFerEP1fRDcfbvrpgR4HeKY7s14KUNfUZncjJ8tv5PEfcchW4n5b5uZPhvfWGX6qaPdraAhabA00xcepfjC8');

// 👉 3. CREATE THE SECURE SUB-COMPONENT
const StripeCheckoutForm = ({ totalPrice, shippingAddress, handleChange, cartItems, userInfo }) => {
  const stripe = useStripe();
  const elements = useElements();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleStripePayment = async (e) => {
    e.preventDefault();
    
    if (!stripe || !elements) return;

    if (cartItems.length === 0) {
      toast.error("Your cart is empty!");
      return;
    }

    setIsProcessing(true);

    try {
      // Step A: Create Payment Intent on the Backend
      const intentRes = await fetch('https://moises-backend-1p7d.onrender.com/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify({ amount: totalPrice }),
      });

      const intentData = await intentRes.json();

      if (!intentRes.ok) throw new Error(intentData.message || "Failed to initialize payment");

      // Step B: Confirm Payment with Stripe
      const { error, paymentIntent } = await stripe.confirmCardPayment(intentData.clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
          billing_details: {
            name: shippingAddress.fullName,
            address: {
              city: shippingAddress.city,
              postal_code: shippingAddress.postalCode,
              line1: shippingAddress.address,
            }
          },
        },
      });

      if (error) {
        toast.error(`Payment failed: ${error.message}`);
        setIsProcessing(false);
        return;
      }

      // Step C: Save to MongoDB on Success
      if (paymentIntent && paymentIntent.status === 'succeeded') {
        const payload = {
          cartItems: cartItems.map((item) => ({
            ...item,
            image: item.images ? item.images[0] : item.image
          })),
          shippingAddress: {
            fullName: shippingAddress.fullName,
            streetAddress: shippingAddress.address,
            city: shippingAddress.city,
            postalCode: shippingAddress.postalCode
          },
          totalPrice: totalPrice,
          isPaid: true, 
        };

        const dbRes = await fetch('https://moises-backend-1p7d.onrender.com/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userInfo.token}`
          },
          body: JSON.stringify(payload),
        });

        const dbData = await dbRes.json();

        if (dbRes.ok) {
          toast.success('🎉 Order placed and paid successfully!');
          dispatch(setOrder(dbData));
          dispatch(clearCart());
          navigate('/order-success'); 
        } else {
          toast.error(dbData.message || 'Failed to save order to database');
        }
      }
    } catch (error) {
      console.error('Payment Error:', error);
      toast.error('Failed to process payment.');
    } finally {
      setIsProcessing(false);
    }
  };

  // 👉 THE FIX: Add hidePostalCode: true 
  const cardElementOptions = {
    hidePostalCode: true, 
    style: {
      base: { fontSize: '14px', color: '#333', fontFamily: 'sans-serif', '::placeholder': { color: '#888' } },
      invalid: { color: '#ef4444' },
    },
  };

  return (
    <form onSubmit={handleStripePayment} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#888', margin: '0' }}>1. SHIPPING DETAILS</p>
      <input name="fullName" value={shippingAddress.fullName} placeholder="Full Name" required onChange={handleChange} style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
      <input name="address" value={shippingAddress.address} placeholder="Street Address" required onChange={handleChange} style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
      <input name="city" value={shippingAddress.city} placeholder="City" required onChange={handleChange} style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
      <input name="postalCode" value={shippingAddress.postalCode} placeholder="6-Digit Postal Code" required onChange={handleChange} inputMode="numeric" maxLength="6" style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
      
      <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#888', margin: '10px 0 0 0' }}>2. PAYMENT (SECURE)</p>
      <div style={{ padding: '14px', borderRadius: '5px', border: '1px solid #ccc', backgroundColor: '#fff' }}>
        <CardElement options={cardElementOptions} />
      </div>

      <button type="submit" disabled={!stripe || isProcessing} className="push-btn" style={{ width: '100%', marginTop: '20px' }}>
        <span className="button_top" style={{ padding: '15px', display: 'block', textAlign: 'center' }}>
          {isProcessing ? 'Processing Securely...' : `Pay ₹${totalPrice.toLocaleString()}`}
        </span>
      </button>
    </form>
  );
};

// 👉 4. THE MAIN CHECKOUT COMPONENT
function Checkout() {
  const { cartItems } = useSelector((state) => state.cart);
  const { userInfo } = useSelector((state) => state.auth);

  const [shippingAddress, setShippingAddress] = useState({
    fullName: '', address: '', city: '', postalCode: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;

    if (name === 'fullName' || name === 'city') {
      formattedValue = value.replace(/[^A-Za-z\s]/g, '');
    } else if (name === 'postalCode') {
      formattedValue = value.replace(/\D/g, '').slice(0, 6);
    }
    setShippingAddress((prev) => ({ ...prev, [name]: formattedValue }));
  };

  // Quick Math
  const itemsPrice = cartItems.reduce((acc, item) => acc + item.price * (item.cartQuantity || 1), 0);
  const shippingPrice = itemsPrice > 999 ? 0 : 100;
  const taxPrice = Number((0.18 * itemsPrice).toFixed(2)); 
  const totalPrice = itemsPrice + shippingPrice + taxPrice;

  return (
    <div className="product-page-wrapper bg-gradient-sunrise" style={{ minHeight: '100vh', padding: '60px 20px' }}>
      <div className="glass-panel" style={{ maxWidth: '600px', margin: '0 auto', padding: '40px', borderRadius: '15px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#111' }}>Secure Checkout</h2>
        
        {/* 👉 5. WRAP IT IN STRIPE ELEMENTS */}
        {userInfo ? (
          <Elements stripe={stripePromise}>
            <StripeCheckoutForm 
              totalPrice={totalPrice}
              shippingAddress={shippingAddress}
              handleChange={handleChange}
              cartItems={cartItems}
              userInfo={userInfo}
            />
          </Elements>
        ) : (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <p style={{ color: '#ef4444', fontWeight: 'bold' }}>Please log in to continue.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Checkout;