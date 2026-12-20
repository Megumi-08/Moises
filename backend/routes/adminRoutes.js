import express from 'express';
import { getAdminStats, getAdminOverview } from '../controllers/adminController.js';
import { getFeedCustomize, updateFeedCustomize } from '../controllers/feedController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', protect, admin, getAdminStats);
router.get('/overview', protect, admin, getAdminOverview);
router.get('/feed-customize', protect, admin, getFeedCustomize);
router.put('/feed-customize', protect, admin, updateFeedCustomize);

export default router;