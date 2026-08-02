import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Trash2, Plus, Minus } from 'lucide-react';
import { removeFromCart, decreaseCart, increaseCart, clearCart } from '../redux/cartSlice';
import { setOrder } from '../redux/orderSlice';
import { toast } from 'react-toastify';

// 👉 1. IMPORT STRIPE DEPENDENCIES
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

// 👉 2. INITIALIZE STRIPE (Outside the component so it doesn't reload on every render)
const stripePromise = loadStripe('pk_test_51Tp1DnRWgzUxNVtFerEP1fRDcfbvrpgR4HeKY7s14KUNfUZncjJ8tv5PEfcchW4n5b5uZPhvfWGX6qaPdraAhabA00xcepfjC8');

// 👉 3. CREATE A SECURE SUB-COMPONENT FOR THE CHECKOUT FORM
const StripeCheckoutForm = ({ total, shippingAddress, handleChange, cartItems, userInfo, setIsCheckingOut }) => {
  const stripe = useStripe();
  const elements = useElements();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleStripePayment = async (e) => {
    e.preventDefault();
    
    // Block submission if Stripe hasn't loaded yet
    if (!stripe || !elements) return;

    setIsProcessing(true);

    try {
      // Step A: Ask the backend to create a Payment Intent for this exact amount
      const intentRes = await fetch('https://moises-backend-1p7d.onrender.com/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify({ amount: total }),
      });

      const intentData = await intentRes.json();

      if (!intentRes.ok) throw new Error(intentData.message || "Failed to initialize payment");

      // Step B: Confirm the payment securely with Stripe's CardElement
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

      // Step C: If Stripe says SUCCESS, save the order to MongoDB!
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
          totalPrice: total,
          isPaid: true, // Officially mark it paid!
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
          toast.success(`🎉 Payment Successful!`);
          dispatch(setOrder(dbData));
          dispatch(clearCart());
          setIsCheckingOut(false);
          navigate('/order-success');
        } else {
          toast.error('Order saved error: ' + dbData.message);
        }
      }
    } catch (error) {
      console.error("Payment Process Error:", error);
      toast.error("Payment processing encountered an error.");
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
    <form onSubmit={handleStripePayment} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#888', marginTop: '10px' }}>1. SHIPPING & CONTACT</p>
      
      <input name="fullName" value={shippingAddress.fullName} placeholder="Full Name" required onChange={handleChange} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
      <input name="address" value={shippingAddress.address} placeholder="Street Address" required onChange={handleChange} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
      <div style={{ display: 'flex', gap: '10px' }}>
        <input name="city" value={shippingAddress.city} placeholder="City" required onChange={handleChange} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc', width: '50%' }} />
        <input name="postalCode" value={shippingAddress.postalCode} placeholder="ZIP / Postal Code" required onChange={handleChange} inputMode="numeric" maxLength="6" style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc', width: '50%' }} />
      </div>

      <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#888', marginTop: '15px' }}>2. SECURE PAYMENT</p>
      
      {/* Stripe's completely secure, pre-built Card Input field */}
      <div style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc', backgroundColor: '#fff' }}>
        <CardElement options={cardElementOptions} />
      </div>

      <button type="submit" disabled={!stripe || isProcessing} className="push-btn" style={{ width: '100%', marginTop: '20px' }}>
        <span className="button_top">{isProcessing ? 'Processing Securely...' : `Pay ₹${total.toLocaleString()} →`}</span>
      </button>
      <button type="button" onClick={() => setIsCheckingOut(false)} disabled={isProcessing} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', marginTop: '10px', textDecoration: 'underline' }}>
        Cancel
      </button>
    </form>
  );
};


// 👉 4. THE MAIN CART COMPONENT
function Cart() {
  const cartItems = useSelector((state) => state.cart.cartItems);
  const { userInfo } = useSelector((state) => state.auth); 
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleRemoveFromCart = (item) => { dispatch(removeFromCart(item)); };
  const handleDecreaseCart = (item) => { dispatch(decreaseCart(item)); };
  const handleIncreaseCart = (item) => { dispatch(increaseCart(item)); };

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.cartQuantity), 0);
  const shipping = subtotal > 0 ? 50 : 0; 
  const tax = subtotal * 0.08; 
  const total = subtotal + shipping + tax;
  
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  
  const [shippingAddress, setShippingAddress] = useState({ 
    fullName: '', address: '', city: '', postalCode: '' 
  }); // Removed the manual card fields since Stripe handles them!

  const handleProceedToCheckout = () => {
    if (userInfo) {
      setIsCheckingOut(true);
    } else {
      toast.info("Please log in to complete your purchase.");
      navigate('/login'); 
    }
  };

  const handleChange = (e) => {
    let { name, value } = e.target;
    
    if (name === 'fullName' || name === 'city') {
      value = value.replace(/[^A-Za-z\s]/g, '');
    } else if (name === 'postalCode') {
      value = value.replace(/\D/g, '').slice(0, 6);
    }
    
    setShippingAddress({ ...shippingAddress, [name]: value });
  };

  return (
    <div className="cart-page-wrapper bg-gradient-cart">
      <div className="cart-header">
        <h2>SHOPPING CART</h2>
        <p>YOU HAVE {cartItems.length} ITEMS IN YOUR CART</p>
      </div>

      <div className="cart-content-grid" style={{ display: 'flex', gap: '30px', alignItems: 'flex-start' }}>
        
        <div className="cart-items-section" style={{ flex: 1, maxHeight: '65vh', overflowY: 'auto', paddingRight: '15px' }}>
          {cartItems.length === 0 ? (
            <div className="empty-cart glass-panel" style={{padding: '40px'}}>
              <p style={{marginBottom: '20px'}}>Your cart is empty.</p>
              <Link to="/wishlist">
                <button className="push-btn"><span className="button_top">Add from Wishlist</span></button>
              </Link>
            </div>
          ) : (
            cartItems.map((item, index) => (
              <div key={index} className="cart-item-card glass-panel" style={{display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', marginBottom: '15px'}}>
                <img src={item.images ? item.images[0] : item.image} alt={item.name} style={{width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px'}} />
                
                <div className="cart-item-details" style={{flex: 1}}>
                  <h4 style={{margin: '0 0 5px 0'}}>{item.name}</h4>
                  <p style={{fontSize: '13px', color: '#666', margin: '0 0 10px 0'}}>Size: {item.size} | Color: {item.color}</p>
                  <h3 style={{margin: 0}}>₹{item.price.toLocaleString()}</h3>
                </div>
                
                <div className="cart-item-actions" style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '15px'}}>
                  <div className="quantity-controls" style={{display: 'flex', alignItems: 'center', gap: '15px', background: '#fff', padding: '5px 15px', borderRadius: '20px'}}>
                    <button onClick={() => handleDecreaseCart(item)} style={{border: 'none', background: 'none', cursor: 'pointer'}}><Minus size={14}/></button>
                    <span style={{fontWeight: '600'}}>{item.cartQuantity}</span>
                    <button onClick={() => handleIncreaseCart(item)} style={{border: 'none', background: 'none', cursor: 'pointer'}}><Plus size={14}/></button>
                  </div>
                  <button onClick={() => handleRemoveFromCart(item)} style={{border: 'none', background: 'none', cursor: 'pointer', color: '#D9381E'}}><Trash2 size={18} /></button>
                </div>
              </div>
            ))
          )}
          
          <Link to="/shop" style={{display: 'inline-block', marginTop: '20px', textDecoration: 'none', color: '#333', fontWeight: '600'}}>
            ← Continue Shopping
          </Link>
        </div>

        <div className="cart-summary-section glass-panel" style={{ padding: '30px', width: '350px', height: 'fit-content', position: 'sticky', top: '100px' }}>
          {!isCheckingOut ? (
            <>
              <h3 style={{ marginBottom: '25px' }}>Bag Summary</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', color: '#555' }}>
                <span>Items Subtotal</span>
                <span>₹{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', color: '#555' }}>
                <span>Shipping & Handling</span>
                <span>{shipping === 0 ? 'FREE' : `₹${shipping.toLocaleString()}`}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px', color: '#555', borderBottom: '1px solid rgba(0,0,0,0.1)', paddingBottom: '20px' }}>
                <span>Estimated Taxes</span>
                <span>₹{tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', fontSize: '20px', fontWeight: '700', color: '#111' }}>
                <span>Grand Total</span>
                <span>₹{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <button onClick={handleProceedToCheckout} className="push-btn" style={{ width: '100%' }}>
                <span className="button_top">Proceed to Checkout</span>
              </button>
            </>
          ) : (
            <>
              <h3 style={{ marginBottom: '5px' }}>Secure Checkout</h3>
              <p style={{ fontSize: '12px', color: '#16a34a', marginBottom: '20px', fontWeight: 'bold' }}>🔒 SSL ENCRYPTED</p>
              
              {/* 👉 5. WRAP THE CHECKOUT FORM IN THE SECURE ELEMENTS PROVIDER */}
              <Elements stripe={stripePromise}>
                <StripeCheckoutForm 
                  total={total} 
                  shippingAddress={shippingAddress} 
                  handleChange={handleChange} 
                  cartItems={cartItems} 
                  userInfo={userInfo} 
                  setIsCheckingOut={setIsCheckingOut} 
                />
              </Elements>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Cart;