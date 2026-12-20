const CHAPTER_DEFINITIONS = [
  {
    id: 'plate-01',
    index: '01',
    season: 'Midnight Tailoring',
    layoutClass: 'is-wide-left',
    preferredCategory: 'fashion',
    preferredNames: [
      'Black Wool Long Coat for Men',
      'Charcoal Shirt & Black Trouser Formal Set for Men',
      'Charcoal Grey 3-Piece Coat Suit for Men',
      'Jet Black Halter Slit Bodycon Dress',
    ],
    fallbackPattern: /coat|wool|tailor|charcoal|formal|suit|black/i,
  },
  {
    id: 'plate-02',
    index: '02',
    season: 'Golden Hour Knitwear',
    layoutClass: 'is-tall-right',
    preferredCategory: 'fashion',
    preferredNames: [
      'Ivory Waffle Knit Henley for Men',
      'Sky Blue Knit & Floral Mermaid Skirt Set',
      'Cream Polo & Brown Trouser Old Money Set',
      'Maroon Mock Neck Pullover Sweater for Men',
    ],
    fallbackPattern: /knit|henley|sweater|polo|ivory|cream|merino/i,
  },
  {
    id: 'plate-03',
    index: '03',
    season: 'Sensory Rituals',
    layoutClass: 'is-still-left',
    preferredCategory: 'beauty',
    preferredNames: [
      'Milk Skin Soothing Toner (TIRTIR)',
      'Conseda Soft Amable Perfumed Shower Gel',
      'The Ordinary Hyaluronic + Niacinamide Duo Set',
      'Anua PDRN 100+ Hyaluron Glass Skin Combo Set',
    ],
    fallbackPattern: /toner|serum|shower|cream|hyaluronic|glow|milk/i,
  },
];

function pickProductForChapter(products, definition, usedIds) {
  if (!Array.isArray(products) || products.length === 0) return null;

  const normalize = (val) => String(val || '').trim().toLowerCase();

  // 1. Exact preferred name match from the Moises catalog (avoiding duplicates)
  for (const targetName of definition.preferredNames) {
    const targetLower = normalize(targetName);
    const exactMatch = products.find(
      (item) => normalize(item?.name) === targetLower && !usedIds.has(item?._id)
    );
    if (exactMatch) return exactMatch;
  }

  // 2. Category + keyword pattern match within Moises catalog
  const categoryPool = products.filter((p) => p?.category === definition.preferredCategory);
  const searchPool = categoryPool.length > 0 ? categoryPool : products;

  const patternMatch = searchPool.find(
    (item) =>
      !usedIds.has(item?._id) &&
      (definition.fallbackPattern.test(item?.name || '') ||
        definition.fallbackPattern.test(item?.description || ''))
  );
  if (patternMatch) return patternMatch;

  // 3. First unused product in matching category, then full catalog
  return (
    searchPool.find((item) => !usedIds.has(item?._id)) ||
    products.find((item) => !usedIds.has(item?._id)) ||
    searchPool[0] ||
    null
  );
}

/**
 * Resolves the Featured Campaign chapters strictly from live Moises catalog items
 * or Admin-customized Featured Campaign slots.
 */
export function resolveCampaignChapters(products = [], customSlots = []) {
  const validProducts = Array.isArray(products)
    ? products.filter((item) => item && item._id && item.name)
    : [];
  const usedIds = new Set();

  return CHAPTER_DEFINITIONS.map((def, idx) => {
    const customSlot = Array.isArray(customSlots) ? customSlots[idx] : null;
    if (customSlot && customSlot.name && (customSlot.imageUrl || customSlot.product)) {
      const slotProduct = customSlot.product || {
        _id: customSlot.sourceProductId || `campaign-${idx + 1}`,
        name: customSlot.name,
        description: customSlot.description || '',
        category: customSlot.category || def.preferredCategory,
        price: Number(customSlot.price || 2499),
        stock: Number(customSlot.stock ?? 12),
        images: customSlot.imageUrl ? [customSlot.imageUrl] : [],
      };
      if (slotProduct?._id) usedIds.add(slotProduct._id);

      const resolvedImage =
        customSlot.imageUrl ||
        (Array.isArray(slotProduct?.images) && slotProduct.images[0]) ||
        '';

      return {
        id: def.id,
        index: def.index,
        season: customSlot.chapterLabel || def.season,
        layoutClass: def.layoutClass,
        title: customSlot.name,
        caption: customSlot.description || slotProduct?.description || '',
        image: resolvedImage,
        alt: `${customSlot.name} — Moises ${customSlot.chapterLabel || def.season}`,
        product: {
          ...slotProduct,
          name: customSlot.name,
          description: customSlot.description || slotProduct?.description || '',
          images: resolvedImage ? [resolvedImage] : slotProduct?.images || [],
        },
      };
    }

    const matched = pickProductForChapter(validProducts, def, usedIds);
    if (matched?._id) {
      usedIds.add(matched._id);
    }

    const productImage =
      Array.isArray(matched?.images) && matched.images.length > 0 ? matched.images[0] : '';

    return {
      id: def.id,
      index: def.index,
      season: def.season,
      layoutClass: def.layoutClass,
      title: matched ? matched.name : '',
      caption: matched ? matched.description : '',
      image: productImage,
      alt: matched ? `${matched.name} — Moises ${def.season}` : def.season,
      product: matched,
    };
  });
}

export { CHAPTER_DEFINITIONS };
