import { extractProductMetadataTags } from './stylistCatalog.js';

const SEARCH_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'what',
  'which',
  'best',
  'good',
  'nice',
  'great',
  'pretty',
  'cute',
  'stylish',
  'trendy',
  'cool',
  'looking',
  'need',
  'want',
  'buy',
  'get',
  'show',
  'find',
  'suggest',
  'recommend',
  'please',
  'about',
  'some',
  'any',
  'something',
  'anything',
  'under',
  'below',
  'less',
  'than',
  'within',
  'budget',
  'above',
  'over',
  'more',
  'price',
  'priced',
  'cost',
  'rs',
  'inr',
  'rupees',
  'rupee',
  'in',
  'on',
  'to',
  'of',
  'a',
  'an',
  'is',
  'are',
  'be',
  'by',
  'wear',
  'me',
  'my',
]);

const SPELLING_NORMALIZATIONS = [
  [/\bt[\s-]?shirts?\b/g, 'tshirt'],
  [/\bco[\s-]?ords?\b/g, 'coord'],
  [/\bbody[\s-]?con\b/g, 'bodycon'],
  [/\bskin[\s-]?care\b/g, 'skincare'],
  [/\bsun[\s-]?screen\b/g, 'sunscreen'],
  [/\bfull[\s-]?sleeves?\b/g, 'full sleeve'],
  [/\boff[\s-]?shoulders?\b/g, 'off shoulder'],
  [/\bmock[\s-]?necks?\b/g, 'mock neck'],
  [/\bwide[\s-]?leg\b/g, 'wide leg'],
  [/\bmoisturis(er|ers|ing)\b/g, 'moisturiz$1'],
  [/\bjewellery\b/g, 'jewelry'],
  [/\bgrey\b/g, 'gray'],
  [/\bsari\b|\bsaris\b|\bsarees\b/g, 'saree'],
  [/\bkurtha\b|\bkurtis\b/g, 'kurti'],
  [/\bdresses\b/g, 'dress'],
];

const SYNONYM_MAP = {
  skincare: [
    'beauty',
    'toner',
    'serum',
    'cleanser',
    'moisturizer',
    'sunscreen',
    'cream',
    'essence',
    'hydrating',
    'glow',
    'facial',
  ],
  skin: ['beauty', 'skincare', 'toner', 'serum', 'cleanser', 'moisturizer', 'hydrating', 'glow'],
  face: ['beauty', 'skincare', 'serum', 'toner', 'cream', 'facial', 'sunscreen'],
  facial: ['beauty', 'serum', 'toner', 'cream', 'aha', 'bha'],
  cosmetic: ['beauty', 'skincare', 'serum', 'cream', 'lip'],
  makeup: ['beauty', 'lip', 'tint', 'gloss', 'serum'],
  hydrating: ['hyaluronic', 'toner', 'serum', 'cream', 'lotion', 'moisture', 'soothing'],
  moisture: ['hyaluronic', 'cream', 'lotion', 'toner', 'hydrating'],
  moisturizer: ['cream', 'lotion', 'hyaluronic', 'collagen', 'chamomile', 'jelly'],
  glow: ['beauty', 'brightening', 'hydrating', 'glass', 'radiance', 'vitamin', 'niacinamide', 'propolis'],
  brightening: ['vitamin', 'niacinamide', 'radiance', 'glow', 'serum', 'dark spot'],
  acne: ['effaclar', 'niacinamide', 'aha', 'bha', 'serum'],
  spf: ['sunscreen', 'sun', 'spf50', 'spf35', 'day cream'],
  sunscreen: ['sun', 'spf', 'spf50', 'spf35'],
  lotion: ['body lotion', 'cream', 'vaseline', 'oil'],
  body: ['lotion', 'shower', 'gel', 'oil'],
  fragrance: ['perfumed', 'shower gel'],
  perfume: ['perfumed', 'shower gel'],
  apparel: ['fashion', 'dress', 'saree', 'shirt', 'coat', 'knit', 'skirt', 'trouser', 'jacket', 'kurti'],
  clothes: ['fashion', 'dress', 'saree', 'shirt', 'coat', 'knit', 'skirt', 'trouser', 'kurti'],
  clothing: ['fashion', 'dress', 'saree', 'shirt', 'coat', 'knit', 'skirt', 'trouser', 'kurti'],
  outfit: ['fashion', 'dress', 'saree', 'set', 'coord', 'suit', 'kurti'],
  wear: ['fashion', 'dress', 'saree', 'suit', 'set'],
  women: ['dress', 'saree', 'skirt', 'kurti', 'gown', 'maxi', 'top', 'palazzo', 'women'],
  woman: ['dress', 'saree', 'skirt', 'kurti', 'gown', 'maxi', 'top', 'palazzo', 'women'],
  ladies: ['dress', 'saree', 'skirt', 'kurti', 'gown', 'maxi', 'top', 'women'],
  girl: ['dress', 'saree', 'skirt', 'kurti', 'gown', 'maxi', 'top'],
  men: ['men', 'menswear', 'shirt', 'henley', 'coat', 'trouser', 'blazer', 'tshirt', 'sweater'],
  man: ['men', 'menswear', 'shirt', 'henley', 'coat', 'trouser', 'blazer', 'tshirt', 'sweater'],
  boys: ['men', 'shirt', 'henley', 'tshirt', 'sweater', 'jacket', 'sweatshirt'],
  menswear: ['men', 'shirt', 'henley', 'coat', 'trouser', 'blazer', 'suit', 'tshirt'],
  tshirt: ['t-shirt', 'tshirt', 'tee', 'polo', 'crewneck', 'mock neck', 'sleeve'],
  tee: ['t-shirt', 'tshirt', 'tee', 'crewneck', 'polo'],
  shirt: ['shirt', 'polo', 'henley', 'tee', 'tshirt', 'top'],
  top: ['top', 'tshirt', 'tee', 'shirt', 'blouse', 'peplum', 'henley'],
  sweater: ['knit', 'cardigan', 'pullover', 'turtleneck', 'wool', 'sweatshirt'],
  winter: ['wool', 'coat', 'overcoat', 'sweater', 'pullover', 'hooded', 'shearling', 'velvet', 'turtleneck', 'sweatshirt', 'jacket'],
  warm: ['wool', 'coat', 'overcoat', 'sweater', 'sweatshirt', 'shearling', 'velvet'],
  summer: ['floral', 'chiffon', 'maxi', 'mini', 'cotton', 'ruffled', 'sun', 'spf', 'linen'],
  jacket: ['coat', 'blazer', 'outerwear', 'cape', 'overcoat', 'leather', 'biker', 'utility'],
  overcoat: ['coat', 'wool', 'outerwear', 'velvet'],
  pants: ['trouser', 'trousers', 'jeans', 'palazzo', 'wide leg'],
  trouser: ['pants', 'trousers', 'jeans', 'palazzo', 'wide leg'],
  ethnic: ['saree', 'kurti', 'kanjivaram', 'ajrakh', 'embroidered', 'zari', 'organza'],
  traditional: ['saree', 'kurti', 'kanjivaram', 'ajrakh', 'embroidered', 'zari'],
  party: ['party', 'sequin', 'shimmer', 'embellished', 'saree', 'gown', 'prom', 'glitter', 'evening', 'bodycon', 'cocktail'],
  wedding: ['saree', 'gown', 'kanjivaram', 'embroidered', 'sequin', 'tissue', 'groom', 'suit', 'shimmer'],
  festive: ['saree', 'kurti', 'shimmer', 'embellished', 'kanjivaram', 'organza', 'zari'],
  evening: ['evening', 'gown', 'sequin', 'bodycon', 'satin', 'glitter', 'party', 'velvet'],
  formal: ['formal', 'blazer', 'suit', 'coat', 'trouser', 'shirt', 'waistcoat', 'office'],
  office: ['formal', 'blazer', 'suit', 'shirt', 'trouser', 'polo', 'crewneck', 'kurti'],
  casual: ['tee', 'tshirt', 'henley', 'sweatshirt', 'crewneck', 'jeans', 'top', 'kurti'],
  date: ['dress', 'maxi', 'mini', 'bodycon', 'floral', 'satin', 'ruffled', 'gown'],
  coord: ['set', 'co-ord', 'combo', 'suit'],
  gray: ['grey', 'charcoal', 'slate', 'heather', 'silver'],
  grey: ['gray', 'charcoal', 'slate', 'heather', 'silver'],
  burgundy: ['maroon', 'wine'],
  maroon: ['burgundy', 'wine'],
  crimson: ['red', 'beetroot', 'maroon'],
  red: ['crimson', 'beetroot', 'wine', 'maroon'],
  hoodie: ['hooded', 'sweatshirt', 'pullover'],
  cosplay: ['cosplay', 'fantasy', 'combat', 'costume'],
};

export function normalizeSearchText(value) {
  let text = String(value || '')
    .toLowerCase()
    .replace(/[^\w\s₹-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of SPELLING_NORMALIZATIONS) {
    text = text.replace(pattern, replacement);
  }

  return text.replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
}

export function stemSearchToken(token) {
  const clean = normalizeSearchText(token);
  if (!clean || clean.length <= 3) return clean;
  if (clean.endsWith('ies') && clean.length > 4) {
    return `${clean.slice(0, -3)}y`;
  }
  if (clean.endsWith('sses')) {
    return clean.slice(0, -2);
  }
  if (clean.endsWith('es') && /(?:ch|sh|x|s|z|o)es$/.test(clean)) {
    return clean.slice(0, -2);
  }
  if (clean.endsWith('s') && !clean.endsWith('ss') && !clean.endsWith('us') && clean.length > 3) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function extractSearchIntent(rawQuery) {
  const original = String(rawQuery || '').toLowerCase();
  let maxPrice = null;
  let minPrice = null;

  const underMatch = original.match(
    /(?:under|below|less\s+than|max|within|budget|upto|up\s+to)\s*(?:rs\.?|inr|₹)?\s*(\d{2,6})/i
  );
  if (underMatch) {
    maxPrice = Number(underMatch[1]);
  }

  const aboveMatch = original.match(
    /(?:above|over|more\s+than|min)\s*(?:rs\.?|inr|₹)?\s*(\d{2,6})/i
  );
  if (aboveMatch) {
    minPrice = Number(aboveMatch[1]);
  }

  // Strip parsed budget phrases & pure numbers from keyword matching tokens
  const stripped = original
    .replace(/(?:under|below|less\s+than|max|within|budget|upto|up\s+to|above|over|more\s+than|min)\s*(?:rs\.?|inr|₹)?\s*\d{2,6}/gi, ' ')
    .replace(/₹\s*\d{2,6}/g, ' ');

  return {
    cleanedQuery: stripped,
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : null,
    minPrice: Number.isFinite(minPrice) && minPrice > 0 ? minPrice : null,
  };
}

export function tokenizeSearchQuery(query) {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  const rawTokens = normalized
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean);

  const meaningful = rawTokens.filter(
    (token) => !SEARCH_STOP_WORDS.has(token) && !/^\d+$/.test(token)
  );
  const tokensToUse = meaningful.length > 0 ? meaningful : rawTokens.filter((t) => !/^\d+$/.test(t));
  return Array.from(new Set(tokensToUse.map((t) => stemSearchToken(t)).filter(Boolean)));
}

function damerauEditDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function isFuzzyWordMatch(queryWord, targetWord) {
  if (!queryWord || !targetWord) return false;
  if (queryWord === targetWord) return true;
  if (queryWord.length >= 4 && targetWord.startsWith(queryWord)) return true;
  if (targetWord.length >= 4 && queryWord.startsWith(targetWord)) return true;

  const maxDist = queryWord.length >= 7 && targetWord.length >= 6 ? 2 : queryWord.length >= 4 && targetWord.length >= 4 ? 1 : 0;
  if (maxDist === 0) return false;

  // Require matching first letter OR 2-char prefix similarity for short words to prevent gibberish matches
  if (maxDist === 1 && queryWord[0] !== targetWord[0] && queryWord.slice(0, 2) !== targetWord.slice(0, 2)) {
    // Allow transposition at index 0-1 (e.g. "esrum" -> "serum")
    if (!(queryWord[0] === targetWord[1] && queryWord[1] === targetWord[0])) {
      return false;
    }
  }

  return damerauEditDistance(queryWord, targetWord) <= maxDist;
}

function buildSearchableProductRecord(product) {
  const nameNorm = normalizeSearchText(product?.name);
  const descNorm = normalizeSearchText(product?.description);
  const catNorm = normalizeSearchText(product?.category);
  const tags = extractProductMetadataTags(product);
  const tagText = normalizeSearchText(tags.join(' '));
  const combined = `${nameNorm} ${catNorm} ${tagText} ${descNorm}`.trim();
  const wordList = Array.from(
    new Set(combined.split(' ').map((w) => stemSearchToken(w)).filter(Boolean))
  );
  const wordStems = new Set(wordList);
  const nameWordSet = new Set(nameNorm.split(' ').map((w) => stemSearchToken(w)).filter(Boolean));
  return {
    product,
    nameNorm,
    descNorm,
    catNorm,
    tagText,
    combined,
    wordList,
    wordStems,
    nameWordSet,
  };
}

function tokenMatchesRecord(stem, record) {
  const candidates = [stem, ...(SYNONYM_MAP[stem] || [])];
  return candidates.some((candidate) => {
    const candidateStem = stemSearchToken(candidate);
    if (record.wordStems.has(candidateStem)) return true;
    if (candidate.length >= 3 && record.combined.includes(candidate)) return true;
    if (candidateStem.length >= 3 && record.combined.includes(candidateStem)) return true;
    if (candidate === stem && candidateStem.length >= 4) {
      return record.wordList.some((w) => isFuzzyWordMatch(candidateStem, w));
    }
    return false;
  });
}

function computeProductRelevance(record, fullQueryNorm, queryStems, matchedCount) {
  let score = matchedCount * 22;

  if (fullQueryNorm) {
    if (record.nameNorm === fullQueryNorm) score += 120;
    else if (record.nameNorm.includes(fullQueryNorm)) score += 55;
    else if (record.descNorm.includes(fullQueryNorm)) score += 20;
  }

  for (const stem of queryStems) {
    if (record.nameWordSet.has(stem)) score += 20;
    else if (record.nameNorm.includes(stem)) score += 15;

    if (record.catNorm.includes(stem)) score += 10;
    if (record.tagText.includes(stem)) score += 8;
    if (record.descNorm.includes(stem)) score += 5;

    // Gentle disambiguation: if user asked specifically for women/ladies, avoid boosting "for men" items above women items
    if ((stem === 'women' || stem === 'woman' || stem === 'ladies') && record.nameNorm.includes('for men')) {
      score -= 18;
    }
    if ((stem === 'men' || stem === 'man' || stem === 'menswear') && (record.nameNorm.includes('saree') || record.nameNorm.includes('kurti') || record.nameNorm.includes('gown'))) {
      score -= 18;
    }

    const synonyms = SYNONYM_MAP[stem] || [];
    for (const syn of synonyms) {
      const synNorm = normalizeSearchText(syn);
      if (record.nameNorm.includes(synNorm)) {
        score += 10;
        break;
      }
      if (record.catNorm.includes(synNorm)) {
        score += 7;
        break;
      }
      if (record.tagText.includes(synNorm)) {
        score += 6;
        break;
      }
    }
  }

  if (Number(record.product?.stock || 0) > 0) score += 2;
  if (Number(record.product?.ratings || 0) > 0) {
    score += Math.min(2, Number(record.product.ratings) * 0.35);
  }

  return score;
}

export function searchCatalogProducts(products = [], { keyword = '', category = '' } = {}) {
  const safeProducts = Array.isArray(products) ? products : [];
  const catFilter = normalizeSearchText(category);
  const intent = extractSearchIntent(keyword);
  const fullQueryNorm = normalizeSearchText(intent.cleanedQuery);
  const queryStems = tokenizeSearchQuery(intent.cleanedQuery);

  let candidatePool = catFilter
    ? safeProducts.filter((p) => normalizeSearchText(p?.category) === catFilter)
    : safeProducts;

  if (intent.maxPrice !== null) {
    candidatePool = candidatePool.filter((p) => Number(p?.price || 0) <= intent.maxPrice);
  }
  if (intent.minPrice !== null) {
    candidatePool = candidatePool.filter((p) => Number(p?.price || 0) >= intent.minPrice);
  }

  if (!fullQueryNorm || queryStems.length === 0) {
    return candidatePool;
  }

  const records = candidatePool.map(buildSearchableProductRecord);
  const strictMatched = [];

  for (const record of records) {
    const matchedTokens = queryStems.filter((stem) => tokenMatchesRecord(stem, record));
    if (matchedTokens.length === queryStems.length) {
      strictMatched.push({
        product: record.product,
        score: computeProductRelevance(record, fullQueryNorm, queryStems, matchedTokens.length),
      });
    }
  }

  if (strictMatched.length > 0) {
    strictMatched.sort((a, b) => b.score - a.score);
    return strictMatched.map((item) => item.product);
  }

  // Common-sense partial overlap fallback for descriptive multi-word searches (3+ meaningful tokens)
  // while ensuring unrecognized single/double gibberish tokens stay at 0 matches.
  if (queryStems.length >= 3) {
    const minRequired = Math.ceil(queryStems.length * 0.65);
    const partialMatched = [];

    for (const record of records) {
      const matchedTokens = queryStems.filter((stem) => tokenMatchesRecord(stem, record));
      if (matchedTokens.length >= minRequired) {
        partialMatched.push({
          product: record.product,
          score: computeProductRelevance(record, fullQueryNorm, queryStems, matchedTokens.length),
        });
      }
    }

    if (partialMatched.length > 0) {
      partialMatched.sort((a, b) => b.score - a.score);
      return partialMatched.map((item) => item.product);
    }
  }

  return [];
}
