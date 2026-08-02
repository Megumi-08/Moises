import React from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

function OrderSuccessPage() {
  // Grab the receipt we saved in the Redux vault right after checkout!
  const { order } = useSelector((state) => state.order);

  // Fallback just in case they refresh the page and clear the Redux memory
  if (!order) {
    return (
      <div className="product-page-wrapper" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <h2>No Recent Orders Found</h2>
          <Link to="/shop"><button className="push-btn" style={{ marginTop: '20px' }}><span className="button_top">Go to Shop</span></button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="product-page-wrapper bg-gradient-sunrise" style={{ minHeight: '100vh', padding: '60px 20px' }}>
      <div className="glass-panel" style={{ maxWidth: '600px', margin: '0 auto', padding: '40px', borderRadius: '15px', textAlign: 'center' }}>
        <CheckCircle size={64} color="#16a34a" style={{ margin: '0 auto 20px auto' }} />
        <h1 style={{ color: '#111', marginBottom: '10px' }}>Payment Successful!</h1>
        <p style={{ color: '#555', marginBottom: '30px' }}>Thank you for your purchase. Your order has been securely saved.</p>
        
        <div style={{ background: 'rgba(255,255,255,0.5)', padding: '20px', borderRadius: '10px', textAlign: 'left', marginBottom: '30px' }}>
          <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '10px', marginBottom: '15px' }}>Order Receipt</h3>
          <p><strong>Order ID:</strong> {order._id}</p>
          <p><strong>Name:</strong> {order.shippingAddress.fullName}</p>
          <p><strong>Shipping To:</strong> {order.shippingAddress.streetAddress}, {order.shippingAddress.city} {order.shippingAddress.postalCode}</p>
          <p style={{ marginTop: '15px', fontSize: '18px', fontWeight: 'bold' }}>Total Paid: ₹{order.totalPrice.toLocaleString()}</p>
        </div>

        <Link to="/shop">
          <button className="push-btn" style={{ width: '100%' }}>
            <span className="button_top">Continue Shopping</span>
          </button>
        </Link>
      </div>
    </div>
  );
}

export default OrderSuccessPage;