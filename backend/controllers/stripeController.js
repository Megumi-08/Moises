import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();

const rawStripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
const isValidStripeSecretKey = /^([sr]k)_(test|live)_[A-Za-z0-9]{10,}$/.test(rawStripeKey);
const stripe = isValidStripeSecretKey ? new Stripe(rawStripeKey) : null;

export const getStripeConfig = (req, res) => {
  res.json({
    configured: Boolean(stripe),
  });
};

export const createPaymentIntent = async (req, res) => {
  try {
    if (!stripe) {
      return res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        message: 'Card payments require a valid STRIPE_SECRET_KEY. Please use Cash on Delivery to place your order.',
      });
    }

    const numericAmount = Number(req.body?.amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 10000000) {
      return res.status(400).json({ message: 'Invalid payment amount.' });
    }

    const amountInPaise = Math.round(numericAmount * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({ message: 'Minimum payment amount is ₹1.' });
    }

    // Stripe expects amounts in the smallest currency unit (paise for INR).
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInPaise,
      currency: 'inr',
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    if (error?.type === 'StripeAuthenticationError' || error?.statusCode === 401) {
      return res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        message: 'Stripe API key could not be authenticated. Please use Cash on Delivery to place your order.',
      });
    }
    console.error('Stripe Error:', error?.message || error);
    res.status(500).json({ message: 'Failed to initialize payment.' });
  }
};