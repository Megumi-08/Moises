import express from 'express';
import { 
  getUsers, 
  deleteUser, 
  getUserProfile, 
  updateUserProfile 
} from '../controllers/userController.js';
import { protect, admin } from '../middleware/authMiddleware.js'; // The bouncers!

const router = express.Router();

// 1. Get all users (Admin only)
router.route('/')
  .get(protect, admin, getUsers);

// 👉 2. User Profile Portal (MUST GO BEFORE /:id)
router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

// 3. Delete a user by ID (Admin only)
router.route('/:id')
  .delete(protect, admin, deleteUser);

export default router;