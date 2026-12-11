import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { Button, Badge, EmptyState } from './ui';

function OrderSuccessPage() {
  const navigate = useNavigate();
  const { order } = useSelector((state) => state.order);

  if (!order) {
    return (
      <div className="moises-checkout">
        <div className="moises-checkout__shell">
          <EmptyState
            icon={<Package size={26} strokeWidth={1.6} />}
            title="No recent order found"
            description="Once you place an order, your confirmation receipt and shipping details will appear here."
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

  const orderItems = Array.isArray(order.orderItems) ? order.orderItems : [];

  return (
    <div className="moises-checkout">
      <div className="moises-checkout__shell">
        <section className="moises-order-confirm">
          <div className="moises-order-confirm__badge">
            <CheckCircle2 size={42} strokeWidth={1.6} />
          </div>

          <p className="moises-section__eyebrow">Order Confirmation</p>
          <h1 className="moises-order-confirm__title">
            {order.isPaid ? 'Payment Confirmed & Order Received' : 'Order Confirmed'}
          </h1>
          <p className="moises-order-confirm__subtitle">
            Thank you for shopping with Moises. Your order is now being prepared at our atelier.
          </p>

          <div className="moises-order-confirm__meta">
            <div>
              <span>Order Reference</span>
              <strong className="tabular-nums">#{String(order._id || '').slice(-8).toUpperCase()}</strong>
            </div>
            <div>
              <span>Payment Status</span>
              <Badge tone={order.isPaid ? 'accent' : 'charcoal'}>
                {order.isPaid ? 'Paid via Card' : 'Cash on Delivery'}
              </Badge>
            </div>
          </div>

          <div className="moises-order-confirm__receipt">
            <div className="moises-order-confirm__ship">
              <h3>Shipping Address</h3>
              <p>{order.shippingAddress?.fullName}</p>
              <p>
                {order.shippingAddress?.streetAddress || order.shippingAddress?.address},{' '}
                {order.shippingAddress?.city} {order.shippingAddress?.postalCode}
              </p>
            </div>

            {orderItems.length > 0 && (
              <div className="moises-order-confirm__items">
                <h3>Items Ordered</h3>
                {orderItems.map((item, idx) => (
                  <div key={`${item.product || idx}-${idx}`} className="moises-order-confirm__item-row">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="moises-order-confirm__item-img"
                      />
                    )}
                    <div className="moises-order-confirm__item-info">
                      <strong>{item.name}</strong>
                      <span className="tabular-nums">Qty: {item.qty || 1}</span>
                    </div>
                    <span className="moises-order-confirm__item-price tabular-nums">
                      ₹{(Number(item.price || 0) * (item.qty || 1)).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="moises-order-confirm__total">
              <span>{order.isPaid ? 'Total Paid' : 'Amount Due on Delivery'}</span>
              <strong className="tabular-nums">
                ₹{Number(order.totalPrice || 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>
          </div>

          <div className="moises-order-confirm__actions">
            <Button variant="primary" size="lg" onClick={() => navigate('/shop')} rightIcon={<ArrowRight size={16} />}>
              Continue Shopping
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/account')}>
              View Order History
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default OrderSuccessPage;