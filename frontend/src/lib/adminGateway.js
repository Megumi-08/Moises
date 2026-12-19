export const GATEWAY_REQUIRED_TAPS = 7;
export const GATEWAY_TAP_WINDOW_MS = 5000;

/**
 * Tracks rapid sequential taps on the footer Moises logo and triggers
 * strictly when 7 taps occur within the rolling interaction window.
 */
export function recordLogoGatewayTap(history = [], nowMs = Date.now()) {
  const safeNow = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const safeHistory = Array.isArray(history) ? history : [];
  const recent = safeHistory
    .filter((ts) => Number.isFinite(ts) && safeNow - ts <= GATEWAY_TAP_WINDOW_MS)
    .concat(safeNow);

  if (recent.length >= GATEWAY_REQUIRED_TAPS) {
    return {
      triggered: true,
      nextHistory: [],
      count: 0,
    };
  }

  return {
    triggered: false,
    nextHistory: recent,
    count: recent.length,
  };
}
