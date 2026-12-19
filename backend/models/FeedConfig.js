import mongoose from 'mongoose';

const feedSlotSchema = new mongoose.Schema(
  {
    slot: { type: Number, required: true },
    chapterLabel: { type: String, default: '' },
    sourceProductId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true, trim: true },
    category: { type: String, default: 'fashion' },
    price: { type: Number, default: 2499 },
    stock: { type: Number, default: 12 },
  },
  { _id: false }
);

const feedConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    featuredCampaign: { type: [feedSlotSchema], default: [] },
    featuredPieces: { type: [feedSlotSchema], default: [] },
  },
  { timestamps: true }
);

const FeedConfig = mongoose.model('FeedConfig', feedConfigSchema);

export default FeedConfig;
