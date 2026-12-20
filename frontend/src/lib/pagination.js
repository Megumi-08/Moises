/**
 * Generates sequential page items for the horizontally scrollable pagination track
 * and computes smooth track scroll offsets when navigating between pages.
 */
export function buildPageSequence(totalPages) {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  return Array.from({ length: total }, (_, idx) => {
    const page = idx + 1;
    return {
      type: 'page',
      page,
      key: `page-${page}`,
    };
  });
}

export function computePaginationTrackScrollLeft({
  itemLeft,
  itemWidth,
  trackScrollLeft,
  trackClientWidth,
  padding = 4,
}) {
  if (trackClientWidth <= 0) return trackScrollLeft;
  const itemRight = itemLeft + itemWidth;
  const viewLeft = trackScrollLeft;
  const viewRight = trackScrollLeft + trackClientWidth;

  if (itemLeft < viewLeft) {
    return Math.max(0, itemLeft - padding);
  }
  if (itemRight > viewRight) {
    return Math.max(0, itemRight - trackClientWidth + padding);
  }
  return trackScrollLeft;
}
