const COLOR_KEYWORDS = [
  'ivory',
  'white',
  'black',
  'maroon',
  'burgundy',
  'blush',
  'pink',
  'blue',
  'sky blue',
  'powder blue',
  'navy',
  'olive',
  'green',
  'emerald',
  'bronze',
  'gold',
  'silver',
  'beige',
  'cream',
  'brown',
  'tan',
  'red',
  'crimson',
  'coral',
  'lavender',
  'purple',
  'grey',
  'gray',
  'charcoal',
  'yellow',
  'mustard',
  'peach',
  'monochrome',
];

const ATTRIBUTE_KEYWORDS = [
  'saree',
  'dress',
  'maxi',
  'bodycon',
  'knit',
  'skirt',
  'co-ord',
  'cape',
  'jacket',
  'coat',
  'wool',
  'blazer',
  'shirt',
  'turtleneck',
  'trouser',
  'pants',
  'denim',
  'hoodie',
  'kurti',
  'lehenga',
  'gown',
  'top',
  'floral',
  'sequin',
  'tissue',
  'embellished',
  'draped',
  'henley',
  'toner',
  'serum',
  'cleanser',
  'moisturizer',
  'sunscreen',
  'cream',
  'mask',
  'lip',
  'gloss',
  'tint',
  'oil',
  'essence',
  'mist',
  'skincare',
  'vitamin',
  'hydrating',
  'brightening',
  'soothing',
  'evening',
  'party',
  'summer',
  'winter',
  'office',
  'casual',
  'streetwear',
  'minimalist',
  'romantic',
  'date',
  'festive',
  'wedding',
];

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'what',
  'best',
  'look',
  'looks',
  'need',
  'want',
  'show',
  'find',
  'suggest',
  'recommend',
  'please',
  'about',
  'some',
  'very',
  'more',
  'into',
  'your',
  'have',
  'wear',
  'can',
  'you',
  'help',
  'style',
  'me',
  'a',
  'an',
  'in',
  'on',
  'to',
  'of',
  'is',
  'are',
]);

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\w\s₹-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractProductMetadataTags(product) {
  const haystack = normalizeText(`${product?.name || ''} ${product?.description || ''} ${product?.category || ''}`);
  const tags = new Set();

  if (product?.category) {
    tags.add(String(product.category).toLowerCase());
  }

  for (const color of COLOR_KEYWORDS) {
    if (haystack.includes(color)) {
      tags.add(color);
    }
  }

  for (const attr of ATTRIBUTE_KEYWORDS) {
    if (haystack.includes(attr)) {
      tags.add(attr);
    }
  }

  const price = Number(product?.price || 0);
  if (price > 0 && price <= 1200) tags.add('budget-friendly');
  else if (price > 1200 && price <= 2800) tags.add('mid-range');
  else if (price > 2800) tags.add('statement-luxury');

  return Array.from(tags);
}

export function formatStockLabel(stock) {
  const count = Number(stock ?? 0);
  if (count <= 0) return 'Out of Stock';
  if (count <= 5) return `Low Stock (${count} left)`;
  return `In Stock (${count})`;
}

export function extractQueryTerms(query) {
  const normalized = normalizeText(query);
  if (!normalized) return [];
  return Array.from(
    new Set(
      normalized
        .split(' ')
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
    )
  );
}

export function extractBudgetConstraint(query) {
  const text = String(query || '').toLowerCase();
  const underMatch = text.match(/(?:under|below|less than|max|within|budget)\s*(?:rs\.?|inr|₹)?\s*(\d{3,6})/i);
  if (underMatch) {
    return { maxPrice: Number(underMatch[1]) };
  }
  const aboveMatch = text.match(/(?:over|above|more than)\s*(?:rs\.?|inr|₹)?\s*(\d{3,6})/i);
  if (aboveMatch) {
    return { minPrice: Number(aboveMatch[1]) };
  }
  return {};
}

export function scoreCatalogProduct(product, query, extraContext = '') {
  const terms = extractQueryTerms(`${query || ''} ${extraContext || ''}`);
  const budget = extractBudgetConstraint(query);
  const nameNorm = normalizeText(product?.name);
  const descNorm = normalizeText(product?.description);
  const catNorm = normalizeText(product?.category);
  const tags = extractProductMetadataTags(product);
  const tagText = tags.join(' ');

  let score = 0;

  for (const term of terms) {
    if (catNorm === term || catNorm.includes(term)) score += 6;
    if (nameNorm.includes(term)) score += 9;
    if (tagText.includes(term)) score += 5;
    if (descNorm.includes(term)) score += 3;
  }

  // Semantic boosts for common shopper intents
  const fullQuery = normalizeText(`${query || ''} ${extraContext || ''}`);
  if (
    (fullQuery.includes('skincare') ||
      fullQuery.includes('skin') ||
      fullQuery.includes('glow') ||
      fullQuery.includes('beauty') ||
      fullQuery.includes('routine')) &&
    catNorm === 'beauty'
  ) {
    score += 10;
  }
  if (
    (fullQuery.includes('outfit') ||
      fullQuery.includes('dress') ||
      fullQuery.includes('saree') ||
      fullQuery.includes('streetwear') ||
      fullQuery.includes('office') ||
      fullQuery.includes('date') ||
      fullQuery.includes('wedding') ||
      fullQuery.includes('fashion')) &&
    catNorm === 'fashion'
  ) {
    score += 8;
  }

  const price = Number(product?.price || 0);
  if (budget.maxPrice && price <= budget.maxPrice) score += 6;
  if (budget.maxPrice && price > budget.maxPrice) score -= 8;
  if (budget.minPrice && price >= budget.minPrice) score += 4;

  if (Number(product?.stock || 0) > 0) score += 2;
  else score -= 4;

  if (Number(product?.ratings || 0) > 0) {
    score += Math.min(2, Number(product.ratings) * 0.4);
  }

  return score;
}

export function buildCatalogContext(products = [], query = '', historyText = '') {
  const safeProducts = Array.isArray(products) ? products : [];

  const scored = safeProducts
    .map((product) => ({
      product,
      tags: extractProductMetadataTags(product),
      score: scoreCatalogProduct(product, query, historyText),
    }))
    .sort((a, b) => b.score - a.score || Number(b.product.stock || 0) - Number(a.product.stock || 0));

  const detailedTop = scored.slice(0, 18).map(({ product, tags }) => ({
    _id: String(product._id),
    name: product.name,
    category: product.category,
    price: Number(product.price || 0),
    stock: Number(product.stock ?? 0),
    availability: formatStockLabel(product.stock),
    ratings: Number(product.ratings || 0),
    tags: tags.slice(0, 8),
    description: String(product.description || '').slice(0, 160),
  }));

  const fullIndex = safeProducts.map((product) => {
    return `${String(product._id)} | ${product.name} | ${product.category} | ₹${Number(
      product.price || 0
    )} | stock:${Number(product.stock ?? 0)}`;
  });

  return {
    totalCatalogCount: safeProducts.length,
    topMatchedDetails: detailedTop,
    fullCatalogIndex: fullIndex,
  };
}

export function resolveSuggestedProducts(suggestedIds = [], catalogProducts = [], maxItems = 4) {
  if (!Array.isArray(suggestedIds) || suggestedIds.length === 0) return [];
  const byId = new Map((catalogProducts || []).map((p) => [String(p._id), p]));
  const seen = new Set();
  const resolved = [];

  for (const rawId of suggestedIds) {
    const id = String(rawId || '').trim();
    if (!id || seen.has(id)) continue;
    const match = byId.get(id);
    if (match) {
      seen.add(id);
      resolved.push(match);
      if (resolved.length >= maxItems) break;
    }
  }

  return resolved;
}
