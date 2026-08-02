import express from 'express';
import {
  addOrderItems,
  getMyOrders,
  getOrderById,
  getOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// 1 & 3: Place a new order OR Admin gets all orders
router.route('/')
  .post(protect, addOrderItems)
  .get(protect, admin, getOrders);

// 2: Get logged-in user's order history
// This MUST go before /:id so Express doesn't get confused
router.route('/myorders').get(protect, getMyOrders);

// 4: Get a single order by its ID
router.route('/:id').get(protect, getOrderById);

// 5: Admin updates an order's status
router.route('/:id/status').put(protect, admin, updateOrderStatus);

export default router;