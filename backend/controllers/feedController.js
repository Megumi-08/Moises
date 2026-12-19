import FeedConfig from '../models/FeedConfig.js';
import Product from '../models/Product.js';
import {
  getMockFeedConfig,
  isDbConnected,
  mockProducts,
  setMockFeedConfig,
} from '../mockStore.js';
import {
  buildDefaultFeedConfig,
  resolveFeedPayload,
  sanitizeFeedConfigInput,
} from '../utils/feedCustomize.js';

export async function loadActiveFeedConfigDoc() {
  if (!isDbConnected()) {
    return getMockFeedConfig();
  }
  return FeedConfig.findOne({ key: 'default' }).lean();
}

export const getFeedCustomize = async (_req, res) => {
  try {
    const catalogProducts = isDbConnected()
      ? await Product.find({}).sort({ createdAt: -1 }).lean()
      : mockProducts;
    const storedConfig = await loadActiveFeedConfigDoc();
    const resolved = resolveFeedPayload(storedConfig, catalogProducts);

    return res.json({
      featuredCampaign: resolved.featuredCampaign,
      featuredPieces: resolved.featuredPieces,
      updatedAt: resolved.updatedAt,
      isCustomized: Boolean(storedConfig),
    });
  } catch (error) {
    console.error('Get Feed Customize Error:', error);
    return res.status(500).json({ message: 'Failed to load feed customization.' });
  }
};

export const updateFeedCustomize = async (req, res) => {
  try {
    const catalogProducts = isDbConnected()
      ? await Product.find({}).sort({ createdAt: -1 }).lean()
      : mockProducts;

    if (req.body?.reset === true) {
      if (!isDbConnected()) {
        setMockFeedConfig(null);
      } else {
        await FeedConfig.deleteOne({ key: 'default' });
      }
      const resolvedDefaults = resolveFeedPayload(buildDefaultFeedConfig(catalogProducts), catalogProducts);
      return res.json({
        message: 'Feed restored to default Moises curation.',
        featuredCampaign: resolvedDefaults.featuredCampaign,
        featuredPieces: resolvedDefaults.featuredPieces,
        updatedAt: null,
        isCustomized: false,
      });
    }

    const { valid, errors, config } = sanitizeFeedConfigInput(req.body || {}, catalogProducts);
    if (!valid) {
      return res.status(400).json({
        message: errors[0] || 'Invalid feed configuration.',
        errors,
      });
    }

    if (!isDbConnected()) {
      setMockFeedConfig(config);
    } else {
      await FeedConfig.findOneAndUpdate(
        { key: 'default' },
        {
          $set: {
            key: 'default',
            featuredCampaign: config.featuredCampaign,
            featuredPieces: config.featuredPieces,
          },
        },
        { upsert: true, new: true }
      ).lean();
    }

    const resolved = resolveFeedPayload(config, catalogProducts);
    return res.json({
      message: 'Feed customization published to Home and Shop.',
      featuredCampaign: resolved.featuredCampaign,
      featuredPieces: resolved.featuredPieces,
      updatedAt: config.updatedAt,
      isCustomized: true,
    });
  } catch (error) {
    console.error('Update Feed Customize Error:', error);
    return res.status(500).json({ message: 'Failed to save feed customization.' });
  }
};
