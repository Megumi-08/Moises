const CAMPAIGN_CHAPTER_META = [
  {
    slot: 1,
    id: 'plate-01',
    index: '01',
    season: 'Midnight Tailoring',
    layoutClass: 'is-wide-left',
    defaultNames: [
      'Black Wool Long Coat for Men',
      'Charcoal Shirt & Black Trouser Formal Set for Men',
      'Charcoal Grey 3-Piece Coat Suit for Men',
    ],
    defaultCategory: 'fashion',
  },
  {
    slot: 2,
    id: 'plate-02',
    index: '02',
    season: 'Golden Hour Knitwear',
    layoutClass: 'is-tall-right',
    defaultNames: [
      'Ivory Waffle Knit Henley for Men',
      'Sky Blue Knit & Floral Mermaid Skirt Set',
      'Cream Polo & Brown Trouser Old Money Set',
    ],
    defaultCategory: 'fashion',
  },
  {
    slot: 3,
    id: 'plate-03',
    index: '03',
    season: 'Sensory Rituals',
    layoutClass: 'is-still-left',
    defaultNames: [
      'Milk Skin Soothing Toner (TIRTIR)',
      'Conseda Soft Amable Perfumed Shower Gel',
      'The Ordinary Hyaluronic + Niacinamide Duo Set',
    ],
    defaultCategory: 'beauty',
  },
];

const normalizeText = (val) => String(val || '').trim();
const normalizeKey = (val) => normalizeText(val).toLowerCase();

export function isValidImageUrl(url) {
  const clean = normalizeText(url);
  if (!clean) return false;
  if (clean.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function findMatchingCatalogProduct(products, { sourceProductId, name, fallbackNames = [] }) {
  const list = Array.isArray(products) ? products : [];
  if (sourceProductId) {
    const byId = list.find((p) => String(p._id) === String(sourceProductId));
    if (byId) return byId;
  }
  const cleanName = normalizeKey(name);
  if (cleanName) {
    const byName = list.find((p) => normalizeKey(p?.name) === cleanName);
    if (byName) return byName;
  }
  for (const fallback of fallbackNames) {
    const found = list.find((p) => normalizeKey(p?.name) === normalizeKey(fallback));
    if (found) return found;
  }
  return null;
}

export function buildDefaultFeedConfig(products = []) {
  const safeProducts = Array.isArray(products) ? products : [];

  const featuredCampaign = CAMPAIGN_CHAPTER_META.map((meta) => {
    const matched =
      findMatchingCatalogProduct(safeProducts, { fallbackNames: meta.defaultNames }) ||
      safeProducts.find((p) => normalizeKey(p?.category) === meta.defaultCategory) ||
      safeProducts[meta.slot - 1] ||
      null;

    return {
      slot: meta.slot,
      chapterLabel: meta.season,
      sourceProductId: matched ? String(matched._id) : '',
      name: matched?.name || '',
      description: matched?.description || '',
      imageUrl: (Array.isArray(matched?.images) && matched.images[0]) || '',
      category: matched?.category || meta.defaultCategory,
      price: Number(matched?.price || 2499),
      stock: Number(matched?.stock ?? 12),
    };
  });

  const inStockPool = safeProducts.filter((p) => Number(p?.stock || 0) > 0);
  const pieceSource = (inStockPool.length >= 6 ? inStockPool : safeProducts).slice(0, 6);

  const featuredPieces = Array.from({ length: 6 }, (_, idx) => {
    const matched = pieceSource[idx] || safeProducts[idx] || null;
    return {
      slot: idx + 1,
      sourceProductId: matched ? String(matched._id) : '',
      name: matched?.name || '',
      description: matched?.description || '',
      imageUrl: (Array.isArray(matched?.images) && matched.images[0]) || '',
      category: matched?.category || 'fashion',
      price: Number(matched?.price || 2499),
      stock: Number(matched?.stock ?? 12),
    };
  });

  return {
    featuredCampaign,
    featuredPieces,
    updatedAt: null,
  };
}

export function sanitizeFeedConfigInput(input = {}, catalogProducts = []) {
  const defaults = buildDefaultFeedConfig(catalogProducts);
  const errors = [];

  const sanitizeSlots = (rawList, defaultList, expectedCount, groupLabel) => {
    const arr = Array.isArray(rawList) ? rawList : [];
    return defaultList.map((def, idx) => {
      const incoming = arr[idx] || {};
      const name = normalizeText(incoming.name);
      const description = normalizeText(incoming.description);
      const imageUrl = normalizeText(incoming.imageUrl);
      const sourceProductId = normalizeText(incoming.sourceProductId);

      if (!name) {
        errors.push(`${groupLabel} Product ${idx + 1}: Product name is required.`);
      }
      if (!description) {
        errors.push(`${groupLabel} Product ${idx + 1}: Description is required.`);
      }
      if (!imageUrl || !isValidImageUrl(imageUrl)) {
        errors.push(
          `${groupLabel} Product ${idx + 1}: A valid Cloudinary/image URL (https://...) is required.`
        );
      }

      const matched = findMatchingCatalogProduct(catalogProducts, {
        sourceProductId,
        name,
      });

      const resolvedCategory =
        normalizeKey(incoming.category) === 'beauty' || normalizeKey(incoming.category) === 'fashion'
          ? normalizeKey(incoming.category)
          : matched?.category || def.category || 'fashion';

      const parsedPrice = Number(incoming.price);
      const resolvedPrice =
        Number.isFinite(parsedPrice) && parsedPrice > 0
          ? Math.round(parsedPrice)
          : Number(matched?.price || def.price || 2499);

      const parsedStock = Number(incoming.stock);
      const resolvedStock =
        Number.isFinite(parsedStock) && parsedStock >= 0
          ? Math.floor(parsedStock)
          : Number(matched?.stock ?? def.stock ?? 12);

      return {
        slot: idx + 1,
        ...(def.chapterLabel ? { chapterLabel: def.chapterLabel } : {}),
        sourceProductId: matched ? String(matched._id) : sourceProductId || `custom-feed-${groupLabel.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`,
        name: name || def.name,
        description: description || def.description,
        imageUrl: imageUrl || def.imageUrl,
        category: resolvedCategory,
        price: resolvedPrice,
        stock: resolvedStock,
      };
    });
  };

  const featuredCampaign = sanitizeSlots(
    input.featuredCampaign,
    defaults.featuredCampaign,
    3,
    'Featured Campaign'
  );
  const featuredPieces = sanitizeSlots(
    input.featuredPieces,
    defaults.featuredPieces,
    6,
    'Featured Piece'
  );

  return {
    valid: errors.length === 0,
    errors,
    config: {
      featuredCampaign,
      featuredPieces,
      updatedAt: new Date().toISOString(),
    },
  };
}

function slotToProduct(slotItem, matchedCatalogProduct, fallbackPrefix) {
  const existingImages = Array.isArray(matchedCatalogProduct?.images)
    ? matchedCatalogProduct.images
    : [];
  const mergedImages = slotItem.imageUrl
    ? [
        slotItem.imageUrl,
        ...existingImages.filter((img) => img && img !== slotItem.imageUrl),
      ]
    : existingImages;

  return {
    ...(matchedCatalogProduct || {}),
    _id: String(matchedCatalogProduct?._id || slotItem.sourceProductId || `${fallbackPrefix}-${slotItem.slot}`),
    name: slotItem.name || matchedCatalogProduct?.name || '',
    description: slotItem.description || matchedCatalogProduct?.description || '',
    images: mergedImages,
    category: matchedCatalogProduct?.category || slotItem.category || 'fashion',
    price: Number(matchedCatalogProduct?.price || slotItem.price || 2499),
    stock: Number(matchedCatalogProduct?.stock ?? slotItem.stock ?? 12),
    ratings: Number(matchedCatalogProduct?.ratings || 0),
    numReviews: Number(matchedCatalogProduct?.numReviews || 0),
    reviews: Array.isArray(matchedCatalogProduct?.reviews) ? matchedCatalogProduct.reviews : [],
    _feedCustomSlot: slotItem.slot,
  };
}

export function resolveFeedPayload(rawConfig, catalogProducts = []) {
  const safeProducts = Array.isArray(catalogProducts) ? catalogProducts : [];
  const defaults = buildDefaultFeedConfig(safeProducts);
  const sourceConfig = rawConfig && Array.isArray(rawConfig.featuredCampaign)
    ? rawConfig
    : defaults;

  const resolveList = (slots, defaultSlots, prefix) =>
    defaultSlots.map((def, idx) => {
      const item = (Array.isArray(slots) ? slots[idx] : null) || def;
      const matched = findMatchingCatalogProduct(safeProducts, {
        sourceProductId: item.sourceProductId,
        name: item.name,
      });
      const product = slotToProduct(item, matched, prefix);
      return {
        ...def,
        ...item,
        sourceProductId: String(product._id),
        product,
      };
    });

  return {
    featuredCampaign: resolveList(sourceConfig.featuredCampaign, defaults.featuredCampaign, 'campaign'),
    featuredPieces: resolveList(sourceConfig.featuredPieces, defaults.featuredPieces, 'spotlight'),
    updatedAt: sourceConfig.updatedAt || null,
  };
}

export function applyFeedConfigToProducts(products = [], feedConfig = null) {
  const baseList = Array.isArray(products) ? products.map((p) => ({ ...p })) : [];
  if (!feedConfig) return baseList;

  const resolved = resolveFeedPayload(feedConfig, baseList);
  const overrideSlots = [
    ...resolved.featuredCampaign.map((s) => s.product),
    ...resolved.featuredPieces.map((s) => s.product),
  ];

  const byId = new Map(baseList.map((p) => [String(p._id), p]));
  const promoted = [];
  const seenPromotedIds = new Set();

  overrideSlots.forEach((slotProd) => {
    const id = String(slotProd._id);
    if (seenPromotedIds.has(id)) return;
    seenPromotedIds.add(id);

    const existing = byId.get(id);
    const merged = existing
      ? {
          ...existing,
          name: slotProd.name,
          description: slotProd.description,
          images: slotProd.images,
          category: slotProd.category,
        }
      : slotProd;

    byId.set(id, merged);
    promoted.push(merged);
  });

  // Put promoted/customized products first only if feedConfig was explicitly customized by admin
  if (feedConfig.updatedAt) {
    const remaining = baseList
      .filter((p) => !seenPromotedIds.has(String(p._id)))
      .map((p) => byId.get(String(p._id)) || p);
    return [...promoted, ...remaining];
  }

  return baseList.map((p) => byId.get(String(p._id)) || p);
}

export { CAMPAIGN_CHAPTER_META };
