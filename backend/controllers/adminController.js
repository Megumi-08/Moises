import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';

export const getAdminStats = async (req, res) => {
  try {
    // 1. Instantly count the total documents in each collection
    const capturedOrders = await Order.countDocuments();
    const activeProducts = await Product.countDocuments();
    const registeredUsers = await User.countDocuments();

    // 2. Use MongoDB Aggregation to safely sum the totalPrice of ALL orders
    const revenueAggregation = await Order.aggregate([
      { $group: { _id: null, total: { $sum: "$totalPrice" } } }
    ]);
    
    // If there are no orders yet, default to 0
    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].total : 0;

    // 3. Send the global data back to the React frontend
    res.json({
      totalRevenue,
      capturedOrders,
      activeProducts,
      registeredUsers
    });

  } catch (error) {
    console.error("Admin Stats Error:", error);
    res.status(500).json({ message: "Failed to fetch admin stats." });
  }
};