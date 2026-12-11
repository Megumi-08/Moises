import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import IconButton from './IconButton';
import Drawer from './Drawer';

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
  className = '',
}) {
  const [scrolled, setScrolled] = useState(false);
  const progressBarRef = useRef(null);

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

  const getLinkClass = ({ isActive }) => `ds-nav__link ${isActive ? 'is-active' : ''}`;
  const getMobileLinkClass = ({ isActive }) =>
    `ds-mobile-nav__link ${isActive ? 'is-active' : ''}`;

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
                  aria-controls="moises-mobile-drawer"
                  onClick={onToggleMobile}
                  className="ds-nav__mobile-toggle"
                >
                  {mobileOpen ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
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

      {onCloseMobile && (
        <Drawer
          isOpen={mobileOpen}
          onClose={onCloseMobile}
          title="Menu"
          side="right"
          footer={mobileFooterSlot}
        >
          <div id="moises-mobile-drawer">
            {mobileTopSlot}
            <nav className="ds-mobile-nav" aria-label="Mobile navigation">
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={getMobileLinkClass}
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" className="ds-mobile-nav__arrow" />
                </NavLink>
              ))}
            </nav>
            {mobileQuickLinksSlot}
          </div>
        </Drawer>
      )}
    </>
  );
}

export default Navigation;
