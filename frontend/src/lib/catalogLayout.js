/**
 * Pure layout & product placement utilities for Moises storefronts.
 * Desktop & tablet grids (width >= 768px) adapt page size and trailing-row spans
 * across 3-col, 4-col/5-col, and list aesthetics so rows stay full without
 * leaving trailing whitespace, while mobile keeps its compact 2-col layout.
 */

export function selectCuratedShowcaseItems({
  allProducts = [],
  fashionProducts = [],
  beautyProducts = [],
  tab = 'all',
  count = 5,
}) {
  const limit = Math.max(1, Math.floor(Number(count) || 5));
  const fashionPool =
    fashionProducts.length > 0
      ? fashionProducts
      : allProducts.filter((item) => item.category === 'fashion');
  const beautyPool =
    beautyProducts.length > 0
      ? beautyProducts
      : allProducts.filter((item) => item.category === 'beauty');

  if (tab === 'fashion') {
    return fashionPool.slice(0, limit);
  }
  if (tab === 'beauty') {
    return beautyPool.slice(0, limit);
  }

  const picked = [];
  const seen = new Set();
  const pushUnique = (item) => {
    if (!item || seen.has(item._id)) return;
    seen.add(item._id);
    picked.push(item);
  };

  const maxLen = Math.max(fashionPool.length, beautyPool.length);
  for (let i = 0; i < maxLen && picked.length < limit; i += 1) {
    if (fashionPool[i] && picked.length < limit) pushUnique(fashionPool[i]);
    if (beautyPool[i] && picked.length < limit) pushUnique(beautyPool[i]);
  }

  for (let i = 0; i < allProducts.length && picked.length < limit; i += 1) {
    pushUnique(allProducts[i]);
  }

  return picked;
}

export function getCatalogViewportConfig({ width = 1440, viewDensity = '4col' }) {
  const w = Number(width) || 1440;
  if (w < 768) {
    return {
      isLargerScreen: false,
      columns: viewDensity === 'list' ? 1 : 2,
      pageSize: 12,
    };
  }

  if (w < 1024) {
    if (viewDensity === 'list') {
      return { isLargerScreen: true, columns: 1, pageSize: 10 };
    }
    return { isLargerScreen: true, columns: 3, pageSize: 12 };
  }

  if (w < 1360) {
    if (viewDensity === 'list') {
      return { isLargerScreen: true, columns: 2, pageSize: 12 };
    }
    if (viewDensity === '3col') {
      return { isLargerScreen: true, columns: 3, pageSize: 12 };
    }
    return { isLargerScreen: true, columns: 4, pageSize: 12 };
  }

  // Wide desktop >= 1360px
  if (viewDensity === 'list') {
    return { isLargerScreen: true, columns: 2, pageSize: 12 };
  }
  if (viewDensity === '3col') {
    return { isLargerScreen: true, columns: 3, pageSize: 12 };
  }
  return { isLargerScreen: true, columns: 5, pageSize: 15 };
}

export function computeSmartGridPlacement(totalItems, baseColumns) {
  const count = Math.max(0, Math.floor(Number(totalItems) || 0));
  const cols = Math.max(1, Math.min(5, Math.floor(Number(baseColumns) || 4)));
  if (count === 0) return [];

  const totalTracks = 60;
  const fullRowCount = Math.floor(count / cols) * cols;
  const remainder = count % cols;
  const normalSpan = totalTracks / cols;
  const remainderSpan = remainder > 0 ? totalTracks / remainder : normalSpan;

  const placements = [];
  for (let i = 0; i < count; i += 1) {
    if (i < fullRowCount) {
      placements.push({
        colSpan: normalSpan,
        isWideRow: cols <= 2,
      });
    } else {
      placements.push({
        colSpan: remainderSpan,
        isWideRow: remainder <= 2 || cols <= 2,
      });
    }
  }
  return placements;
}
