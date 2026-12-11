import mongoose from 'mongoose';

const wishlistSchema = new mongoose.Schema(
  {
    // 1. Link to the specific User who owns this wishlist (ref -> Users)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    // 2. The Array of saved products (products[ ] ref -> Products)
    products: [
      {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Product', 
      },
    ],
  },
  {
    // This automatically creates the 'updatedAt' field specified in your documentation!
    timestamps: true, 
  }
);

const Wishlist = mongoose.model('Wishlist', wishlistSchema);

export default Wishlist;