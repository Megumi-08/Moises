import { useEffect, useId, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import IconButton from './IconButton';

const PANEL_EXIT_MS = 220;

function Navigation({
  brand,
  links = [],
  actions = null,
  transparentOverHero = false,
  showScrollProgress = true,
  searchPanel = null,
  mobileOpen = false,
  onToggleMobile,
  onCloseMobile,
  mobileTopSlot = null,
  mobileQuickLinksSlot = null,
  mobileFooterSlot = null,
  mobileExtraLinks = [],
  className = '',
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuMounted, setMenuMounted] = useState(mobileOpen);
  const [menuPhase, setMenuPhase] = useState(mobileOpen ? 'open' : 'closed');
  const progressBarRef = useRef(null);
  const menuTitleId = useId();

  useEffect(() => {
    let rafId = null;

    const updateScrollState = () => {
      const scrollY = window.scrollY || 0;
      setScrolled(scrollY > 24);

      if (progressBarRef.current) {
        const docHeight =
          document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      rafId = null;
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    updateScrollState();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  useEffect(() => {
    let rafId = null;
    let timerId = null;

    if (mobileOpen) {
      rafId = window.requestAnimationFrame(() => {
        setMenuMounted(true);
        window.requestAnimationFrame(() => setMenuPhase('open'));
      });
    } else if (menuMounted) {
      rafId = window.requestAnimationFrame(() => setMenuPhase('closing'));
      timerId = window.setTimeout(() => {
        setMenuMounted(false);
        setMenuPhase('closed');
      }, PANEL_EXIT_MS);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [mobileOpen, menuMounted]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseMobile) {
        onCloseMobile();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const getLinkClass = ({ isActive }) => `ds-nav__link ${isActive ? 'is-active' : ''}`;
  const getMobileLinkClass = ({ isActive }) =>
    `bread-crumb-toggle-mobile-viewport__link ${isActive ? 'is-active' : ''}`;

  const headerClasses = [
    'ds-nav',
    transparentOverHero ? 'ds-nav--hero-transparent' : '',
    scrolled ? 'is-scrolled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <header className={headerClasses}>
        <div className="ds-nav__inner">
          <div className="ds-nav__brand">{brand}</div>

          <div className="ds-nav__right">
            <nav className="ds-nav__links" aria-label="Primary navigation">
              {links.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={getLinkClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="ds-nav__actions">
              {actions}
              {onToggleMobile && (
                <IconButton
                  size="md"
                  aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileOpen}
                  aria-controls="bread-crumb-toggle-mobile-viewport"
                  onClick={onToggleMobile}
                  className={`ds-nav__mobile-toggle bread-crumb-toggle-mobile-viewport__trigger ${
                    mobileOpen ? 'is-open' : ''
                  }`}
                >
                  <span className="bread-crumb-toggle-mobile-viewport__trigger-icon" aria-hidden="true">
                    {mobileOpen ? <X size={18} strokeWidth={1.85} /> : <Menu size={18} strokeWidth={1.85} />}
                  </span>
                </IconButton>
              )}
            </div>
          </div>
        </div>

        {searchPanel && <div className="ds-nav__search-tray">{searchPanel}</div>}

        {showScrollProgress && (
          <div className="ds-nav__progress-track" aria-hidden="true">
            <div ref={progressBarRef} className="ds-nav__progress-bar" />
          </div>
        )}
      </header>

      {onCloseMobile && menuMounted && (
        <div
          id="bread-crumb-toggle-mobile-viewport"
          data-lenis-prevent="true"
          className={`bread-crumb-toggle-mobile-viewport is-${menuPhase}`}
          role="presentation"
          onClick={onCloseMobile}
        >
          <div className="bread-crumb-toggle-mobile-viewport__backdrop" aria-hidden="true" />

          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={menuTitleId}
            className="bread-crumb-toggle-mobile-viewport__panel"
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bread-crumb-toggle-mobile-viewport__header">
              <div className="bread-crumb-toggle-mobile-viewport__brand">
                <span className="bread-crumb-toggle-mobile-viewport__logo" aria-hidden="true">
                  <img
                    src="/assets/images/Moises_Logo_on_a_Glossy_Halftone_Background_781176ec.png"
                    alt=""
                    className="bread-crumb-toggle-mobile-viewport__logo-img"
                  />
                </span>
                <span id={menuTitleId} className="bread-crumb-toggle-mobile-viewport__brand-name">
                  Moises
                </span>
              </div>

              <button
                type="button"
                aria-label="Close mobile menu"
                onClick={onCloseMobile}
                className="bread-crumb-toggle-mobile-viewport__close"
              >
                <X size={17} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {mobileTopSlot && (
              <div className="bread-crumb-toggle-mobile-viewport__search">{mobileTopSlot}</div>
            )}

            <div className="bread-crumb-toggle-mobile-viewport__scroll" data-lenis-prevent="true">
              <nav className="bread-crumb-toggle-mobile-viewport__nav" aria-label="Mobile navigation">
                {links.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    className={getMobileLinkClass}
                  >
                    <span>{item.label}</span>
                  </NavLink>
                ))}
                {mobileExtraLinks.map((extra) => (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => {
                      onCloseMobile();
                      if (extra.onClick) extra.onClick();
                    }}
                    className="bread-crumb-toggle-mobile-viewport__link"
                  >
                    <span>{extra.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            {(mobileQuickLinksSlot || mobileFooterSlot) && (
              <div className="bread-crumb-toggle-mobile-viewport__dock">
                {mobileQuickLinksSlot}
                {mobileFooterSlot}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

export default Navigation;
