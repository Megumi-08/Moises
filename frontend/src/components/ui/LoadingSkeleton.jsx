function LoadingSkeleton({
  variant = 'line',
  count = 1,
  width = '100%',
  height = '16px',
  className = '',
}) {
  if (variant === 'grid') {
    return (
      <div className={`ds-grid-shell ${className}`} aria-busy="true" aria-label="Loading products">
        <div className="ds-product-grid ds-product-grid--adaptive">
          {Array.from({ length: count }).map((_, idx) => (
            <div key={idx} className="ds-skeleton-card">
              <div className="ds-skeleton ds-skeleton-card__media" />
              <div className="ds-skeleton-card__body">
                <div className="ds-skeleton" style={{ width: '48%', height: '11px' }} />
                <div className="ds-skeleton" style={{ width: '88%', height: '16px' }} />
                <div className="ds-skeleton" style={{ width: '34%', height: '15px' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={`ds-skeleton-card ${className}`} aria-busy="true">
        <div className="ds-skeleton ds-skeleton-card__media" />
        <div className="ds-skeleton-card__body">
          <div className="ds-skeleton" style={{ width: '45%', height: '11px' }} />
          <div className="ds-skeleton" style={{ width: '85%', height: '16px' }} />
          <div className="ds-skeleton" style={{ width: '35%', height: '15px' }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width }} aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`ds-skeleton ${className}`}
          style={{
            width: idx === count - 1 && count > 1 ? '72%' : width,
            height,
          }}
        />
      ))}
    </div>
  );
}

export default LoadingSkeleton;
