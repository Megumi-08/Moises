import express from 'express';
import { 
  registerUser, 
  loginUser, 
  getUserProfile, 
  updateUserProfile 
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js'; // Import our new Security Guard!

const router = express.Router();

// --- PUBLIC ROUTES (No token required) ---
router.post('/register', registerUser);
router.post('/login', loginUser);

// --- PRIVATE ROUTES (Token required!) ---
// We chain .get() and .put() onto the exact same path since they share the endpoint '/profile'
// Notice how we place 'protect' right before the controller function
router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

export default router;