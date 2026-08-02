import express from 'express';
import { getWishlist, addToWishlist, removeFromWishlist } from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Matches: GET /api/wishlist
router.route('/').get(protect, getWishlist);

// Matches: POST and DELETE /api/wishlist/:productId
router.route('/:productId')
  .post(protect, addToWishlist)
  .delete(protect, removeFromWishlist);

export default router;