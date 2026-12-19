import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import StylistChatCore from './StylistChatCore';

const HIDDEN_ROUTE_PREFIXES = [
  '/ai-stylist',
  '/admin',
  '/login',
  '/register',
  '/checkout',
  '/order-success',
];

function AiStylistWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const shouldHide = HIDDEN_ROUTE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );
  const isProductPage = location.pathname.startsWith('/product/');

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (shouldHide) {
    return null;
  }

  return (
    <div
      className={`moises-stylist-widget-root ${isProductPage ? 'is-pdp-offset' : ''}`}
      data-lenis-prevent="true"
    >
      {open && (
        <>
          <div
            className="moises-stylist-widget__backdrop"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <section
            className="moises-stylist-widget__panel"
            role="dialog"
            aria-modal="false"
            aria-label="Moises AI Stylist Consultant"
          >
            <StylistChatCore
              mode="widget"
              onCloseWidget={() => setOpen(false)}
              onExpandToPage={() => {
                setOpen(false);
                navigate('/ai-stylist');
              }}
            />
          </section>
        </>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Moises AI Stylist' : 'Open Moises AI Stylist'}
        title={open ? 'Close AI Stylist' : 'Ask Moises AI Stylist'}
        className={`moises-stylist-fab ${open ? 'is-open' : ''}`}
      >
        {open ? (
          <X size={20} strokeWidth={1.8} />
        ) : (
          <Sparkles size={20} strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}

export default AiStylistWidget;
