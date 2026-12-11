import express from 'express';
import { getAdminStats, getAdminOverview } from '../controllers/adminController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', protect, admin, getAdminStats);
router.get('/overview', protect, admin, getAdminOverview);

export default router;