import { useEffect } from 'react';
import Lenis from 'lenis';
import {
  initAnimationEngine,
  isReducedMotionPreferred,
  registerTickerTask,
  ScrollTrigger,
} from '../lib/animationEngine';

let activeLenis = null;

export function getLenisInstance() {
  return activeLenis;
}

export function scrollToAnchor(target, options = {}) {
  const offset = typeof options.offset === 'number' ? options.offset : -74;
  const duration = typeof options.duration === 'number' ? options.duration : 1.05;

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      offset,
      duration,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
    return;
  }

  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
}

export function useLenisScroll(enabled = true) {
  useEffect(() => {
    initAnimationEngine();

    if (!enabled || isReducedMotionPreferred()) {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.25,
      prevent: (node) =>
        Boolean(
          node?.closest?.(
            '[data-lenis-prevent], .bread-crumb-toggle-mobile-viewport, .ds-overlay-backdrop, .ds-modal'
          )
        ),
    });

    activeLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const removeTicker = registerTickerTask((time) => {
      lenis.raf(time * 1000);
    });

    const bodyObserver = new MutationObserver(() => {
      if (document.body.style.overflow === 'hidden') {
        lenis.stop();
      } else {
        lenis.start();
      }
    });

    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['style'],
    });

    return () => {
      bodyObserver.disconnect();
      removeTicker();
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    };
  }, [enabled]);
}
