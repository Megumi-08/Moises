import express from 'express';
import { createPaymentIntent } from '../controllers/stripeController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// We use 'protect' so only logged-in users can initiate a payment
router.post('/create-payment-intent', protect, createPaymentIntent);

export default router;