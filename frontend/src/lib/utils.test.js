import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPageSequence, computePaginationTrackScrollLeft } from './pagination.js';
import {
  selectCuratedShowcaseItems,
  getCatalogViewportConfig,
  computeSmartGridPlacement,
} from './catalogLayout.js';
import { shouldUseWebGL, getGalleryMotionConfig } from './animationEngine.js';
import {
  parseNameParts,
  validateProfileForm,
  validateAddressForm,
  validateCardForm,
  validatePasswordForm,
} from './accountValidation.js';
import {
  INFINITY_FLIGHT_DURATION_MS,
  evaluateInfinityFlightFrame,
  buildInfinityTrackSvgPath,
} from './stylistMotion.js';
import {
  createToastStore,
  deriveToastEyebrow,
} from './notify.js';
import {
  parseStylistBlocks,
  parseInlineTokens,
  formatIndianRupee,
} from './stylistFormatting.js';
import {
  extractProductMetadataTags,
  extractBudgetConstraint,
  buildCatalogContext,
  resolveSuggestedProducts,
} from '../../../backend/utils/stylistCatalog.js';
import {
  STYLIST_MODELS,
  parseCooldownMs,
  isFallbackEligibleError,
  isRateLimitError,
  markModelCooldown,
  selectAvailableModels,
  shouldRetryTransientError,
} from '../../../backend/utils/stylistPolicy.js';
import { resolveCampaignChapters } from './campaignMatching.js';
import {
  cmToInches,
  inchesToCm,
  kgToLbs,
  lbsToKg,
  recommendApparelFit,
  recommendBeautySize,
} from './fitFinder.js';
import {
  searchCatalogProducts,
  stemSearchToken,
} from '../../../backend/utils/productSearch.js';
import {
  truncateMiddle,
  formatShortCode,
  buildWishlistShareUrl,
} from './textFormat.js';

test('buildPageSequence returns sequential unique-key page descriptors', () => {
  const items = buildPageSequence(9);
  assert.equal(items.length, 9);
  assert.deepEqual(
    items.map((i) => i.page),
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
  );
  assert.equal(new Set(items.map((i) => i.key)).size, 9);
});

test('computePaginationTrackScrollLeft scrolls right when page 6 overflows 5-button window', () => {
  // 5 buttons @ 36px + 4 gaps @ 6px = 204px window; page 6 starts at 5 * 42 = 210px, width 36px
  const nextLeft = computePaginationTrackScrollLeft({
    itemLeft: 210,
    itemWidth: 36,
    trackScrollLeft: 0,
    trackClientWidth: 204,
    padding: 4,
  });
  assert.equal(nextLeft, 46);
});

test('computePaginationTrackScrollLeft keeps scroll position when target page is already visible', () => {
  const nextLeft = computePaginationTrackScrollLeft({
    itemLeft: 84,
    itemWidth: 36,
    trackScrollLeft: 0,
    trackClientWidth: 204,
    padding: 4,
  });
  assert.equal(nextLeft, 0);
});

test('selectCuratedShowcaseItems picks 5 on desktop and 6 on phone across All, Fashion, and Beauty', () => {
  const fashionProducts = Array.from({ length: 8 }, (_, idx) => ({
    _id: `f-${idx}`,
    category: 'fashion',
  }));
  const beautyProducts = Array.from({ length: 8 }, (_, idx) => ({
    _id: `b-${idx}`,
    category: 'beauty',
  }));
  const allProducts = [...fashionProducts, ...beautyProducts];

  assert.equal(
    selectCuratedShowcaseItems({ allProducts, fashionProducts, beautyProducts, tab: 'all', count: 5 }).length,
    5
  );
  assert.equal(
    selectCuratedShowcaseItems({ allProducts, fashionProducts, beautyProducts, tab: 'beauty', count: 5 }).length,
    5
  );
  assert.equal(
    selectCuratedShowcaseItems({ allProducts, fashionProducts, beautyProducts, tab: 'all', count: 6 }).length,
    6
  );
  assert.equal(
    selectCuratedShowcaseItems({ allProducts, fashionProducts, beautyProducts, tab: 'fashion', count: 6 }).length,
    6
  );
  assert.equal(
    selectCuratedShowcaseItems({ allProducts, fashionProducts, beautyProducts, tab: 'beauty', count: 6 }).length,
    6
  );
});

test('getCatalogViewportConfig keeps mobile untouched and aligns larger screens to full rows', () => {
  assert.deepEqual(getCatalogViewportConfig({ width: 360, viewDensity: '4col' }), {
    isLargerScreen: false,
    columns: 2,
    pageSize: 12,
  });
  assert.deepEqual(getCatalogViewportConfig({ width: 1440, viewDensity: '4col' }), {
    isLargerScreen: true,
    columns: 5,
    pageSize: 15,
  });
  assert.deepEqual(getCatalogViewportConfig({ width: 1200, viewDensity: '4col' }), {
    isLargerScreen: true,
    columns: 4,
    pageSize: 12,
  });
  assert.deepEqual(getCatalogViewportConfig({ width: 1440, viewDensity: '3col' }), {
    isLargerScreen: true,
    columns: 3,
    pageSize: 12,
  });
  assert.deepEqual(getCatalogViewportConfig({ width: 1440, viewDensity: 'list' }), {
    isLargerScreen: true,
    columns: 2,
    pageSize: 12,
  });
});

test('computeSmartGridPlacement fills every trailing row on 60-track grid with zero gaps', () => {
  // 7 items on a 5-col grid => row 1 has 5 cards (span 12), row 2 has 2 cards (span 30 each = 60)
  const sevenInFive = computeSmartGridPlacement(7, 5);
  assert.deepEqual(
    sevenInFive.map((x) => x.colSpan),
    [12, 12, 12, 12, 12, 30, 30]
  );
  assert.equal(sevenInFive[5].isWideRow, true);

  // 8 items on a 5-col grid => row 1 has 5 cards (span 12), row 2 has 3 cards (span 20 each = 60)
  const eightInFive = computeSmartGridPlacement(8, 5);
  assert.deepEqual(
    eightInFive.map((x) => x.colSpan),
    [12, 12, 12, 12, 12, 20, 20, 20]
  );
  assert.equal(eightInFive[5].isWideRow, false);

  // 6 items on a 5-col grid => final single item spans full 60 tracks in horizontal wide row
  const sixInFive = computeSmartGridPlacement(6, 5);
  assert.equal(sixInFive[5].colSpan, 60);
  assert.equal(sixInFive[5].isWideRow, true);
});

test('shouldUseWebGL disables WebGL on mobile, reduced motion, low-spec devices, or second active context', () => {
  assert.equal(shouldUseWebGL({ width: 1440, cores: 8, memory: 8, hasWebGL: true }), true);
  assert.equal(shouldUseWebGL({ width: 390, cores: 8, memory: 8, hasWebGL: true }), false);
  assert.equal(shouldUseWebGL({ reducedMotion: true, width: 1440, hasWebGL: true }), false);
  assert.equal(shouldUseWebGL({ saveData: true, width: 1440, hasWebGL: true }), false);
  assert.equal(shouldUseWebGL({ cores: 2, width: 1440, hasWebGL: true }), false);
  assert.equal(shouldUseWebGL({ activeContexts: 1, width: 1440, hasWebGL: true }), false);
});

test('getGalleryMotionConfig applies strictly +10% speed on mobile (<768px) and keeps >=768px unchanged', () => {
  const mobile = getGalleryMotionConfig(390);
  assert.equal(mobile.isMobile, true);
  assert.equal(mobile.speedMultiplier, 1.1);
  assert.equal(mobile.baseAmbient, 0.528);

  const tablet = getGalleryMotionConfig(768);
  assert.equal(tablet.isMobile, false);
  assert.equal(tablet.speedMultiplier, 1);
  assert.equal(tablet.baseAmbient, 0.48);

  const desktop = getGalleryMotionConfig(1440);
  assert.equal(desktop.isMobile, false);
  assert.equal(desktop.speedMultiplier, 1);
  assert.equal(desktop.baseAmbient, 0.48);
});

test('accountValidation helpers split full names and validate profile, address, card, and password forms', () => {
  assert.deepEqual(parseNameParts('  Aarav   Mehta Singh '), {
    firstName: 'Aarav',
    lastName: 'Mehta Singh',
  });

  assert.equal(
    validateProfileForm({
      firstName: 'Aarav',
      lastName: 'Mehta',
      email: 'aarav@example.com',
      phone: '+91 9876543210',
    }).valid,
    true
  );
  assert.equal(
    validateProfileForm({
      firstName: '',
      lastName: 'Mehta',
      email: 'bad-email',
      phone: '123',
    }).valid,
    false
  );

  assert.equal(
    validateAddressForm({
      firstName: 'Aarav',
      lastName: 'Mehta',
      streetAddress: '24 MG Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      zipCode: '560038',
      phone: '9876543210',
    }).valid,
    true
  );
  assert.equal(
    validateAddressForm({
      firstName: 'Aarav',
      lastName: 'Mehta',
      streetAddress: '24 MG',
      city: 'Bengaluru',
      state: 'Karnataka',
      zipCode: '5600',
      phone: '9876543210',
    }).valid,
    false
  );

  assert.equal(
    validateCardForm(
      {
        nameOnCard: 'Aarav Mehta',
        cardNumber: '4111111111111111',
        expiryDate: '12/30',
        cvv: '123',
      },
      0
    ).valid,
    true
  );
  assert.equal(
    validateCardForm(
      {
        nameOnCard: 'Aarav Mehta',
        cardNumber: '4111111111111111',
        expiryDate: '12/30',
        cvv: '123',
      },
      2
    ).valid,
    false
  );

  assert.equal(
    validatePasswordForm({
      currentPassword: 'oldpassword',
      newPassword: 'newpassword1',
      confirmPassword: 'newpassword1',
    }).valid,
    true
  );
  assert.equal(
    validatePasswordForm({
      currentPassword: 'samepassword',
      newPassword: 'samepassword',
      confirmPassword: 'mismatch',
    }).valid,
    false
  );
});

test('stylistMotion traces a wide smooth infinity (figure-8) path and returns cleanly to rest', () => {
  assert.ok(INFINITY_FLIGHT_DURATION_MS >= 2000);
  const start = evaluateInfinityFlightFrame(0);
  const end = evaluateInfinityFlightFrame(1);
  assert.deepEqual(start, { x: 0, y: 0, rotateDeg: 0, scale: 1, trailOpacity: 0 });
  assert.deepEqual(end, { x: 0, y: 0, rotateDeg: 0, scale: 1, trailOpacity: 0 });

  const rightLobe = evaluateInfinityFlightFrame(0.32);
  const leftLobe = evaluateInfinityFlightFrame(0.68);
  assert.ok(rightLobe.x > 16, `expected positive X in right lobe, got ${rightLobe.x}`);
  assert.ok(leftLobe.x < -16, `expected negative X in left lobe, got ${leftLobe.x}`);
  assert.ok(rightLobe.trailOpacity > 0.4);

  const reduced = evaluateInfinityFlightFrame(0.4, { reducedMotion: true });
  assert.deepEqual(reduced, { x: 0, y: 0, rotateDeg: 0, scale: 1, trailOpacity: 0 });

  const svgPath = buildInfinityTrackSvgPath({ cx: 58, cy: 30, radiusX: 38, radiusY: 16 });
  assert.ok(svgPath.startsWith('M') && svgPath.endsWith('Z'));
});

test('notify store derives Moises eyebrows, enforces max stack cap, deduplicates, and exits cleanly', () => {
  assert.equal(deriveToastEyebrow('success', 'Velvet Dress added to your bag.'), 'Shopping Bag');
  assert.equal(deriveToastEyebrow('info', 'Saved to wishlist'), 'Wishlist');
  assert.equal(deriveToastEyebrow('error', 'Server unreachable'), 'Attention');

  const store = createToastStore({ maxVisible: 3, exitMs: 0 });
  const id1 = store.push('Item 1 added to bag', { tone: 'success', duration: 0 });
  const dupId = store.push('Item 1 added to bag', { tone: 'success', duration: 0 });
  assert.equal(id1, dupId);
  assert.equal(store.getSnapshot().length, 1);

  store.push('Second update', { tone: 'info', duration: 0 });
  store.push('Third update', { tone: 'warning', duration: 0 });
  store.push('Fourth update', { tone: 'error', duration: 0 });
  assert.equal(store.getSnapshot().length, 3);
  assert.equal(store.getSnapshot()[0].message, 'Fourth update');

  store.dismiss(store.getSnapshot()[0].id);
  assert.equal(store.getSnapshot().length, 2);
  store.clearAll();
  assert.equal(store.getSnapshot().length, 0);
});

test('stylistFormatting parses bold, italic, headings, and lists without leaving raw asterisks', () => {
  const inline = parseInlineTokens('Pair **Sky Blue Knit** with *subtle ivory tailoring*.');
  assert.deepEqual(inline, [
    { type: 'text', value: 'Pair ' },
    { type: 'bold', value: 'Sky Blue Knit' },
    { type: 'text', value: ' with ' },
    { type: 'italic', value: 'subtle ivory tailoring' },
    { type: 'text', value: '.' },
  ]);

  const blocks = parseStylistBlocks(
    '### Curated Evening Picks\n\n- **Ivory Saree** for timeless drape\n- *Milk Skin Toner* for luminous prep\n\n*What occasion are we styling?*'
  );
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'ul');
  assert.equal(blocks[1].items.length, 2);
  assert.equal(blocks[2].type, 'paragraph');
  assert.equal(formatIndianRupee(2500), '₹2,500');
});

test('stylistCatalog scores metadata matches, extracts budgets, and resolves exact IDs', () => {
  const sampleCatalog = [
    {
      _id: '10',
      name: 'Black Wool Long Coat for Men',
      category: 'fashion',
      price: 4200,
      stock: 14,
      description: 'A timeless heavy wool overcoat for a minimalist winter aesthetic.',
    },
    {
      _id: '2',
      name: 'Milk Skin Soothing Toner (TIRTIR)',
      category: 'beauty',
      price: 999,
      stock: 34,
      description: 'A deeply hydrating toner that soothes skin for a glowing glass-like finish.',
    },
    {
      _id: '5',
      name: 'Ivory Embellished Party Wear Saree',
      category: 'fashion',
      price: 2999,
      stock: 5,
      description: 'A premium ivory saree adorned with delicate embellishments for evening events.',
    },
  ];

  const tonerTags = extractProductMetadataTags(sampleCatalog[1]);
  assert.ok(tonerTags.includes('beauty') && tonerTags.includes('toner'));
  assert.deepEqual(extractBudgetConstraint('glowing skincare toner under ₹1200'), { maxPrice: 1200 });

  const ctx = buildCatalogContext(sampleCatalog, 'hydrating skincare toner under 1200');
  assert.equal(ctx.totalCatalogCount, 3);
  assert.equal(ctx.fullCatalogIndex.length, 3);
  assert.equal(ctx.topMatchedDetails[0]._id, '2');

  const resolved = resolveSuggestedProducts(['5', '2', '5', 'missing-id'], sampleCatalog, 4);
  assert.deepEqual(
    resolved.map((p) => p._id),
    ['5', '2']
  );
});

test('stylistPolicy parses retry cooldowns, detects fallback errors, and skips cooled-down models', () => {
  assert.equal(STYLIST_MODELS[0].model, 'gemini-3.5-flash-lite');

  // Parses long retry string like 19h58m55s and caps at 60 minutes (3,600,000 ms)
  assert.equal(
    parseCooldownMs({
      message: '429 Rate limit exceeded (limit: 20 requests per day). Please retry in 19h58m55s',
    }),
    60 * 60 * 1000
  );
  // Bounds short durations up to 60s minimum and falls back to 10m default when unparseable
  assert.equal(parseCooldownMs({ message: 'Please retry in 12s' }), 60 * 1000);
  assert.equal(parseCooldownMs({ message: 'Quota exceeded' }), 10 * 60 * 1000);

  // Fallback eligibility
  assert.equal(isFallbackEligibleError({ status: 401, message: 'Unauthorized' }), false);
  assert.equal(isFallbackEligibleError({ status: 403, message: 'Forbidden' }), false);
  assert.equal(isFallbackEligibleError({ status: 400, message: 'Bad request' }), false);
  assert.equal(isFallbackEligibleError({ status: 429, message: 'Rate limit exceeded' }), true);
  assert.equal(isFallbackEligibleError({ status: 502, message: 'Bad gateway' }), true);
  assert.equal(isFallbackEligibleError({ message: 'Request timed out' }), true);

  assert.equal(isRateLimitError({ status: 429, message: 'Too many requests' }), true);
  assert.equal(isRateLimitError({ status: 500, message: 'Internal error' }), false);

  // Cooldown tracking and selection
  const now = 1_000_000;
  const cooldownMap = new Map();
  // Non-rate-limit errors must not mark cooldown
  assert.equal(markModelCooldown(cooldownMap, 'gemini-4-hydrogen', { status: 500, message: 'Oops' }, now), 0);
  assert.equal(cooldownMap.size, 0);

  // Rate limit error marks cooldown and excludes model until expiry
  const until = markModelCooldown(
    cooldownMap,
    'gemini-3.5-flash-lite',
    { status: 429, message: 'Please retry in 5m0s' },
    now
  );
  assert.equal(until, now + 5 * 60 * 1000);

  const selectedDuringCooldown = selectAvailableModels(STYLIST_MODELS, cooldownMap, now + 60_000);
  assert.deepEqual(
    selectedDuringCooldown.map((m) => m.model),
    ['gemini-4-hydrogen']
  );

  // Once cooldown expires, both models are available again
  const selectedAfterCooldown = selectAvailableModels(STYLIST_MODELS, cooldownMap, now + 6 * 60_000);
  assert.deepEqual(
    selectedAfterCooldown.map((m) => m.model),
    ['gemini-3.5-flash-lite', 'gemini-4-hydrogen']
  );

  // If all models are in cooldown, returns sorted by soonest expiry
  cooldownMap.set('gemini-4-hydrogen', now + 2 * 60_000);
  const allCooled = selectAvailableModels(STYLIST_MODELS, cooldownMap, now + 30_000);
  assert.deepEqual(
    allCooled.map((m) => m.model),
    ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']
  );

  // Transient 502 retries once on first attempt, never retries 429 or 403 or final attempt
  assert.equal(shouldRetryTransientError({ status: 502, message: 'Bad gateway' }, 0, 2), true);
  assert.equal(shouldRetryTransientError({ status: 502, message: 'Bad gateway' }, 1, 2), false);
  assert.equal(shouldRetryTransientError({ status: 429, message: 'Rate limit' }, 0, 2), false);
  assert.equal(shouldRetryTransientError({ status: 403, message: 'Forbidden' }, 0, 2), false);
});

test('resolveCampaignChapters binds Midnight Tailoring, Golden Hour Knitwear, and Sensory Rituals strictly to Moises products', () => {
  const sampleProducts = [
    {
      _id: '11',
      name: 'Black Wool Long Coat for Men',
      description: 'Heavy wool overcoat.',
      category: 'fashion',
      price: 4200,
      stock: 14,
      images: ['https://example.com/coat.jpg'],
    },
    {
      _id: '27',
      name: 'Ivory Waffle Knit Henley for Men',
      description: 'Textured waffle knit henley.',
      category: 'fashion',
      price: 1100,
      stock: 35,
      images: ['https://example.com/henley.jpg'],
    },
    {
      _id: '2',
      name: 'Milk Skin Soothing Toner (TIRTIR)',
      description: 'Hydrating toner for glowing glass skin.',
      category: 'beauty',
      price: 999,
      stock: 34,
      images: ['https://example.com/toner.jpg'],
    },
  ];

  const resolved = resolveCampaignChapters(sampleProducts);
  assert.equal(resolved.length, 3);
  assert.equal(resolved[0].season, 'Midnight Tailoring');
  assert.equal(resolved[0].title, 'Black Wool Long Coat for Men');
  assert.equal(resolved[0].image, 'https://example.com/coat.jpg');
  assert.equal(resolved[1].season, 'Golden Hour Knitwear');
  assert.equal(resolved[1].title, 'Ivory Waffle Knit Henley for Men');
  assert.equal(resolved[2].season, 'Sensory Rituals');
  assert.equal(resolved[2].title, 'Milk Skin Soothing Toner (TIRTIR)');
  assert.equal(new Set(resolved.map((c) => c.product._id)).size, 3);
});

test('fitFinder converts units accurately and recommends apparel and beauty sizes from measurements', () => {
  assert.ok(Math.abs(inchesToCm(cmToInches(170)) - 170) < 0.3);
  assert.ok(Math.abs(lbsToKg(kgToLbs(65)) - 65) < 0.6);

  const smallFit = recommendApparelFit({
    heightCm: 162,
    weightKg: 52,
    chestCm: 87,
    waistCm: 71,
    fitPreference: 'true',
    garmentType: 'dress',
  });
  assert.equal(smallFit.recommendedSize, 'S');

  const relaxedOuterwear = recommendApparelFit({
    heightCm: 175,
    weightKg: 72,
    chestCm: 97,
    waistCm: 82,
    fitPreference: 'relaxed',
    garmentType: 'outerwear',
  });
  assert.equal(relaxedOuterwear.recommendedSize, 'L');

  const dryBeauty = recommendBeautySize({
    skinType: 'dry',
    frequency: 'twice',
    horizon: 'standard',
    climate: 'dry',
  });
  assert.equal(dryBeauty.volumeRange, '100–200 ml');

  const travelBeauty = recommendBeautySize({
    skinType: 'sensitive',
    frequency: 'daily',
    horizon: 'travel',
    climate: 'humid',
  });
  assert.equal(travelBeauty.volumeRange, '15–30 ml');
});

test('searchCatalogProducts matches multi-word queries, plurals, synonyms, and returns zero on gibberish', () => {
  const sampleCatalog = [
    {
      _id: 'p1',
      name: 'Floral Chiffon Maxi Dress',
      category: 'fashion',
      price: 2490,
      stock: 10,
      ratings: 4.8,
      description: 'Breezy garden-inspired floral maxi dress crafted from airy chiffon.',
    },
    {
      _id: 'p2',
      name: 'Milk Skin Soothing Toner (TIRTIR)',
      category: 'beauty',
      price: 999,
      stock: 34,
      ratings: 4.9,
      description: 'A deeply hydrating toner for glowing glass skincare rituals.',
    },
    {
      _id: 'p3',
      name: 'Ivory Embellished Party Wear Saree',
      category: 'fashion',
      price: 2999,
      stock: 5,
      ratings: 4.7,
      description: 'Luminous ivory evening party drape with handworked borders.',
    },
    {
      _id: 'p4',
      name: 'Charcoal Crewneck Oversized T-Shirt for Men',
      category: 'fashion',
      price: 1190,
      stock: 18,
      ratings: 4.6,
      description: 'Soft heavyweight cotton crewneck tee for everyday menswear layering.',
    },
  ];

  assert.equal(stemSearchToken('dresses'), 'dress');
  assert.equal(stemSearchToken('toners'), 'toner');

  const floralMaxi = searchCatalogProducts(sampleCatalog, { keyword: 'floral maxi' });
  assert.deepEqual(
    floralMaxi.map((p) => p._id),
    ['p1']
  );

  const dresses = searchCatalogProducts(sampleCatalog, { keyword: 'dresses' });
  assert.deepEqual(
    dresses.map((p) => p._id),
    ['p1']
  );

  const tirtirSkincare = searchCatalogProducts(sampleCatalog, { keyword: 'tirtir skincare' });
  assert.deepEqual(
    tirtirSkincare.map((p) => p._id),
    ['p2']
  );

  const skinCareHydration = searchCatalogProducts(sampleCatalog, { keyword: 'skin care toner' });
  assert.deepEqual(
    skinCareHydration.map((p) => p._id),
    ['p2']
  );

  const partySaree = searchCatalogProducts(sampleCatalog, { keyword: 'party sari' });
  assert.deepEqual(
    partySaree.map((p) => p._id),
    ['p3']
  );

  const dressUnderBudget = searchCatalogProducts(sampleCatalog, { keyword: 'dress under 2500' });
  assert.deepEqual(
    dressUnderBudget.map((p) => p._id),
    ['p1']
  );

  const dressTightBudget = searchCatalogProducts(sampleCatalog, { keyword: 'dress under 2000' });
  assert.equal(dressTightBudget.length, 0);

  const mensTee = searchCatalogProducts(sampleCatalog, { keyword: 'mens tshirt' });
  assert.deepEqual(
    mensTee.map((p) => p._id),
    ['p4']
  );

  const typoToner = searchCatalogProducts(sampleCatalog, { keyword: 'tnoer' });
  assert.deepEqual(
    typoToner.map((p) => p._id),
    ['p2']
  );

  const gibberish = searchCatalogProducts(sampleCatalog, { keyword: 'asubsa sd' });
  assert.equal(gibberish.length, 0);
});

test('textFormat preserves filename prefixes and extensions with middle truncation', () => {
  const truncatedFile = truncateMiddle('moises-inventory-2026-12-16-final-v2.csv', 24);
  assert.ok(truncatedFile.startsWith('moises-inv'));
  assert.ok(truncatedFile.endsWith('.csv'));
  assert.ok(truncatedFile.includes('…'));
  assert.ok(truncatedFile.length <= 24);

  assert.equal(truncateMiddle('short.csv', 24), 'short.csv');
  assert.equal(formatShortCode('order_9a82b1c0', 6), '82B1C0');
  assert.equal(
    buildWishlistShareUrl('https://moises.store/', [{ _id: '64ab1234' }, { _id: '64cd5678' }]),
    'https://moises.store/wishlist?edit=1234-5678'
  );
});

import {
  buildDefaultFeedConfig,
  sanitizeFeedConfigInput,
  applyFeedConfigToProducts,
} from '../../../backend/utils/feedCustomize.js';

test('feedCustomize sanitizes slots, syncs customized names/descriptions/images to Shop, and updates Featured Campaign', () => {
  const catalog = Array.from({ length: 8 }, (_, idx) => ({
    _id: String(idx + 1),
    name: idx === 0 ? 'Black Wool Long Coat for Men' : idx === 1 ? 'Ivory Waffle Knit Henley for Men' : idx === 2 ? 'Milk Skin Soothing Toner (TIRTIR)' : `Moises Item ${idx + 1}`,
    description: `Default description ${idx + 1}`,
    category: idx === 2 ? 'beauty' : 'fashion',
    price: 2200 + idx * 100,
    stock: 10,
    images: [`https://res.cloudinary.com/demo/image/upload/default_${idx + 1}.jpg`],
  }));

  const defaults = buildDefaultFeedConfig(catalog);
  assert.equal(defaults.featuredCampaign.length, 3);
  assert.equal(defaults.featuredPieces.length, 6);

  const editedPayload = {
    featuredCampaign: defaults.featuredCampaign.map((item, idx) =>
      idx === 0
        ? {
            ...item,
            name: 'Obsidian Tailored Overcoat',
            description: 'Custom curated cashmere blend coat for winter evenings.',
            imageUrl: 'https://res.cloudinary.com/moises/image/upload/v1/custom_coat.jpg',
          }
        : item
    ),
    featuredPieces: defaults.featuredPieces.map((item, idx) =>
      idx === 0
        ? {
            ...item,
            name: 'Sculpted Sand Linen Jacket',
            description: 'Editorial runway jacket synchronized to Home and Shop.',
            imageUrl: 'https://res.cloudinary.com/moises/image/upload/v1/custom_jacket.jpg',
          }
        : item
    ),
  };

  const sanitized = sanitizeFeedConfigInput(editedPayload, catalog);
  assert.equal(sanitized.valid, true);

  const syncedCatalog = applyFeedConfigToProducts(catalog, sanitized.config);
  assert.equal(syncedCatalog[0].name, 'Obsidian Tailored Overcoat');
  assert.equal(
    syncedCatalog[0].images[0],
    'https://res.cloudinary.com/moises/image/upload/v1/custom_coat.jpg'
  );

  const campaignChapters = resolveCampaignChapters(syncedCatalog, sanitized.config.featuredCampaign);
  assert.equal(campaignChapters[0].title, 'Obsidian Tailored Overcoat');
  assert.equal(
    campaignChapters[0].caption,
    'Custom curated cashmere blend coat for winter evenings.'
  );
  assert.equal(
    campaignChapters[0].image,
    'https://res.cloudinary.com/moises/image/upload/v1/custom_coat.jpg'
  );

  const invalid = sanitizeFeedConfigInput(
    {
      ...editedPayload,
      featuredCampaign: [{ ...defaults.featuredCampaign[0], name: '', imageUrl: 'not-a-url' }],
    },
    catalog
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 2);
});

import {
  ORDER_TRACKING_STAGES,
  isOrderActive,
  buildOrderTrackingTimeline,
} from './orderTracking.js';
import {
  GATEWAY_REQUIRED_TAPS,
  GATEWAY_TAP_WINDOW_MS,
  recordLogoGatewayTap,
} from './adminGateway.js';

test('orderTracking identifies active orders and builds 4-stage milestone timelines accurately', () => {
  assert.equal(ORDER_TRACKING_STAGES.length, 4);

  const pendingOrder = {
    _id: 'ord_0011223344',
    orderStatus: 'Pending',
    createdAt: '2026-12-10T10:00:00.000Z',
    shippingAddress: { city: 'Mumbai', postalCode: '400001' },
    orderItems: [{ qty: 2 }, { qty: 1 }],
  };
  assert.equal(isOrderActive(pendingOrder), true);
  const pendingTimeline = buildOrderTrackingTimeline(pendingOrder);
  assert.equal(pendingTimeline.activeStageIndex, 0);
  assert.equal(pendingTimeline.progressPercent, 0);
  assert.equal(pendingTimeline.itemCount, 3);
  assert.equal(pendingTimeline.destinationLabel, 'Mumbai · 400001');
  assert.equal(pendingTimeline.stages[0].state, 'current');
  assert.equal(pendingTimeline.stages[1].state, 'upcoming');

  const processingTimeline = buildOrderTrackingTimeline({ ...pendingOrder, orderStatus: 'Processing' });
  assert.equal(processingTimeline.activeStageIndex, 1);
  assert.equal(processingTimeline.progressPercent, 33);
  assert.equal(processingTimeline.stages[0].state, 'completed');
  assert.equal(processingTimeline.stages[1].state, 'current');

  const shippedTimeline = buildOrderTrackingTimeline({ ...pendingOrder, orderStatus: 'Shipped' });
  assert.equal(shippedTimeline.activeStageIndex, 2);
  assert.equal(shippedTimeline.progressPercent, 67);
  assert.equal(shippedTimeline.stages[2].state, 'current');
  assert.equal(shippedTimeline.stages[3].state, 'upcoming');

  const deliveredOrder = { ...pendingOrder, orderStatus: 'Delivered' };
  assert.equal(isOrderActive(deliveredOrder), false);
  const deliveredTimeline = buildOrderTrackingTimeline(deliveredOrder);
  assert.equal(deliveredTimeline.isDelivered, true);
  assert.equal(deliveredTimeline.progressPercent, 100);
  assert.ok(deliveredTimeline.stages.every((s) => s.state === 'completed'));

  const cancelledOrder = { ...pendingOrder, orderStatus: 'Cancelled' };
  assert.equal(isOrderActive(cancelledOrder), false);
  const cancelledTimeline = buildOrderTrackingTimeline(cancelledOrder);
  assert.equal(cancelledTimeline.isCancelled, true);
  assert.equal(cancelledTimeline.stages[0].state, 'completed');
  assert.equal(cancelledTimeline.stages[1].state, 'cancelled');
});

test('adminGateway requires 7 rapid taps inside the rolling window and resets cleanly', () => {
  assert.equal(GATEWAY_REQUIRED_TAPS, 7);
  let history = [];
  const startMs = 100000;

  for (let i = 0; i < 6; i += 1) {
    const step = recordLogoGatewayTap(history, startMs + i * 250);
    assert.equal(step.triggered, false);
    assert.equal(step.count, i + 1);
    history = step.nextHistory;
  }

  const seventh = recordLogoGatewayTap(history, startMs + 6 * 250);
  assert.equal(seventh.triggered, true);
  assert.equal(seventh.count, 0);
  assert.deepEqual(seventh.nextHistory, []);

  // Expired window discards old taps
  const staleHistory = [1000, 1200, 1400, 1600, 1800, 2000];
  const expired = recordLogoGatewayTap(staleHistory, 2000 + GATEWAY_TAP_WINDOW_MS + 500);
  assert.equal(expired.triggered, false);
  assert.equal(expired.count, 1);
});

import {
  AI_PROVIDERS,
  getPublicProviderCatalog,
  resolveModelForProvider,
  redactSecrets,
  parseAiPayload,
  mapProviderError,
  invokeStylistProvider,
  validateProviderCredentials,
} from '../../../backend/utils/aiProviders.js';
import {
  maskApiKey,
  formatActiveProviderBadge,
  isQuotaFallbackError,
} from './aiProviderClient.js';

test('aiProviders exposes all 4 required providers with official API links and validates models', () => {
  const catalog = getPublicProviderCatalog({ sharedGeminiConfigured: true });
  assert.equal(catalog.defaultProvider, 'gemini');
  assert.equal(catalog.sharedGeminiConfigured, true);
  assert.deepEqual(
    catalog.providers.map((p) => p.id),
    ['gemini', 'openai', 'anthropic', 'openrouter']
  );
  assert.ok(catalog.providers.every((p) => p.apiKeyUrl.startsWith('https://') && p.models.length >= 3));

  assert.deepEqual(resolveModelForProvider('openai', 'gpt-4o-mini'), {
    valid: true,
    model: 'gpt-4o-mini',
  });
  assert.deepEqual(resolveModelForProvider('anthropic', ''), {
    valid: true,
    model: AI_PROVIDERS.anthropic.defaultModel,
  });
  assert.equal(resolveModelForProvider('openai', 'nonexistent-model').code, 'UNSUPPORTED_MODEL');
  assert.equal(resolveModelForProvider('unknown', 'x').code, 'INVALID_PROVIDER');
});

test('redactSecrets strips API keys and bearer tokens from any upstream error message', () => {
  const secret = 'sk-test-secret-key-987654321';
  const cleaned = redactSecrets(
    `Auth failed using Bearer ${secret} and AIzaSyDummyKeyValue1234567890 for ${secret}`,
    [secret]
  );
  assert.equal(cleaned.includes(secret), false);
  assert.equal(cleaned.includes('AIzaSyDummyKeyValue'), false);
  assert.ok(cleaned.includes('[REDACTED'));
});

test('parseAiPayload handles clean JSON, markdown fenced JSON, and commentary-wrapped JSON', () => {
  const direct = parseAiPayload('{"text":"Curated look","suggestedProductIds":["1"],"followUpPrompts":["More"]}');
  assert.equal(direct.text, 'Curated look');
  assert.deepEqual(direct.suggestedProductIds, ['1']);

  const fenced = parseAiPayload('```json\n{"text":"Fenced look","suggestedProductIds":["2"],"followUpPrompts":[]}\n```');
  assert.equal(fenced.text, 'Fenced look');
  assert.deepEqual(fenced.suggestedProductIds, ['2']);

  const wrapped = parseAiPayload('Here is your styling advice:\n{"text":"Wrapped look","suggestedProductIds":["3"],"followUpPrompts":["Shop"]}');
  assert.equal(wrapped.text, 'Wrapped look');
  assert.deepEqual(wrapped.suggestedProductIds, ['3']);
});

test('mapProviderError maps 429 shared quota to fallback prompt and never leaks raw secrets', () => {
  const secret = 'sk-ant-secret-token-12345';
  const sharedQuota = mapProviderError(
    { status: 429, message: 'RESOURCE_EXHAUSTED quota exceeded' },
    { provider: 'gemini', isSharedDefault: true }
  );
  assert.equal(sharedQuota.status, 429);
  assert.equal(sharedQuota.code, 'QUOTA_EXCEEDED');
  assert.equal(sharedQuota.canOfferFallback, true);

  const customQuota = mapProviderError(
    { status: 429, message: `Rate limit for ${secret}` },
    { provider: 'anthropic', isSharedDefault: false, secret }
  );
  assert.equal(customQuota.code, 'QUOTA_EXCEEDED');
  assert.equal(customQuota.canOfferFallback, false);
  assert.equal(customQuota.text.includes(secret), false);

  const badKey = mapProviderError(
    { status: 401, message: 'Incorrect API key provided' },
    { provider: 'openai', isSharedDefault: false, secret: 'sk-badkey-123456' }
  );
  assert.equal(badKey.status, 401);
  assert.equal(badKey.code, 'INVALID_KEY');
});

test('invokeStylistProvider normalizes responses across Gemini, OpenAI, Anthropic, and OpenRouter adapters', async () => {
  const geminiResult = await invokeStylistProvider(
    {
      provider: 'gemini',
      model: 'gemini-3.5-flash-lite',
      apiKey: 'AIzaSyFakeTestGeminiKey12345',
      isSharedDefault: false,
      compiledInput: 'Evening dress under 3000',
      systemInstruction: 'Stylist prompt',
      jsonContractInstruction: 'JSON prompt',
    },
    {
      geminiClientFactory: () => ({
        interactions: {
          create: async () => ({
            output_text: JSON.stringify({
              text: '**Ivory Dress** fits beautifully.',
              suggestedProductIds: ['5'],
              followUpPrompts: ['Show heels'],
            }),
          }),
        },
      }),
    }
  );
  assert.equal(geminiResult.provider, 'gemini');
  assert.equal(geminiResult.parsed.suggestedProductIds[0], '5');

  const capturedUrls = [];
  const openAiResult = await invokeStylistProvider(
    {
      provider: 'openai',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test-openai-key-12345',
      compiledInput: 'Toner',
      systemInstruction: 'Sys',
      jsonContractInstruction: 'JsonSys',
    },
    {
      fetchImpl: async (url, init) => {
        capturedUrls.push({ url, auth: init.headers.Authorization });
        return new Response(
          JSON.stringify({
            model: 'gpt-4o-mini',
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    text: '**Milk Skin Toner** hydrates deeply.',
                    suggestedProductIds: ['2'],
                    followUpPrompts: ['Pair moisturizer'],
                  }),
                },
              },
            ],
          }),
          { status: 200 }
        );
      },
    }
  );
  assert.equal(capturedUrls[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(openAiResult.provider, 'openai');
  assert.equal(openAiResult.parsed.suggestedProductIds[0], '2');

  const anthropicResult = await invokeStylistProvider(
    {
      provider: 'anthropic',
      model: 'claude-3-5-haiku-latest',
      apiKey: 'sk-ant-test-key-12345',
      compiledInput: 'Workwear',
      systemInstruction: 'Sys',
      jsonContractInstruction: 'JsonSys',
    },
    {
      fetchImpl: async (url, init) => {
        assert.equal(url, 'https://api.anthropic.com/v1/messages');
        assert.equal(init.headers['anthropic-version'], '2023-06-01');
        return new Response(
          JSON.stringify({
            model: 'claude-3-5-haiku-latest',
            content: [
              {
                type: 'text',
                text: '```json\n{"text":"**Tailored Blazer** for work.","suggestedProductIds":["7"],"followUpPrompts":["Add trousers"]}\n```',
              },
            ],
          }),
          { status: 200 }
        );
      },
    }
  );
  assert.equal(anthropicResult.provider, 'anthropic');
  assert.equal(anthropicResult.parsed.suggestedProductIds[0], '7');

  const openRouterResult = await invokeStylistProvider(
    {
      provider: 'openrouter',
      model: 'google/gemini-2.5-flash',
      apiKey: 'sk-or-v1-test-key-12345',
      compiledInput: 'Festive look',
      systemInstruction: 'Sys',
      jsonContractInstruction: 'JsonSys',
    },
    {
      fetchImpl: async (url, init) => {
        assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions');
        assert.equal(init.headers['X-Title'], 'Moises AI Stylist');
        return new Response(
          JSON.stringify({
            model: 'google/gemini-2.5-flash',
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    text: '**Ivory Saree** shines for festive nights.',
                    suggestedProductIds: ['5'],
                    followUpPrompts: ['Jewelry picks'],
                  }),
                },
              },
            ],
          }),
          { status: 200 }
        );
      },
    }
  );
  assert.equal(openRouterResult.provider, 'openrouter');
  assert.equal(openRouterResult.parsed.suggestedProductIds[0], '5');
});

test('validateProviderCredentials verifies keys and rejects invalid credentials cleanly', async () => {
  const shortRejected = await validateProviderCredentials({
    provider: 'openai',
    model: 'gpt-4o-mini',
    apiKey: 'short',
  });
  assert.equal(shortRejected.valid, false);
  assert.equal(shortRejected.code, 'INVALID_KEY');

  const openAiValid = await validateProviderCredentials(
    {
      provider: 'openai',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test-valid-openai-key',
    },
    {
      fetchImpl: async (url) => {
        assert.equal(url, 'https://api.openai.com/v1/models/gpt-4o-mini');
        return new Response(JSON.stringify({ id: 'gpt-4o-mini' }), { status: 200 });
      },
    }
  );
  assert.equal(openAiValid.valid, true);

  const openRouterInvalid = await validateProviderCredentials(
    {
      provider: 'openrouter',
      model: 'google/gemini-2.5-flash',
      apiKey: 'sk-or-v1-invalid-test-key',
    },
    {
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: { message: 'Invalid credentials' } }), { status: 401 }),
    }
  );
  assert.equal(openRouterInvalid.valid, false);
  assert.equal(openRouterInvalid.code, 'INVALID_KEY');
});

test('aiProviderClient formats badges, masks keys, and identifies quota fallback states', () => {
  assert.equal(maskApiKey('sk-proj-1234567890abcd'), 'sk-p••••abcd');
  assert.equal(maskApiKey(''), '');

  const defBadge = formatActiveProviderBadge({ mode: 'default', provider: 'gemini', apiKey: '' });
  assert.equal(defBadge.shortLabel, 'Gemini · Default');
  assert.equal(defBadge.isCustom, false);

  const customBadge = formatActiveProviderBadge({
    mode: 'custom',
    provider: 'anthropic',
    model: 'claude-3-5-haiku-latest',
    apiKey: 'sk-ant-12345678',
  });
  assert.equal(customBadge.isCustom, true);
  assert.equal(customBadge.compactLabel, 'Claude');
  assert.ok(customBadge.shortLabel.includes('Claude'));

  assert.equal(isQuotaFallbackError({ status: 429, code: 'QUOTA_EXCEEDED' }), true);
  assert.equal(isQuotaFallbackError({ status: 503, code: 'MISSING_API_KEY' }), true);
  assert.equal(isQuotaFallbackError({ status: 401, code: 'INVALID_KEY', canOfferFallback: false }), false);
});




