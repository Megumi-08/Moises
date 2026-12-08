import { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import IconButton from './IconButton';

function Modal({
  isOpen,
  onClose,
  title,
  size = 'md',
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
      className="ds-overlay-backdrop ds-overlay-backdrop--center"
      role="presentation"
      onClick={() => {
        if (closeOnBackdrop && onClose) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`ds-modal ds-modal--${size} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || onClose) && (
          <div className="ds-modal__header">
            {title ? (
              <h3 id={titleId} className="ds-modal__title">
                {title}
              </h3>
            ) : (
              <span />
            )}
            {onClose && (
              <IconButton
                size="sm"
                variant="ghost"
                aria-label="Close modal"
                onClick={onClose}
              >
                <X size={16} strokeWidth={1.75} />
              </IconButton>
            )}
          </div>
        )}

        <div className="ds-modal__body">{children}</div>

        {footer && <div className="ds-modal__footer">{footer}</div>}
      </div>
    </div>
  );
}

export default Modal;
