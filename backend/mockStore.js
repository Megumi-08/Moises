import mongoose from 'mongoose';
import { allProducts } from './data.js';

export const isDbConnected = () => mongoose.connection.readyState === 1;

export const getJwtSecret = () => process.env.JWT_SECRET || 'moises-dev-jwt-secret';

const now = Date.now();

export const mockProducts = allProducts.map((p, index) => ({
  _id: String(index + 1),
  name: p.name,
  description: p.description,
  price: p.price,
  category: p.category,
  images: p.images,
  stock: p.stock,
  ratings: 0,
  numReviews: 0,
  reviews: [],
  createdAt: new Date(now - index * 1000).toISOString(),
  updatedAt: new Date(now - index * 1000).toISOString(),
}));

export const mockUsers = [];
export const mockOrders = [];
export const mockWishlists = new Map();

let idCounter = 1000;
export const nextMockId = () => String(++idCounter);
