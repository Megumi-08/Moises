import { useEffect, useRef } from 'react';
import gsap from 'gsap';

function Magnet({
  children,
  strength = 0.35,
  innerStrength = 0.18,
  className = '',
  style = {},
  disabled = false,
}) {
  const magnetRef = useRef(null);
  const innerRef = useRef(null);

  useEffect(() => {
    const outer = magnetRef.current;
    const inner = innerRef.current;
    if (!outer || !inner || disabled) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const xTo = gsap.quickTo(outer, 'x', { duration: 0.32, ease: 'power3.out' });
    const yTo = gsap.quickTo(outer, 'y', { duration: 0.32, ease: 'power3.out' });
    const innerXTo = gsap.quickTo(inner, 'x', { duration: 0.38, ease: 'power3.out' });
    const innerYTo = gsap.quickTo(inner, 'y', { duration: 0.38, ease: 'power3.out' });

    const handleMove = (e) => {
      const rect = outer.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);

      xTo(relX * strength);
      yTo(relY * strength);
      innerXTo(relX * innerStrength);
      innerYTo(relY * innerStrength);
    };

    const handleLeave = () => {
      xTo(0);
      yTo(0);
      innerXTo(0);
      innerYTo(0);
    };

    outer.addEventListener('pointermove', handleMove);
    outer.addEventListener('pointerleave', handleLeave);

    return () => {
      outer.removeEventListener('pointermove', handleMove);
      outer.removeEventListener('pointerleave', handleLeave);
    };
  }, [strength, innerStrength, disabled]);

  return (
    <div ref={magnetRef} className={`rb-magnet-wrap ${className}`} style={style}>
      <div ref={innerRef} className="rb-magnet-inner">
        {children}
      </div>
    </div>
  );
}

export default Magnet;
