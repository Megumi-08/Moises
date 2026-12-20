import Order from '../models/Order.js';
import Product from '../models/Product.js';
import {
  isDbConnected,
  mockOrders,
  mockProducts,
  mockUsers,
  nextMockId,
  persistMockStore,
} from '../mockStore.js';

const ALLOWED_ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// @desc    Place a new order
// @route   POST /api/orders
// @access  Private (User must be logged in)
export const addOrderItems = async (req, res) => {
  try {
    const {
      cartItems,
      shippingAddress,
      totalPrice,
      isPaid,
    } = req.body;

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({ message: 'No order items found' });
    }

    if (!shippingAddress || typeof shippingAddress !== 'object') {
      return res.status(400).json({ message: 'Shipping address is required' });
    }

    const fullName = String(shippingAddress.fullName || '').trim();
    const addressLine = String(shippingAddress.streetAddress || shippingAddress.address || '').trim();
    const city = String(shippingAddress.city || '').trim();
    const postalCode = String(shippingAddress.postalCode || '').trim();

    if (!fullName || !addressLine || !city || !postalCode) {
      return res.status(400).json({ message: 'Complete shipping address fields are required' });
    }

    const formattedOrderItems = cartItems.map((item) => {
      const qty = Math.max(1, Math.min(99, Math.floor(Number(item.cartQuantity || item.qty) || 1)));
      const unitPrice = Number(item.price);
      return {
        name: String(item.name || 'Moises Piece').trim(),
        qty,
        image: String(item.image || (Array.isArray(item.images) ? item.images[0] : '') || ''),
        price: Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0,
        product: item._id || item.product,
      };
    });

    const computedSubtotal = formattedOrderItems.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );
    const parsedTotal = Number(totalPrice);
    const safeTotal =
      Number.isFinite(parsedTotal) && parsedTotal > 0 ? parsedTotal : computedSubtotal;

    if (!Number.isFinite(safeTotal) || safeTotal <= 0) {
      return res.status(400).json({ message: 'Invalid order total amount' });
    }

    const formattedShipping = {
      fullName,
      address: addressLine,
      city,
      postalCode,
    };

    if (!isDbConnected()) {
      const createdOrder = {
        _id: nextMockId(),
        user: req.user._id,
        orderItems: formattedOrderItems,
        shippingAddress: formattedShipping,
        totalPrice: safeTotal,
        isPaid: Boolean(isPaid),
        paidAt: isPaid ? new Date().toISOString() : undefined,
        orderStatus: 'Pending',
        createdAt: new Date().toISOString(),
      };
      mockOrders.unshift(createdOrder);

      for (const item of formattedOrderItems) {
        const product = mockProducts.find((p) => String(p._id) === String(item.product));
        if (product) {
          product.stock = Math.max(0, product.stock - item.qty);
        }
      }

      persistMockStore();
      return res.status(201).json(createdOrder);
    }

    const order = new Order({
      user: req.user._id,
      orderItems: formattedOrderItems,
      shippingAddress: formattedShipping,
      totalPrice: safeTotal,
      isPaid: Boolean(isPaid),
      paidAt: isPaid ? Date.now() : undefined,
    });

    const createdOrder = await order.save();

    for (const item of formattedOrderItems) {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock = Math.max(0, product.stock - item.qty);
        await product.save();
      }
    }

    return res.status(201).json(createdOrder);
  } catch (error) {
    return res.status(500).json({ message: 'Server error while creating order', error: error.message });
  }
};

// @desc    Get single order by ID
// @route   GET /api/orders/:id
// @access  Private/Admin
export const getOrderById = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const order = mockOrders.find((o) => String(o._id) === String(req.params.id));
      if (!order) return res.status(404).json({ message: 'Order not found' });
      const isOwner = String(order.user) === String(req.user._id);
      if (!isOwner && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to view this order' });
      }
      const user = mockUsers.find((u) => String(u._id) === String(order.user));
      return res.json({
        ...order,
        user: user ? { _id: user._id, name: user.name, email: user.email } : order.user,
      });
    }

    const order = await Order.findById(req.params.id).populate('user', 'name email');

    if (order) {
      const orderUserId = order.user?._id || order.user;
      if (String(orderUserId) !== String(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to view this order' });
      }
      return res.json(order);
    }
    return res.status(404).json({ message: 'Order not found' });
  } catch {
    return res.status(500).json({ message: 'Server error fetching order details' });
  }
};

// @desc    Get all orders (admin view)
// @route   GET /api/orders
// @access  Private/Admin
export const getOrders = async (req, res) => {
  try {
    const pageSize = 20;
    const page = Number(req.query.pageNumber) || 1;

    if (!isDbConnected()) {
      const count = mockOrders.length;
      const orders = mockOrders
        .slice(pageSize * (page - 1), pageSize * page)
        .map((order) => {
          const user = mockUsers.find((u) => String(u._id) === String(order.user));
          return {
            ...order,
            user: user ? { _id: user._id, name: user.name, email: user.email } : order.user,
          };
        });
      return res.json({ orders, page, pages: Math.max(1, Math.ceil(count / pageSize)) });
    }

    const count = await Order.countDocuments({});

    const orders = await Order.find({})
      .populate('user', 'id name email')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    return res.json({ orders, page, pages: Math.max(1, Math.ceil(count / pageSize)) });
  } catch {
    return res.status(500).json({ message: 'Server error fetching all orders' });
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
export const updateOrderStatus = async (req, res) => {
  try {
    const requestedStatus = String(req.body.orderStatus || '').trim();
    if (!requestedStatus || !ALLOWED_ORDER_STATUSES.includes(requestedStatus)) {
      return res.status(400).json({ message: 'Invalid order status value' });
    }

    if (!isDbConnected()) {
      const order = mockOrders.find((o) => String(o._id) === String(req.params.id));
      if (!order) return res.status(404).json({ message: 'Order not found' });
      order.orderStatus = requestedStatus;
      persistMockStore();
      return res.json(order);
    }

    const order = await Order.findById(req.params.id);

    if (order) {
      order.orderStatus = requestedStatus;

      const updatedOrder = await order.save();
      return res.json(updatedOrder);
    }
    return res.status(404).json({ message: 'Order not found' });
  } catch {
    return res.status(500).json({ message: 'Server error updating order status' });
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/myorders
// @access  Private
export const getMyOrders = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const orders = mockOrders.filter((o) => String(o.user) === String(req.user._id));
      return res.json(orders);
    }

    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json(orders);
  } catch {
    return res.status(500).json({ message: 'Server error fetching your orders' });
  }
};