import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();
// Initialize Stripe with your secure Secret Key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const createPaymentIntent = async (req, res) => {
  try {
    const { amount } = req.body;

    // Stripe strictly expects amounts in the smallest currency unit. 
    // For INR (Rupees), that means paise. So we multiply by 100.
    // e.g., ₹50.00 becomes 5000 paise.
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'inr', 
    });

    // Send the secure key back to the React frontend
    res.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error("Stripe Error:", error);
    res.status(500).json({ message: "Failed to initialize payment." });
  }
};