import { useRef } from 'react';

function SpotlightCard({
  children,
  className = '',
  style = {},
  spotlightColor = 'rgba(107, 76, 58, 0.12)',
}) {
  const cardRef = useRef(null);

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--spotlight-x', `${x}px`);
    el.style.setProperty('--spotlight-y', `${y}px`);
    el.style.setProperty('--spotlight-color', spotlightColor);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      className={`rb-spotlight-card ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

export default SpotlightCard;
