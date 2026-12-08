import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

import stripeRoutes from './routes/stripeRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import userRoutes from './routes/userRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import Product from './models/Product.js';
import { allProducts } from './data.js';
import { isDbConnected, mockProducts } from './mockStore.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

// Connect to MongoDB (fail fast if offline, fall back to in-memory store)
mongoose.set('bufferCommands', false);
if (process.env.MONGO_URI || process.env.MONGODB_URI) {
  mongoose
    .connect(process.env.MONGO_URI || process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3000,
    })
    .then(() => console.log('Connected successfully to MongoDB!'))
    .catch((error) => console.warn('MongoDB not connected — using in-memory store:', error.message));
} else {
  mongoose
    .connect('mongodb://localhost/mock', { serverSelectionTimeoutMS: 1000 })
    .catch(() => console.warn('MongoDB URI not set — running with in-memory product catalog'));
}

// Seeder route
app.get('/seed', async (req, res) => {
  try {
    if (!isDbConnected()) {
      return res.json({
        message: 'In-memory catalog already seeded (MongoDB offline)',
        products: mockProducts,
      });
    }
    await Product.deleteMany({});
    const createdProducts = await Product.insertMany(allProducts);
    res.send({
      message: 'Data successfully transferred to MongoDB!',
      products: createdProducts,
    });
  } catch (error) {
    res.status(500).send({ message: 'Error transferring data', error: error.message });
  }
});

// --- API ROUTES ---
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai-stylist', aiRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stripe', stripeRoutes);

// Graceful fallback for Mongoose errors when database is offline
app.use((err, req, res, next) => {
  if (
    err.name === 'MongooseError' ||
    err.name === 'MongoNetworkError' ||
    (err.message && err.message.includes('buffering timed out'))
  ) {
    console.warn('[AI Studio] Database offline — returning mock empty response');
    if (req.method === 'GET') {
      return res.json(req.path.endsWith('s') || req.path.endsWith('s/') ? [] : {});
    }
    return res.status(503).json({ error: 'Service temporarily unavailable (database offline)' });
  }
  next(err);
});

// Serve uploaded/attached public assets & built frontend static files
const rootPublicAssetsPath = path.resolve(__dirname, '../public/assets');
app.use('/assets', express.static(rootPublicAssetsPath));

const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    return res.sendFile(path.join(frontendDistPath, 'index.html'));
  }
  next();
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://0.0.0.0:${PORT}`);
});