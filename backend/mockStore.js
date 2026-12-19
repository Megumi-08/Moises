import fs from 'node:fs';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { allProducts } from './data.js';

export const isDbConnected = () => mongoose.connection.readyState === 1;

let runtimeFallbackJwtSecret = '';
export const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!runtimeFallbackJwtSecret) {
    runtimeFallbackJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return runtimeFallbackJwtSecret;
};

const MOCK_STORE_PATH = '/tmp/moises-mock-store.json';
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

let mockFeedConfig = null;
let mockGatewayHash = '';
let idCounter = 1000;

export const getMockFeedConfig = () => mockFeedConfig;

export const setMockFeedConfig = (nextConfig) => {
  mockFeedConfig = nextConfig || null;
  persistMockStore();
};

export const getMockGatewayHash = () => mockGatewayHash;

export const setMockGatewayHash = (nextHash) => {
  mockGatewayHash = typeof nextHash === 'string' ? nextHash : '';
  persistMockStore();
};

const hydrateMockStore = () => {
  try {
    if (!fs.existsSync(MOCK_STORE_PATH)) return;
    const raw = fs.readFileSync(MOCK_STORE_PATH, 'utf8');
    if (!raw) return;
    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed.users)) {
      mockUsers.splice(0, mockUsers.length, ...parsed.users);
    }
    if (Array.isArray(parsed.orders)) {
      mockOrders.splice(0, mockOrders.length, ...parsed.orders);
    }
    if (Array.isArray(parsed.wishlists)) {
      mockWishlists.clear();
      parsed.wishlists.forEach(([uid, items]) => {
        if (uid && Array.isArray(items)) {
          mockWishlists.set(uid, items);
        }
      });
    }
    if (parsed.feedConfig && typeof parsed.feedConfig === 'object') {
      mockFeedConfig = parsed.feedConfig;
    }
    if (typeof parsed.gatewayHash === 'string' && parsed.gatewayHash.includes(':')) {
      mockGatewayHash = parsed.gatewayHash;
    }
    const maxExistingId = [...mockUsers, ...mockOrders].reduce((maxVal, entry) => {
      const n = Number.parseInt(String(entry?._id || ''), 10);
      return Number.isFinite(n) && n > maxVal ? n : maxVal;
    }, 1000);
    if (typeof parsed.idCounter === 'number' && parsed.idCounter > idCounter) {
      idCounter = parsed.idCounter;
    }
    if (maxExistingId > idCounter) {
      idCounter = maxExistingId;
    }
  } catch {
    // Ignore corrupt or unavailable /tmp storage
  }
};

export const persistMockStore = () => {
  try {
    const payload = {
      idCounter,
      users: mockUsers,
      orders: mockOrders,
      wishlists: Array.from(mockWishlists.entries()),
      feedConfig: mockFeedConfig,
      gatewayHash: mockGatewayHash,
    };
    fs.writeFileSync(MOCK_STORE_PATH, JSON.stringify(payload), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
};

hydrateMockStore();

export const nextMockId = () => {
  const existing = new Set([
    ...mockUsers.map((u) => String(u._id)),
    ...mockOrders.map((o) => String(o._id)),
  ]);
  do {
    idCounter += 1;
  } while (existing.has(String(idCounter)));
  const next = String(idCounter);
  persistMockStore();
  return next;
};
