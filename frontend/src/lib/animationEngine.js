import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let initialized = false;
let activeVantaOwners = 0;

/**
 * Pure capability gate deciding whether an optional hero WebGL effect (Vanta)
 * should initialize or fall back cleanly to a lightweight static gradient.
 */
export function shouldUseWebGL({
  reducedMotion = false,
  width = 1440,
  cores = 4,
  memory = 4,
  saveData = false,
  hasWebGL = true,
  activeContexts = 0,
} = {}) {
  if (reducedMotion || saveData || !hasWebGL) return false;
  if (activeContexts >= 1) return false;
  if (typeof width === 'number' && width < 768) return false;
  if (typeof cores === 'number' && cores > 0 && cores <= 2) return false;
  if (typeof memory === 'number' && memory > 0 && memory < 2) return false;
  return true;
}

/**
 * Computes gallery track motion constants.
 * Mobile viewports (<768px) run +10% faster (1.1x) while tablet/desktop remain at 1.0x.
 */
export function getGalleryMotionConfig(viewportWidth = 1024) {
  const safeWidth =
    typeof viewportWidth === 'number' && Number.isFinite(viewportWidth) && viewportWidth > 0
      ? viewportWidth
      : 1024;
  const isMobile = safeWidth < 768;
  const speedMultiplier = isMobile ? 1.1 : 1;
  return {
    isMobile,
    speedMultiplier,
    baseAmbient: Number((0.48 * speedMultiplier).toFixed(4)),
    hoverAmbient: Number((0.12 * speedMultiplier).toFixed(4)),
    maxScrollBoost: Number((1.4 * speedMultiplier).toFixed(4)),
    scrollSensitivity: Number((0.048 * speedMultiplier).toFixed(4)),
  };
}

export function initAnimationEngine() {
  if (initialized) return;
  gsap.registerPlugin(ScrollTrigger);
  if (typeof window !== 'undefined') {
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  initialized = true;
}

export function isReducedMotionPreferred() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function detectWebGLSupport() {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function shouldMountHeroVanta() {
  if (typeof window === 'undefined') return false;
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;

  return shouldUseWebGL({
    reducedMotion: isReducedMotionPreferred(),
    width: window.innerWidth || 1024,
    cores: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory || 4,
    saveData: Boolean(conn && conn.saveData),
    hasWebGL: detectWebGLSupport(),
    activeContexts: activeVantaOwners,
  });
}

export function acquireVantaSlot() {
  if (activeVantaOwners >= 1) return false;
  activeVantaOwners += 1;
  return true;
}

export function releaseVantaSlot() {
  activeVantaOwners = Math.max(0, activeVantaOwners - 1);
}

export function registerTickerTask(fn) {
  initAnimationEngine();
  gsap.ticker.add(fn);
  return () => {
    gsap.ticker.remove(fn);
  };
}

export function createScopedGsap(scopeRef, setupFn) {
  initAnimationEngine();
  if (!scopeRef?.current || isReducedMotionPreferred()) {
    return () => {};
  }
  const ctx = gsap.context(() => {
    setupFn(gsap, ScrollTrigger);
  }, scopeRef);
  return () => ctx.revert();
}

export { gsap, ScrollTrigger };
