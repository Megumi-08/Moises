import stripeRoutes from './routes/stripeRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import userRoutes from './routes/userRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import Product from './models/Product.js';
import { allProducts } from './data.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js'; // <-- 1. Successfully Imported!

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors()); 
app.use(express.json()); 

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 5000 
})
  .then(() => console.log('✅ Connected successfully to MongoDB Atlas!'))
  .catch((error) => console.log('❌ MongoDB connection failed:', error.message));

app.get('/', (req, res) => {
  res.send('The Moises Backend Kitchen is officially open for business!');
});

// The Data Transfer Route (Your built-in Seeder!)
app.get('/seed', async (req, res) => {
  try {
    // 1. Wipe out any old data so we start fresh
    await Product.deleteMany({});
    
    // 2. Insert all products into MongoDB
    const createdProducts = await Product.insertMany(allProducts);
    
    // 3. Tell us it worked!
    res.send({ 
      message: '✅ Data successfully transferred to MongoDB!', 
      products: createdProducts 
    });
  } catch (error) {
    res.status(500).send({ message: 'Error transferring data', error: error.message });
  }
});

// --- API ROUTES ---
app.use('/api/auth', authRoutes); 
app.use('/api/products', productRoutes); 
app.use('/api/orders', orderRoutes); // <-- 2. Your new, clean pipeline!
app.use('/api/wishlist', wishlistRoutes); // <-- 3. Add the wishlist routes
app.use('/api/users', userRoutes);
app.use('/api/ai-stylist', aiRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stripe', stripeRoutes); // <-- 4. Add the Stripe routes
// 3. All the old, messy hardcoded order routes have been completely deleted!

app.listen(PORT, () => {
  console.log(`🔥 Server is running successfully on http://localhost:${PORT}`);
});