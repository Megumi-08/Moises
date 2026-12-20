export const STYLIST_MODELS = [
  { model: 'gemini-3.5-flash-lite', thinking_level: 'minimal' },
  { model: 'gemini-4-hydrogen', thinking_level: 'low' },
];

const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_COOLDOWN_MS = 60 * 60 * 1000;
const MIN_COOLDOWN_MS = 60 * 1000;

export function parseCooldownMs(error) {
  const msg = String(error?.message || '');
  const durationMatch = msg.match(/(?:retry in|try again in)\s+(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i);
  if (durationMatch) {
    const hours = Number(durationMatch[1] || 0);
    const mins = Number(durationMatch[2] || 0);
    const secs = Number(durationMatch[3] || 0);
    const totalMs = Math.round((hours * 3600 + mins * 60 + secs) * 1000);
    if (Number.isFinite(totalMs) && totalMs > 0) {
      return Math.max(MIN_COOLDOWN_MS, Math.min(MAX_COOLDOWN_MS, totalMs));
    }
  }
  return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
}

export function isFallbackEligibleError(error) {
  const statusCode = Number(error?.status || error?.statusCode || 0);
  const raw = String(error?.message || '');
  if (statusCode === 401 || statusCode === 403 || statusCode === 400) return false;
  if (statusCode >= 500 || statusCode === 408 || statusCode === 429) return true;
  return /timeout|timed out|network|fetch failed|econnreset|unavailable|internal|rate limit|quota/i.test(
    raw
  );
}

export function isRateLimitError(error) {
  const statusCode = Number(error?.status || error?.statusCode || 0);
  const raw = String(error?.message || '');
  return statusCode === 429 || /rate limit|quota|resource exhausted/i.test(raw);
}

export function markModelCooldown(cooldownMap, model, error, now = Date.now()) {
  if (!cooldownMap || !model || !isRateLimitError(error)) return 0;
  const durationMs = parseCooldownMs(error);
  const until = now + durationMs;
  cooldownMap.set(model, until);
  return until;
}

export function shouldRetryTransientError(error, attempt = 0, maxAttempts = 2) {
  if (attempt + 1 >= maxAttempts) return false;
  if (isRateLimitError(error)) return false;
  return isFallbackEligibleError(error);
}

export function selectAvailableModels(models = STYLIST_MODELS, cooldownMap = new Map(), now = Date.now()) {
  const available = models.filter((entry) => {
    const until = cooldownMap.get(entry.model) || 0;
    return until <= now;
  });

  if (available.length > 0) {
    return available;
  }

  // If every model is currently in cooldown, try the one whose cooldown expires soonest
  return [...models].sort(
    (a, b) => (cooldownMap.get(a.model) || 0) - (cooldownMap.get(b.model) || 0)
  );
}
