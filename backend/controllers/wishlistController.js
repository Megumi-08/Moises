import Wishlist from '../models/Wishlist.js';

// @desc    Get user's wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = async (req, res) => {
  try {
    // Find the wishlist belonging to the logged-in user and populate the actual product data
    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    
    if (!wishlist) {
      // If the user hasn't wishlisted anything yet, return an empty array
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
    let wishlist = await Wishlist.findOne({ user: req.user._id });

    if (wishlist) {
      // If the wishlist exists, check if the product is already in it
      if (!wishlist.products.includes(productId)) {
        wishlist.products.push(productId);
        await wishlist.save();
      }
    } else {
      // If it's their first time, create a brand new wishlist document
      wishlist = await Wishlist.create({
        user: req.user._id,
        products: [productId]
      });
    }

    // Return the updated, fully populated wishlist back to the frontend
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
    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (wishlist) {
      // Filter out the specific product ID
      wishlist.products = wishlist.products.filter(
        (id) => id.toString() !== productId
      );
      await wishlist.save();
    }

    // Return the updated, fully populated wishlist
    const updatedWishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    res.status(200).json(updatedWishlist);
  } catch (error) {
    res.status(500).json({ message: 'Server error while removing from wishlist', error: error.message });
  }
};