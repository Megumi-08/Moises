import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import FOG from 'vanta/dist/vanta.fog.min';
import {
  acquireVantaSlot,
  releaseVantaSlot,
  shouldMountHeroVanta,
} from '../lib/animationEngine';

const HERO_FOG_OPTIONS = {
  mouseControls: true,
  touchControls: false,
  gyroControls: false,
  minHeight: 200.0,
  minWidth: 200.0,
  highlightColor: 0xfbf8f3,
  midtoneColor: 0xe6d5c3,
  lowlightColor: 0xb7967d,
  baseColor: 0xf7f5f0,
  blurFactor: 0.62,
  speed: 0.95,
  zoom: 0.95,
};

/**
 * Optional Vanta WebGL atmospheric layer reserved strictly for the Hero.
 * Automatically renders a zero-overhead CSS gradient fallback on mobile,
 * reduced-motion preferences, unsupported WebGL, or low-performance devices.
 */
function VantaBackground({ className = '', style = {} }) {
  const containerRef = useRef(null);
  const [webglActive, setWebglActive] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !shouldMountHeroVanta() || !acquireVantaSlot()) {
      return undefined;
    }

    let vantaEffect = null;
    let mounted = true;

    try {
      if (typeof window !== 'undefined' && !window.THREE) {
        window.THREE = THREE;
      }

      const FogFactory = FOG?.default || FOG;
      if (typeof FogFactory === 'function') {
        vantaEffect = FogFactory({
          el,
          THREE,
          ...HERO_FOG_OPTIONS,
        });
        if (mounted) {
          Promise.resolve().then(() => {
            if (mounted) setWebglActive(true);
          });
        }
      }
    } catch {
      vantaEffect = null;
    }

    return () => {
      mounted = false;
      if (vantaEffect && typeof vantaEffect.destroy === 'function') {
        try {
          vantaEffect.destroy();
        } catch {
          // Ignore WebGL cleanup errors
        }
      }
      releaseVantaSlot();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`vanta-bg-layer ${webglActive ? 'is-webgl' : 'is-static-fallback'} ${className}`}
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
