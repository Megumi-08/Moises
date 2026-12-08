import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductReview,
  deleteProductReview,
} from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js'; // 👉 Ensure 'admin' is imported!

const router = express.Router();

// Root route: /api/products
router.route('/')
  .get(getProducts)
  .post(protect, admin, createProduct); // 👉 SECURED: Only Admins can create!

// Review route: /api/products/:id/reviews
// This goes ABOVE the /:id route for safety!
router.route('/:id/reviews')
  .post(protect, createProductReview); // 👉 SECURED: Any logged-in user can review

router.route('/:id/reviews/:reviewId')
  .delete(protect, admin, deleteProductReview);

// Param route: /api/products/:id
router.route('/:id')
  .get(getProductById)
  .put(protect, admin, updateProduct)    // 👉 SECURED: Only Admins can edit!
  .delete(protect, admin, deleteProduct); // 👉 SECURED: Only Admins can delete!

export default router;