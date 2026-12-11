import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { isDbConnected, mockOrders, mockProducts, mockUsers } from '../mockStore.js';

const PERIOD_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  all: null,
};

const formatDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const buildTimeSeries = (orders, period) => {
  const now = new Date();
  const days = PERIOD_DAYS[period] ?? 30;

  if (days === 7) {
    const buckets = [];
    for (let i = 6; i >= 0; i -= 1) {
      const dt = new Date(now);
      dt.setHours(0, 0, 0, 0);
      dt.setDate(dt.getDate() - i);
      buckets.push({
        key: formatDateKey(dt),
        label: dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    orders.forEach((order) => {
      const created = new Date(order.createdAt || Date.now());
      const bucket = bucketMap.get(formatDateKey(created));
      if (bucket) {
        bucket.revenue += Number(order.totalPrice || 0);
        bucket.orders += 1;
      }
    });
    return buckets;
  }

  if (days === 30) {
    // 10 buckets of 3 days each covering the last 30 days
    const buckets = [];
    for (let i = 9; i >= 0; i -= 1) {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - i * 3);
      const start = new Date(end);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 2);
      buckets.push({
        start: start.getTime(),
        end: end.getTime(),
        label: end.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
    orders.forEach((order) => {
      const ts = new Date(order.createdAt || Date.now()).getTime();
      const target = buckets.find((b) => ts >= b.start && ts <= b.end);
      if (target) {
        target.revenue += Number(order.totalPrice || 0);
        target.orders += 1;
      }
    });
    return buckets.map(({ label, revenue, orders: count }) => ({ label, revenue, orders: count }));
  }

  if (days === 90) {
    // 12 weekly buckets
    const buckets = [];
    for (let i = 11; i >= 0; i -= 1) {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 6);
      buckets.push({
        start: start.getTime(),
        end: end.getTime(),
        label: start.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
    orders.forEach((order) => {
      const ts = new Date(order.createdAt || Date.now()).getTime();
      const target = buckets.find((b) => ts >= b.start && ts <= b.end);
      if (target) {
        target.revenue += Number(order.totalPrice || 0);
        target.orders += 1;
      }
    });
    return buckets.map(({ label, revenue, orders: count }) => ({ label, revenue, orders: count }));
  }

  // 'all': 6 monthly buckets ending at current month
  const buckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      label: dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      revenue: 0,
      orders: 0,
    });
  }
  const monthMap = new Map(buckets.map((b) => [b.key, b]));
  orders.forEach((order) => {
    const dt = new Date(order.createdAt || Date.now());
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const bucket = monthMap.get(key);
    if (bucket) {
      bucket.revenue += Number(order.totalPrice || 0);
      bucket.orders += 1;
    }
  });
  return buckets.map(({ label, revenue, orders: count }) => ({ label, revenue, orders: count }));
};

const aggregateOverview = ({ products, orders, users, period = '30d', lowStockThreshold = 10 }) => {
  const safePeriod = Object.hasOwn(PERIOD_DAYS, period) ? period : '30d';
  const days = PERIOD_DAYS[safePeriod];
  const threshold = Math.max(1, Number(lowStockThreshold) || 10);
  const cutoffTs = days ? Date.now() - days * 24 * 60 * 60 * 1000 : null;

  const periodOrders = cutoffTs
    ? orders.filter((o) => new Date(o.createdAt || 0).getTime() >= cutoffTs)
    : orders;

  const totalRevenue = periodOrders.reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
  const allTimeRevenue = orders.reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
  const totalOrders = periodOrders.length;
  const pendingOrders = periodOrders.filter(
    (o) => !o.orderStatus || o.orderStatus === 'Pending' || o.orderStatus === 'Processing'
  ).length;
  const paidOrders = periodOrders.filter((o) => Boolean(o.isPaid)).length;
  const deliveredOrders = periodOrders.filter((o) => o.orderStatus === 'Delivered').length;
  const shippedOrders = periodOrders.filter((o) => o.orderStatus === 'Shipped').length;
  const processingOrders = periodOrders.filter((o) => o.orderStatus === 'Processing').length;
  const rawPendingOrders = periodOrders.filter((o) => !o.orderStatus || o.orderStatus === 'Pending').length;

  const customersOnly = users.filter((u) => u.role !== 'admin');
  const lowStockProducts = products.filter((p) => Number(p.stock || 0) <= threshold);
  const outOfStockProducts = products.filter((p) => Number(p.stock || 0) <= 0);

  // Build product lookup map for order item enrichment
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // Aggregate sales per product and per category from periodOrders
  const salesByProductId = new Map();
  const salesByCategory = new Map();

  periodOrders.forEach((order) => {
    const items = Array.isArray(order.orderItems) ? order.orderItems : [];
    items.forEach((item) => {
      const pid = String(item.product || '');
      const prod = productMap.get(pid);
      const qty = Number(item.qty || 1);
      const rev = Number(item.price || 0) * qty;

      const existing = salesByProductId.get(pid) || {
        _id: pid,
        name: item.name || prod?.name || 'Product',
        category: prod?.category || 'other',
        image: item.image || (prod?.images && prod.images[0]) || '',
        price: Number(item.price || prod?.price || 0),
        stock: prod ? Number(prod.stock || 0) : 0,
        unitsSold: 0,
        revenue: 0,
      };
      existing.unitsSold += qty;
      existing.revenue += rev;
      salesByProductId.set(pid, existing);

      const catKey = (prod?.category || 'other').toLowerCase();
      const catEntry = salesByCategory.get(catKey) || { unitsSold: 0, revenue: 0 };
      catEntry.unitsSold += qty;
      catEntry.revenue += rev;
      salesByCategory.set(catKey, catEntry);
    });
  });

  let bestSellingProducts = Array.from(salesByProductId.values())
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
    .slice(0, 6);

  if (bestSellingProducts.length === 0 && products.length > 0) {
    bestSellingProducts = [...products]
      .sort((a, b) => Number(b.numReviews || 0) - Number(a.numReviews || 0) || Number(b.ratings || 0) - Number(a.ratings || 0))
      .slice(0, 6)
      .map((p) => ({
        _id: String(p._id),
        name: p.name,
        category: p.category,
        image: (p.images && p.images[0]) || '',
        price: Number(p.price || 0),
        stock: Number(p.stock || 0),
        unitsSold: 0,
        revenue: 0,
      }));
  }

  // Category breakdown from all products + period order sales
  const catBucket = new Map();
  products.forEach((p) => {
    const key = String(p.category || 'uncategorized').toLowerCase();
    const cur = catBucket.get(key) || {
      category: key,
      productCount: 0,
      totalStock: 0,
      inventoryValue: 0,
      lowStockCount: 0,
      unitsSold: 0,
      revenue: 0,
    };
    const stockNum = Number(p.stock || 0);
    cur.productCount += 1;
    cur.totalStock += stockNum;
    cur.inventoryValue += Number(p.price || 0) * stockNum;
    if (stockNum <= threshold) cur.lowStockCount += 1;
    catBucket.set(key, cur);
  });

  salesByCategory.forEach((val, key) => {
    const cur = catBucket.get(key) || {
      category: key,
      productCount: 0,
      totalStock: 0,
      inventoryValue: 0,
      lowStockCount: 0,
      unitsSold: 0,
      revenue: 0,
    };
    cur.unitsSold += val.unitsSold;
    cur.revenue += val.revenue;
    catBucket.set(key, cur);
  });

  const categoryBreakdown = Array.from(catBucket.values()).sort(
    (a, b) => b.revenue - a.revenue || b.productCount - a.productCount
  );

  // Recent orders sorted newest first
  const sortedOrders = [...periodOrders].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  const recentOrders = sortedOrders.slice(0, 8);

  // Inventory alerts sorted lowest stock first
  const inventoryAlerts = [...lowStockProducts]
    .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0))
    .slice(0, 10)
    .map((p) => ({
      _id: String(p._id),
      name: p.name,
      category: p.category,
      price: Number(p.price || 0),
      stock: Number(p.stock || 0),
      image: (p.images && p.images[0]) || '',
      description: p.description || '',
    }));

  // Aggregate customer lifetime metrics across ALL orders
  const customerOrderMap = new Map();
  orders.forEach((o) => {
    const uid = String(o.user?._id || o.user || '');
    if (!uid) return;
    const prev = customerOrderMap.get(uid) || {
      ordersCount: 0,
      totalSpent: 0,
      lastOrderDate: null,
    };
    prev.ordersCount += 1;
    prev.totalSpent += Number(o.totalPrice || 0);
    const createdTs = new Date(o.createdAt || 0).getTime();
    if (!prev.lastOrderDate || createdTs > new Date(prev.lastOrderDate).getTime()) {
      prev.lastOrderDate = o.createdAt;
    }
    customerOrderMap.set(uid, prev);
  });

  const customers = users.map((u) => {
    const uid = String(u._id);
    const stats = customerOrderMap.get(uid) || {
      ordersCount: 0,
      totalSpent: 0,
      lastOrderDate: null,
    };
    return {
      _id: uid,
      name: u.name,
      email: u.email,
      role: u.role || 'customer',
      phone: u.phone || '',
      createdAt: u.createdAt,
      ordersCount: stats.ordersCount,
      totalSpent: stats.totalSpent,
      lastOrderDate: stats.lastOrderDate,
    };
  });

  // Flatten all reviews across catalog
  const reviews = [];
  products.forEach((p) => {
    const prodReviews = Array.isArray(p.reviews) ? p.reviews : [];
    prodReviews.forEach((rev) => {
      reviews.push({
        reviewId: String(rev._id || ''),
        productId: String(p._id),
        productName: p.name,
        productImage: (p.images && p.images[0]) || '',
        category: p.category,
        reviewerName: rev.name || 'Customer',
        rating: Number(rev.rating || 0),
        comment: rev.comment || '',
        createdAt: rev.createdAt || p.updatedAt || p.createdAt,
      });
    });
  });
  reviews.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

  return {
    period: safePeriod,
    lowStockThreshold: threshold,
    metrics: {
      totalRevenue,
      allTimeRevenue,
      totalOrders,
      allTimeOrders: orders.length,
      totalCustomers: customersOnly.length,
      registeredUsers: users.length,
      totalProducts: products.length,
      pendingOrders,
      lowStockProducts: lowStockProducts.length,
      outOfStockProducts: outOfStockProducts.length,
      averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      paidOrdersCount: paidOrders,
      fulfillmentRate:
        totalOrders > 0
          ? Math.round(((deliveredOrders + shippedOrders) / totalOrders) * 100)
          : 0,
      totalReviews,
      averageRating: Number(averageRating.toFixed(1)),
    },
    revenueSeries: buildTimeSeries(periodOrders, safePeriod),
    orderStatusBreakdown: [
      { status: 'Pending', count: rawPendingOrders },
      { status: 'Processing', count: processingOrders },
      { status: 'Shipped', count: shippedOrders },
      { status: 'Delivered', count: deliveredOrders },
    ],
    categoryBreakdown,
    recentOrders,
    bestSellingProducts,
    inventoryAlerts,
    customers,
    reviews,
    allProducts: products,
  };
};

export const getAdminStats = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const totalRevenue = mockOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
      return res.json({
        totalRevenue,
        capturedOrders: mockOrders.length,
        activeProducts: mockProducts.length,
        registeredUsers: mockUsers.length,
      });
    }

    const capturedOrders = await Order.countDocuments();
    const activeProducts = await Product.countDocuments();
    const registeredUsers = await User.countDocuments();

    const revenueAggregation = await Order.aggregate([
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]);

    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].total : 0;

    res.json({
      totalRevenue,
      capturedOrders,
      activeProducts,
      registeredUsers,
    });
  } catch (error) {
    console.error('Admin Stats Error:', error);
    res.status(500).json({ message: 'Failed to fetch admin stats.' });
  }
};

export const getAdminOverview = async (req, res) => {
  try {
    const period = req.query.period || '30d';
    const threshold = req.query.lowStockThreshold || 10;

    if (!isDbConnected()) {
      const enrichedOrders = mockOrders.map((o) => {
        if (o.user && typeof o.user === 'object') return o;
        const user = mockUsers.find((u) => String(u._id) === String(o.user));
        return {
          ...o,
          user: user ? { _id: user._id, name: user.name, email: user.email } : o.user,
        };
      });
      const safeUsers = mockUsers.map(({ password: _, ...rest }) => rest);

      return res.json(
        aggregateOverview({
          products: mockProducts,
          orders: enrichedOrders,
          users: safeUsers,
          period,
          lowStockThreshold: threshold,
        })
      );
    }

    const [products, orders, users] = await Promise.all([
      Product.find({}).sort({ createdAt: -1 }).lean(),
      Order.find({}).populate('user', 'name email').sort({ createdAt: -1 }).lean(),
      User.find({}).select('-password').sort({ createdAt: -1 }).lean(),
    ]);

    return res.json(
      aggregateOverview({
        products,
        orders,
        users,
        period,
        lowStockThreshold: threshold,
      })
    );
  } catch (error) {
    console.error('Admin Overview Error:', error);
    res.status(500).json({ message: 'Failed to fetch admin overview analytics.' });
  }
};