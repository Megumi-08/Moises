import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import FOG from 'vanta/dist/vanta.fog.min';
import WAVES from 'vanta/dist/vanta.waves.min';

const PRESETS = {
  hero: {
    effect: 'fog',
    options: {
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      minHeight: 200.0,
      minWidth: 200.0,
      highlightColor: 0xfbf8f3,
      midtoneColor: 0xe6d5c3,
      lowlightColor: 0xb7967d,
      baseColor: 0xf7f5f0,
      blurFactor: 0.62,
      speed: 1.05,
      zoom: 0.95,
    },
  },
  midnight: {
    effect: 'waves',
    options: {
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      minHeight: 200.0,
      minWidth: 200.0,
      scale: 1.0,
      scaleMobile: 1.0,
      color: 0x1b1714,
      shininess: 22.0,
      waveHeight: 14.0,
      waveSpeed: 0.55,
      zoom: 0.85,
    },
  },
};

function VantaBackground({ preset = 'hero', className = '', style = {} }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    let vantaEffect = null;

    try {
      if (typeof window !== 'undefined' && !window.THREE) {
        window.THREE = THREE;
      }

      const config = PRESETS[preset] || PRESETS.hero;
      const FogFactory = FOG?.default || FOG;
      const WavesFactory = WAVES?.default || WAVES;
      const factory = config.effect === 'waves' ? WavesFactory : FogFactory;

      if (typeof factory === 'function') {
        vantaEffect = factory({
          el,
          THREE,
          ...config.options,
        });
      }
    } catch {
      // Gracefully fall back to CSS background when WebGL is unavailable
      vantaEffect = null;
    }

    return () => {
      if (vantaEffect && typeof vantaEffect.destroy === 'function') {
        try {
          vantaEffect.destroy();
        } catch {
          // Ignore teardown errors
        }
      }
    };
  }, [preset]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`vanta-bg-layer ${className}`}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}

export default VantaBackground;
