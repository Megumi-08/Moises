import Order from '../models/Order.js';
import Product from '../models/Product.js'; // 👉 1. IMPORT THE PRODUCT MODEL!

// @desc    Place a new order
// @route   POST /api/orders
// @access  Private (User must be logged in)
export const addOrderItems = async (req, res) => {
  try {
    const { 
      cartItems, 
      shippingAddress, 
      totalPrice,
      isPaid 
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

    const order = new Order({
      user: req.user._id, 
      orderItems: formattedOrderItems,
      shippingAddress: formattedShipping,
      totalPrice: totalPrice,
      isPaid: isPaid || false, 
      paidAt: isPaid ? Date.now() : undefined, 
    });

    const createdOrder = await order.save();

    // 👉 2. THE FIX: DECREASE STOCK IN THE DATABASE
    // We loop through every item the user just bought
    for (const item of formattedOrderItems) {
      const product = await Product.findById(item.product);
      if (product) {
        // Subtract the quantity bought from the current stock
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
    const order = await Order.findById(req.params.id).populate('user', 'name email');

    if (order) {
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
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching your orders' });
  }
};