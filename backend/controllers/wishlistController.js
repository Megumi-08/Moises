import Wishlist from '../models/Wishlist.js';
import { isDbConnected, mockProducts, mockWishlists } from '../mockStore.js';

const getPopulatedMockWishlist = (userId) => {
  const ids = mockWishlists.get(userId) || [];
  const products = ids
    .map((id) => mockProducts.find((p) => p._id === String(id)))
    .filter(Boolean);
  return { user: userId, products };
};

// @desc    Get user's wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = async (req, res) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json(getPopulatedMockWishlist(req.user._id));
    }

    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');

    if (!wishlist) {
      return res.status(200).json({ products: [] });
    }

    res.status(200).json(wishlist);
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching wishlist', error: error.message });
  }
};

// @desc    Add product to wishlist
// @route   POST /api/wishlist/:productId
// @access  Private
export const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isDbConnected()) {
      const list = mockWishlists.get(req.user._id) || [];
      if (!list.includes(productId)) {
        list.push(productId);
        mockWishlists.set(req.user._id, list);
      }
      return res.status(200).json(getPopulatedMockWishlist(req.user._id));
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });

    if (wishlist) {
      if (!wishlist.products.includes(productId)) {
        wishlist.products.push(productId);
        await wishlist.save();
      }
    } else {
      wishlist = await Wishlist.create({
        user: req.user._id,
        products: [productId],
      });
    }

    const updatedWishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    res.status(200).json(updatedWishlist);
  } catch (error) {
    res.status(500).json({ message: 'Server error while adding to wishlist', error: error.message });
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private
export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isDbConnected()) {
      const list = mockWishlists.get(req.user._id) || [];
      mockWishlists.set(
        req.user._id,
        list.filter((id) => String(id) !== String(productId))
      );
      return res.status(200).json(getPopulatedMockWishlist(req.user._id));
    }

    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (wishlist) {
      wishlist.products = wishlist.products.filter(
        (id) => id.toString() !== productId
      );
      await wishlist.save();
    }

    const updatedWishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    res.status(200).json(updatedWishlist);
  } catch (error) {
    res.status(500).json({ message: 'Server error while removing from wishlist', error: error.message });
  }
};