import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { isDbConnected, mockOrders, mockProducts, mockUsers, nextMockId } from '../mockStore.js';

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

    if (cartItems && cartItems.length === 0) {
      return res.status(400).json({ message: 'No order items found' });
    }

    const formattedOrderItems = cartItems.map((item) => ({
      name: item.name,
      qty: item.cartQuantity,
      image: item.image,
      price: item.price,
      product: item._id,
    }));

    const formattedShipping = {
      fullName: shippingAddress.fullName,
      address: shippingAddress.streetAddress,
      city: shippingAddress.city,
      postalCode: shippingAddress.postalCode,
    };

    if (!isDbConnected()) {
      const createdOrder = {
        _id: nextMockId(),
        user: req.user._id,
        orderItems: formattedOrderItems,
        shippingAddress: formattedShipping,
        totalPrice,
        isPaid: isPaid || false,
        paidAt: isPaid ? new Date().toISOString() : undefined,
        orderStatus: 'Pending',
        createdAt: new Date().toISOString(),
      };
      mockOrders.unshift(createdOrder);

      for (const item of formattedOrderItems) {
        const product = mockProducts.find((p) => p._id === String(item.product));
        if (product) {
          product.stock = Math.max(0, product.stock - item.qty);
        }
      }

      return res.status(201).json(createdOrder);
    }

    const order = new Order({
      user: req.user._id,
      orderItems: formattedOrderItems,
      shippingAddress: formattedShipping,
      totalPrice: totalPrice,
      isPaid: isPaid || false,
      paidAt: isPaid ? Date.now() : undefined,
    });

    const createdOrder = await order.save();

    for (const item of formattedOrderItems) {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock = product.stock - item.qty;
        await product.save();
      }
    }

    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ message: 'Server error while creating order', error: error.message });
  }
};

// @desc    Get single order by ID
// @route   GET /api/orders/:id
// @access  Private/Admin
export const getOrderById = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const order = mockOrders.find((o) => o._id === req.params.id);
      if (!order) return res.status(404).json({ message: 'Order not found' });
      const isOwner = String(order.user) === String(req.user._id);
      if (!isOwner && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to view this order' });
      }
      const user = mockUsers.find((u) => u._id === order.user);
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
      res.json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching order details' });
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
          const user = mockUsers.find((u) => u._id === order.user);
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

    res.json({ orders, page, pages: Math.ceil(count / pageSize) });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching all orders' });
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
export const updateOrderStatus = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const order = mockOrders.find((o) => o._id === req.params.id);
      if (!order) return res.status(404).json({ message: 'Order not found' });
      order.orderStatus = req.body.orderStatus || order.orderStatus;
      return res.json(order);
    }

    const order = await Order.findById(req.params.id);

    if (order) {
      order.orderStatus = req.body.orderStatus || order.orderStatus;

      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error updating order status' });
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/myorders
// @access  Private
export const getMyOrders = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const orders = mockOrders.filter((o) => o.user === req.user._id);
      return res.json(orders);
    }

    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching your orders' });
  }
};