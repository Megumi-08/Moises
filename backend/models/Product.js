import mongoose from 'mongoose';

// 1. First, we define the Embedded Review Schema (from the bottom of your screenshot)
const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User', // (ref -> Users) just like your documentation says!
    },
    name: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1, // rating (1-5)
      max: 5,
    },
    comment: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true, // This automatically creates the 'createdAt' field for reviews
  }
);

// 2. Next, we define the main Product Schema
const productSchema = new mongoose.Schema(
  {
    // Note: MongoDB automatically generates the _id field, so we don't need to write it!
    
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      default: 0,
    },
    category: {
      type: String,
      required: true,
    },
    images: [
      {
        type: String, // Array of strings (image URLs) for images[ ]
        required: true,
      }
    ],
    stock: {
      type: Number,
      required: true,
      default: 0,
    },
    ratings: {
      type: Number,
      required: true,
      default: 0,
    },
    numReviews: {
      type: Number,
      required: true,
      default: 0,
    },
    reviews: [reviewSchema], // Here is where we embed the reviews array!
  },
  {
    timestamps: true, // This automatically creates the 'createdAt' field for the product
  }
);

const Product = mongoose.model('Product', productSchema);

export default Product;