import { useEffect, useRef, useState } from 'react';

/**
 * Uiverse-inspired animated Wishlist Heart Checkbox (waleedlh10/modern-moth-61)
 * Triggers pop & celebrate burst immediately and strictly on user heart press.
 */
function WishlistHeartButton({
  checked = false,
  onToggle,
  ariaLabel = 'Toggle wishlist',
  size = 'md',
  className = '',
}) {
  const [bursting, setBursting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleInputChange = (e) => {
    e.stopPropagation();
    const willBeChecked = !checked;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (willBeChecked) {
      if (bursting) {
        setBursting(false);
        requestAnimationFrame(() => {
          setBursting(true);
          timerRef.current = setTimeout(() => {
            setBursting(false);
          }, 620);
        });
      } else {
        setBursting(true);
        timerRef.current = setTimeout(() => {
          setBursting(false);
        }, 620);
      }
    } else {
      setBursting(false);
    }

    if (onToggle) onToggle(e);
  };

  return (
    <label
      className={`moises-heart-toggle moises-heart-toggle--${size} ${checked ? 'is-checked' : ''} ${bursting && checked ? 'is-animating' : ''} ${className}`}
      title={checked ? 'Remove from wishlist' : 'Save to wishlist'}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        className="moises-heart-toggle__input"
        checked={Boolean(checked)}
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        onChange={handleInputChange}
      />
      <span className="moises-heart-toggle__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="moises-heart-toggle__outline">
          <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Zm-3.585,18.4a2.973,2.973,0,0,1-3.83,0C4.947,16.006,2,11.87,2,8.967a4.8,4.8,0,0,1,4.5-5.05A4.8,4.8,0,0,1,11,8.967a1,1,0,0,0,2,0,4.8,4.8,0,0,1,4.5-5.05A4.8,4.8,0,0,1,22,8.967C22,11.87,19.053,16.006,13.915,20.313Z" />
        </svg>
        <svg viewBox="0 0 24 24" className="moises-heart-toggle__filled">
          <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Z" />
        </svg>
        <svg className="moises-heart-toggle__celebrate" width="100" height="100" viewBox="0 0 100 100">
          <polygon points="10,10 20,20" />
          <polygon points="10,50 20,50" />
          <polygon points="20,80 30,70" />
          <polygon points="90,10 80,20" />
          <polygon points="90,50 80,50" />
          <polygon points="80,80 70,70" />
        </svg>
      </span>
    </label>
  );
}

export default WishlistHeartButton;
