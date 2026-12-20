export const INFINITY_FLIGHT_DURATION_MS = 2350;

function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes the Paper-Aeroplane click + infinity-track (figure-eight ∞) transform frame.
 *
 * Normalized progress t in [0, 1]:
 *   - 0.00 -> 0.12 : tactile click press + anticipation tilt before launch
 *   - 0.12 -> 0.88 : smooth eased horizontal infinity (∞) Lissajous loop:
 *                    x(u) =  A * sin(2πu)
 *                    y(u) = -B * sin(4πu)
 *                    Starts at (0, 0), arcs gracefully through right loop -> center -> left loop -> center (0, 0)
 *   - 0.88 -> 1.00 : gentle cushioned settle back to exact rest (0, 0, 0deg, scale 1)
 */
export function evaluateInfinityFlightFrame(
  progress,
  { radiusX = 38, radiusY = 16, reducedMotion = false } = {}
) {
  const t = clamp01(progress);

  if (reducedMotion || t <= 0 || t >= 1) {
    return {
      x: 0,
      y: 0,
      rotateDeg: 0,
      scale: 1,
      trailOpacity: 0,
    };
  }

  // Phase 1: tactile press anticipation
  if (t < 0.12) {
    const p = t / 0.12;
    const pulse = Math.sin(p * Math.PI);
    return {
      x: Number((-3 * pulse).toFixed(2)),
      y: Number((2.5 * pulse).toFixed(2)),
      rotateDeg: Number((-16 * pulse).toFixed(2)),
      scale: Number((1 - 0.14 * pulse).toFixed(3)),
      trailOpacity: Number((p * 0.35).toFixed(3)),
    };
  }

  // Phase 2: Infinity track (∞) with smooth eased progression
  if (t <= 0.88) {
    const rawU = (t - 0.12) / (0.88 - 0.12);
    // Smooth sine ease-in-out blends smoothly with gentle dwell at outer loops so the ∞ figure is clearly legible
    const easedInOut = 0.5 - 0.5 * Math.cos(Math.PI * rawU);
    const u = 0.35 * rawU + 0.65 * easedInOut;
    const phi = 2 * Math.PI * u;

    // Envelope tapers cleanly at start and end so departure & arrival are silky smooth
    const envelope = smoothstep(0, 0.09, rawU) * (1 - smoothstep(0.91, 1, rawU));
    const ampScale = 0.16 + 0.84 * envelope;
    const x = radiusX * Math.sin(phi) * ampScale;
    const y = -radiusY * Math.sin(2 * phi) * ampScale;

    // Tangent direction in screen space; lucide Send nose points top-right (-45deg from +X)
    const dx = 2 * Math.PI * radiusX * Math.cos(phi);
    const dy = -4 * Math.PI * radiusY * Math.cos(2 * phi);
    const velocityAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const targetRotate = velocityAngleDeg + 45;
    const blendRotate = targetRotate * smoothstep(0, 0.12, rawU) * (1 - smoothstep(0.86, 1, rawU));

    const scale = 1 + 0.14 * Math.sin(rawU * Math.PI);
    const trailOpacity = 0.94 * Math.sin(rawU * Math.PI);

    return {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      rotateDeg: Number(blendRotate.toFixed(2)),
      scale: Number(scale.toFixed(3)),
      trailOpacity: Number(trailOpacity.toFixed(3)),
    };
  }

  // Phase 3: Smooth cushioned return to rest
  const settleP = (t - 0.88) / 0.12;
  const bounce = Math.sin(settleP * Math.PI) * (1 - settleP);
  return {
    x: 0,
    y: Number((-1.8 * bounce).toFixed(2)),
    rotateDeg: Number((-4 * bounce).toFixed(2)),
    scale: Number((1 + 0.05 * bounce).toFixed(3)),
    trailOpacity: Number((0.25 * (1 - settleP)).toFixed(3)),
  };
}

/**
 * Generates an SVG path string matching the infinity (∞) ribbon track so a luminous flight trail renders during launch.
 */
export function buildInfinityTrackSvgPath({
  cx = 58,
  cy = 30,
  radiusX = 38,
  radiusY = 16,
  steps = 64,
} = {}) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const phi = 2 * Math.PI * u;
    const x = cx + radiusX * Math.sin(phi);
    const y = cy - radiusY * Math.sin(2 * phi);
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  points.push('Z');
  return points.join(' ');
}
