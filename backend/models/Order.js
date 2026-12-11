import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    // 1. Link to the User who placed the order
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    // 2. The Array of items in the cart
    orderItems: [
      {
        name: { type: String, required: true },
        qty: { type: Number, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: 'Product', // Links back to our Product schema!
        },
      },
    ],
    // 3. Where is it going?
    shippingAddress: {
      fullName: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
    },
    // 4. Payment details (Usually populated by Stripe/Razorpay later)
    paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String },
    },
    // 5. Order Totals and Status
    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    isPaid: {
      type: Boolean,
      required: true,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    orderStatus: {
      type: String,
      required: true,
      default: 'Pending', // e.g., Pending, Processing, Shipped, Delivered
    },
  },
  {
    timestamps: true, // Automatically creates 'createdAt'
  }
);

const Order = mongoose.model('Order', orderSchema);

export default Order;