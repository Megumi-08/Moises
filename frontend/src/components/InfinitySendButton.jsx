import { useEffect, useMemo, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import {
  INFINITY_FLIGHT_DURATION_MS,
  buildInfinityTrackSvgPath,
  evaluateInfinityFlightFrame,
} from '../lib/stylistMotion';

const TRACK_GEOMETRY_BY_SIZE = {
  md: {
    cx: 58,
    cy: 30,
    radiusX: 38,
    radiusY: 16,
    viewBox: '0 0 116 60',
  },
  sm: {
    cx: 48,
    cy: 26,
    radiusX: 30,
    radiusY: 13,
    viewBox: '0 0 96 52',
  },
};

function InfinitySendButton({
  disabled = false,
  loading = false,
  flightTriggerKey = 0,
  ariaLabel = 'Send styling message',
  size = 'md',
}) {
  const planeRef = useRef(null);
  const trailRef = useRef(null);
  const rafRef = useRef(null);
  const lastHandledKeyRef = useRef(0);
  const [isFlying, setIsFlying] = useState(false);

  const geometry = TRACK_GEOMETRY_BY_SIZE[size] || TRACK_GEOMETRY_BY_SIZE.md;
  const trackPath = useMemo(() => buildInfinityTrackSvgPath(geometry), [geometry]);

  const launchInfinityFlight = (activeGeometry) => {
    if (rafRef.current) {
      if (rafRef.current.isTimer) {
        rafRef.current.cancel();
      } else {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = null;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (reducedMotion) {
      setIsFlying(true);
      const timer = setTimeout(() => setIsFlying(false), 260);
      rafRef.current = { cancel: () => clearTimeout(timer), isTimer: true };
      return;
    }

    setIsFlying(true);
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / INFINITY_FLIGHT_DURATION_MS);
      const frame = evaluateInfinityFlightFrame(progress, {
        radiusX: activeGeometry.radiusX,
        radiusY: activeGeometry.radiusY,
        reducedMotion: false,
      });

      if (planeRef.current) {
        planeRef.current.style.transform = `translate3d(${frame.x}px, ${frame.y}px, 0) rotate(${frame.rotateDeg}deg) scale(${frame.scale})`;
      }
      if (trailRef.current) {
        trailRef.current.style.opacity = String(frame.trailOpacity);
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        if (planeRef.current) {
          planeRef.current.style.transform = 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)';
        }
        if (trailRef.current) {
          trailRef.current.style.opacity = '0';
        }
        setIsFlying(false);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (flightTriggerKey > 0 && flightTriggerKey !== lastHandledKeyRef.current) {
      lastHandledKeyRef.current = flightTriggerKey;
      const frameId = requestAnimationFrame(() => launchInfinityFlight(geometry));
      return () => cancelAnimationFrame(frameId);
    }
    return undefined;
  }, [flightTriggerKey, geometry]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        if (rafRef.current.isTimer) {
          rafRef.current.cancel();
        } else {
          cancelAnimationFrame(rafRef.current);
        }
      }
    };
  }, []);

  return (
    <button
      type="submit"
      disabled={disabled || loading}
      aria-label={ariaLabel}
      data-flying={isFlying ? 'true' : 'false'}
      className={`moises-stylist-send moises-stylist-send--${size} ${isFlying ? 'is-flying' : ''} ${
        !disabled && !loading ? 'is-ready' : ''
      }`}
    >
      <span className="moises-stylist-send__stage" aria-hidden="true">
        <svg
          ref={trailRef}
          className="moises-stylist-send__trail"
          viewBox={geometry.viewBox}
          fill="none"
        >
          <path
            d={trackPath}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
        </svg>
        <span ref={planeRef} className="moises-stylist-send__plane">
          <Send size={size === 'sm' ? 18 : 20} strokeWidth={1.9} />
        </span>
      </span>
    </button>
  );
}

export default InfinitySendButton;
