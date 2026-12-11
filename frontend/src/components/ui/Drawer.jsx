import { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import IconButton from './IconButton';

function Drawer({
  isOpen,
  onClose,
  title,
  side = 'right',
  children,
  footer = null,
  closeOnBackdrop = true,
  className = '',
}) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="ds-overlay-backdrop ds-overlay-backdrop--drawer"
      role="presentation"
      onClick={() => {
        if (closeOnBackdrop && onClose) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`ds-drawer ds-drawer--${side} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ds-drawer__header">
          {title ? (
            <h3 id={titleId} className="ds-drawer__title">
              {title}
            </h3>
          ) : (
            <span />
          )}
          {onClose && (
            <IconButton
              size="sm"
              variant="ghost"
              aria-label="Close drawer"
              onClick={onClose}
            >
              <X size={17} strokeWidth={1.75} />
            </IconButton>
          )}
        </div>

        <div className="ds-drawer__body">{children}</div>

        {footer && <div className="ds-drawer__footer">{footer}</div>}
      </aside>
    </div>
  );
}

export default Drawer;
