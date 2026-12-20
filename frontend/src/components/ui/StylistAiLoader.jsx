/**
 * Uiverse-inspired animated AI Stylist morphing orb loader (andrew-manzyk/young-walrus-64)
 * Renders smoothly across all desktop, tablet, and mobile viewports without SVG mask clipping artifacts.
 */
function StylistAiLoader({ size = 0.4, label = 'Curating from Moises...' }) {
  const px = Math.round(92 * Number(size || 0.4));

  return (
    <div
      className="moises-ai-loader"
      style={{ '--loader-px': `${px}px` }}
      role="status"
      aria-label={label}
    >
      <span className="moises-ai-loader__core" aria-hidden="true" />
      <span className="moises-ai-loader__lobe moises-ai-loader__lobe--a" aria-hidden="true" />
      <span className="moises-ai-loader__lobe moises-ai-loader__lobe--b" aria-hidden="true" />
      <span className="moises-ai-loader__rim" aria-hidden="true" />
    </div>
  );
}

export default StylistAiLoader;
