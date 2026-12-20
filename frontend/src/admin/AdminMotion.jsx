import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Smooth cubic-out numeric counter for Admin KPI readouts & chart totals.
 * Never updates state synchronously inside the effect body (pure rAF cadence).
 */
export function CountUpNumber({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  duration = 720,
  formatter = null,
}) {
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);
  const previousTargetRef = useRef(0);

  useEffect(() => {
    const startVal = previousTargetRef.current;
    previousTargetRef.current = numericTarget;

    if (prefersReducedMotion() || duration <= 0) {
      const id = window.requestAnimationFrame(() => setDisplayValue(numericTarget));
      return () => window.cancelAnimationFrame(id);
    }

    let rafId = null;
    let startTime = null;

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out matching reference telemetry transitions
      const eased = 1 - (1 - progress) ** 3;
      const current = startVal + (numericTarget - startVal) * eased;

      if (progress < 1) {
        setDisplayValue(current);
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(numericTarget);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [numericTarget, duration]);

  const formatted = formatter
    ? formatter(displayValue)
    : decimals > 0
      ? Number(displayValue).toFixed(decimals)
      : Math.round(displayValue).toLocaleString();

  return (
    <span className="moises-admin-countup tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Per-word / character staggered slide-up reveal for Admin section headings.
 */
export function RevealHeadline({ text = '', as: Tag = 'h1', className = '' }) {
  const cleanText = String(text || '');
  const words = cleanText.split(/(\s+)/);
  let charIndex = 0;

  return (
    <Tag className={`${className} moises-admin-reveal-heading`.trim()} aria-label={cleanText}>
      {words.map((token, wIdx) => {
        if (/^\s+$/.test(token)) {
          return (
            <span key={`sp-${wIdx}`} aria-hidden="true">
              {token}
            </span>
          );
        }
        return (
          <span key={`wd-${wIdx}`} className="moises-admin-reveal-word" aria-hidden="true">
            {Array.from(token).map((ch, cIdx) => {
              const delayMs = Math.min(420, charIndex * 18);
              charIndex += 1;
              return (
                <span
                  key={`ch-${wIdx}-${cIdx}`}
                  className="moises-admin-reveal-char"
                  style={{ '--char-delay': `${delayMs}ms` }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}
