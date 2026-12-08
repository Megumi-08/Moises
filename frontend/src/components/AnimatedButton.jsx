import { useRef } from 'react';
import gsap from 'gsap';
import Magnet from './reactbits/Magnet';

function AnimatedButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = '',
  style = {},
  magnetStrength = 0.28,
}) {
  const btnRef = useRef(null);
  const sheenRef = useRef(null);

  const handleEnter = () => {
    if (disabled) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    if (sheenRef.current) {
      gsap.fromTo(
        sheenRef.current,
        { xPercent: -120, opacity: 0.7 },
        { xPercent: 140, opacity: 0, duration: 0.55, ease: 'power2.out' }
      );
    }
  };

  const handleDown = () => {
    if (disabled || !btnRef.current) return;
    gsap.to(btnRef.current, { scale: 0.97, duration: 0.1, ease: 'power2.out' });
  };

  const handleUp = () => {
    if (disabled || !btnRef.current) return;
    gsap.to(btnRef.current, { scale: 1, duration: 0.2, ease: 'power3.out' });
  };

  return (
    <Magnet strength={magnetStrength} disabled={disabled}>
      <button
        ref={btnRef}
        type={type}
        disabled={disabled}
        onClick={onClick}
        onPointerEnter={handleEnter}
        onPointerDown={handleDown}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
        className={`moises-anim-btn moises-anim-btn--${variant} ${className}`}
        style={style}
      >
        <span ref={sheenRef} aria-hidden="true" className="moises-anim-btn__sheen" />
        <span className="moises-anim-btn__content">{children}</span>
      </button>
    </Magnet>
  );
}

export default AnimatedButton;
