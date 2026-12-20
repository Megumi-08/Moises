/**
 * Middle-truncates filenames, URLs, and long codes so both the leading prefix
 * and trailing version/extension/checksum remain readable.
 */
export function truncateMiddle(value, maxLength = 30, ellipsis = '…') {
  const text = String(value ?? '').trim();
  if (!text || text.length <= maxLength) return text;
  const safeMax = Math.max(8, Number(maxLength) || 30);
  const charsToKeep = safeMax - ellipsis.length;
  const frontLen = Math.ceil(charsToKeep * 0.56);
  const backLen = Math.max(3, charsToKeep - frontLen);
  return `${text.slice(0, frontLen)}${ellipsis}${text.slice(-backLen)}`;
}

/**
 * Formats a concise human-readable code/identifier label with optional prefix.
 */
export function formatShortCode(value, tailChars = 8) {
  const clean = String(value ?? '').trim();
  if (!clean) return '';
  if (clean.length <= tailChars) return clean.toUpperCase();
  return clean.slice(-tailChars).toUpperCase();
}

/**
 * Builds a deterministic wishlist share URL tied to the live items in the user's wishlist.
 */
export function buildWishlistShareUrl(origin, items = []) {
  const base = String(origin || 'https://moises.store').replace(/\/+$/, '');
  const codes = (Array.isArray(items) ? items : [])
    .map((item) => String(item?._id || '').slice(-4))
    .filter(Boolean);
  if (codes.length === 0) {
    return `${base}/wishlist`;
  }
  const token = codes.slice(0, 6).join('-');
  return `${base}/wishlist?edit=${encodeURIComponent(token)}`;
}
