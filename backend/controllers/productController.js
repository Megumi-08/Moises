import Product from '../models/Product.js';
import { isDbConnected, mockProducts, nextMockId } from '../mockStore.js';
import { searchCatalogProducts } from '../utils/productSearch.js';
import { loadActiveFeedConfigDoc } from './feedController.js';
import { applyFeedConfigToProducts } from '../utils/feedCustomize.js';

// @desc    Fetch all products (with search, filter, pagination)
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res) => {
  try {
    const requestedSize = Number(req.query.pageSize);
    const pageSize =
      Number.isFinite(requestedSize) && requestedSize >= 1 && requestedSize <= 24
        ? Math.floor(requestedSize)
        : 12;
    const page = Number(req.query.pageNumber) || 1;
    const kw = (req.query.keyword || '').trim();
    const cat = (req.query.category || '').trim();
    const feedConfig = await loadActiveFeedConfigDoc().catch(() => null);

    if (!isDbConnected()) {
      const synchronizedCatalog = applyFeedConfigToProducts(mockProducts, feedConfig);
      const filtered = searchCatalogProducts(synchronizedCatalog, { keyword: kw, category: cat });

      const count = filtered.length;
      const products = filtered.slice(pageSize * (page - 1), pageSize * page);

      return res.json({
        products,
        page,
        pages: Math.max(1, Math.ceil(count / pageSize)),
        totalProducts: count,
      });
    }

    const categoryQuery = cat ? { category: cat } : {};

    if (kw || feedConfig) {
      const allDbProducts = await Product.find({}).sort({ createdAt: -1 }).lean();
      const synchronizedCatalog = applyFeedConfigToProducts(allDbProducts, feedConfig);
      const filtered = searchCatalogProducts(synchronizedCatalog, { keyword: kw, category: cat });
      const count = filtered.length;
      const products = filtered.slice(pageSize * (page - 1), pageSize * page);

      return res.json({
        products,
        page,
        pages: Math.max(1, Math.ceil(count / pageSize)),
        totalProducts: count,
      });
    }

    const count = await Product.countDocuments(categoryQuery);
    const products = await Product.find(categoryQuery)
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      products,
      page,
      pages: Math.max(1, Math.ceil(count / pageSize)),
      totalProducts: count,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Unable to fetch products' });
  }
};

// @desc    Fetch single product by ID
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res) => {
  try {
    const feedConfig = await loadActiveFeedConfigDoc().catch(() => null);

    if (!isDbConnected()) {
      const synchronizedCatalog = applyFeedConfigToProducts(mockProducts, feedConfig);
      const product = synchronizedCatalog.find((p) => String(p._id) === String(req.params.id));
      if (product) return res.json(product);
      return res.status(404).json({ message: 'Product not found' });
    }

    if (feedConfig) {
      const allDbProducts = await Product.find({}).lean();
      const synchronizedCatalog = applyFeedConfigToProducts(allDbProducts, feedConfig);
      const synced = synchronizedCatalog.find((p) => String(p._id) === String(req.params.id));
      if (synced) return res.json(synced);
    }

    const product = await Product.findById(req.params.id);

    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Invalid Product ID or Server Error' });
  }
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Admin
export const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, images, stock } = req.body;

    if (!isDbConnected()) {
      const created = {
        _id: nextMockId(),
        name,
        description,
        price: Number(price) || 0,
        category,
        images: Array.isArray(images) ? images : [images],
        stock: Number(stock) || 0,
        ratings: 0,
        numReviews: 0,
        reviews: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockProducts.unshift(created);
      return res.status(201).json(created);
    }

    const product = new Product({
      name,
      description,
      price,
      category,
      images,
      stock,
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(400).json({ message: 'Invalid product data', error: error.message });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Admin
export const updateProduct = async (req, res) => {
  try {
    const { name, description, price, category, images, stock } = req.body;

    if (!isDbConnected()) {
      const product = mockProducts.find((p) => p._id === req.params.id);
      if (!product) return res.status(404).json({ message: 'Product not found' });
      product.name = name || product.name;
      product.description = description || product.description;
      product.price = price !== undefined ? price : product.price;
      product.category = category || product.category;
      product.images = images || product.images;
      product.stock = stock !== undefined ? stock : product.stock;
      product.updatedAt = new Date().toISOString();
      return res.json(product);
    }

    const product = await Product.findById(req.params.id);

    if (product) {
      product.name = name || product.name;
      product.description = description || product.description;
      product.price = price !== undefined ? price : product.price;
      product.category = category || product.category;
      product.images = images || product.images;
      product.stock = stock !== undefined ? stock : product.stock;

      const updatedProduct = await product.save();
      res.json(updatedProduct);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Error updating product', error: error.message });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Admin
export const deleteProduct = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const idx = mockProducts.findIndex((p) => p._id === req.params.id);
      if (idx === -1) return res.status(404).json({ message: 'Product not found' });
      mockProducts.splice(idx, 1);
      return res.json({ message: 'Product deleted successfully' });
    }

    const product = await Product.findById(req.params.id);

    if (product) {
      await product.deleteOne();
      res.json({ message: 'Product deleted successfully' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Unable to delete product' });
  }
};

// @desc    Create new review
// @route   POST /api/products/:id/reviews
// @access  Private (Logged in users only)
export const createProductReview = async (req, res) => {
  try {
    const { rating, comment, isAnonymous } = req.body;

    if (!isDbConnected()) {
      const product = mockProducts.find((p) => p._id === req.params.id);
      if (!product) return res.status(404).json({ message: 'Product not found' });

      const alreadyReviewed = product.reviews.find(
        (r) => String(r.user) === String(req.user._id)
      );
      if (alreadyReviewed) {
        return res.status(400).json({ message: 'You have already reviewed this product' });
      }

      const review = {
        _id: nextMockId(),
        name: isAnonymous ? 'Anonymous User' : req.user.name,
        rating: Number(rating),
        comment,
        user: req.user._id,
        createdAt: new Date().toISOString(),
      };

      product.reviews.push(review);
      product.numReviews = product.reviews.length;
      product.ratings =
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length;

      return res.status(201).json({ message: 'Review added successfully' });
    }

    const product = await Product.findById(req.params.id);

    if (product) {
      const alreadyReviewed = product.reviews.find(
        (r) => r.user.toString() === req.user._id.toString()
      );

      if (alreadyReviewed) {
        return res.status(400).json({ message: 'You have already reviewed this product' });
      }

      const review = {
        name: isAnonymous ? 'Anonymous User' : req.user.name,
        rating: Number(rating),
        comment,
        user: req.user._id,
      };

      product.reviews.push(review);
      product.numReviews = product.reviews.length;
      product.ratings =
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length;

      await product.save();
      res.status(201).json({ message: 'Review added successfully' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Could not add review' });
  }
};

// @desc    Delete a review from a product
// @route   DELETE /api/products/:id/reviews/:reviewId
// @access  Admin
export const deleteProductReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;

    if (!isDbConnected()) {
      const product = mockProducts.find((p) => p._id === id);
      if (!product) return res.status(404).json({ message: 'Product not found' });
      const idx = product.reviews.findIndex((r) => String(r._id) === String(reviewId));
      if (idx === -1) return res.status(404).json({ message: 'Review not found' });
      product.reviews.splice(idx, 1);
      product.numReviews = product.reviews.length;
      product.ratings =
        product.numReviews > 0
          ? product.reviews.reduce((acc, item) => acc + Number(item.rating || 0), 0) /
            product.numReviews
          : 0;
      return res.json({ message: 'Review removed successfully' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const prevLen = product.reviews.length;
    product.reviews = product.reviews.filter((r) => String(r._id) !== String(reviewId));
    if (product.reviews.length === prevLen) {
      return res.status(404).json({ message: 'Review not found' });
    }

    product.numReviews = product.reviews.length;
    product.ratings =
      product.numReviews > 0
        ? product.reviews.reduce((acc, item) => acc + Number(item.rating || 0), 0) /
          product.numReviews
        : 0;

    await product.save();
    return res.json({ message: 'Review removed successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Server Error: Unable to delete review' });
  }
};