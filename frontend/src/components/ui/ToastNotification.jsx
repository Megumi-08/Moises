import { useSyncExternalStore } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Sparkles, X } from 'lucide-react';
import { defaultToastStore } from '../../lib/notify';

const ICON_BY_TONE = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Sparkles,
};

export function ToastNotification({
  tone = 'info',
  surface = 'dark',
  eyebrow,
  title,
  message,
  onClose,
  className = '',
}) {
  const Icon = ICON_BY_TONE[tone] || Sparkles;
  const classes = [
    'moises-toast-card',
    `moises-toast-card--${tone}`,
    surface === 'light' ? 'moises-toast-card--light' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role={tone === 'error' ? 'alert' : 'status'}>
      <div className="moises-toast-card__badge" aria-hidden="true">
        <Icon size={16} strokeWidth={1.85} />
      </div>

      <div className="moises-toast-card__content">
        {(eyebrow || title) && (
          <div className="moises-toast-card__eyebrow">{title || eyebrow}</div>
        )}
        {message && <div className="moises-toast-card__message">{message}</div>}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="moises-toast-card__close"
        >
          <X size={14} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

export function AppToastContainer() {
  const items = useSyncExternalStore(
    defaultToastStore.subscribe,
    defaultToastStore.getSnapshot,
    defaultToastStore.getSnapshot
  );

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <aside
      className="moises-toast-viewport"
      aria-label="Storefront notifications"
      aria-relevant="additions removals"
    >
      {items.map((item) => {
        const Icon = ICON_BY_TONE[item.tone] || Sparkles;
        const cardClasses = [
          'moises-toast-card',
          `moises-toast-card--${item.tone}`,
          item.exiting ? 'is-exiting' : 'is-entering',
          item.paused ? 'is-paused' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <div
            key={item.id}
            className={cardClasses}
            role={item.tone === 'error' ? 'alert' : 'status'}
            aria-live={item.tone === 'error' ? 'assertive' : 'polite'}
            onMouseEnter={() => defaultToastStore.pause(item.id)}
            onMouseLeave={() => defaultToastStore.resume(item.id)}
            onFocus={() => defaultToastStore.pause(item.id)}
            onBlur={() => defaultToastStore.resume(item.id)}
          >
            <div className="moises-toast-card__badge" aria-hidden="true">
              <Icon size={16} strokeWidth={1.9} />
            </div>

            <div className="moises-toast-card__content">
              <div className="moises-toast-card__eyebrow">
                {item.title || item.eyebrow}
              </div>
              <div className="moises-toast-card__message">{item.message}</div>
            </div>

            <button
              type="button"
              onClick={() => defaultToastStore.dismiss(item.id)}
              aria-label={`Dismiss ${item.eyebrow} notification`}
              className="moises-toast-card__close"
            >
              <X size={14} strokeWidth={2} />
            </button>

            {item.duration > 0 && (
              <span className="moises-toast-card__track" aria-hidden="true">
                <span className="moises-toast-card__progress" />
              </span>
            )}
          </div>
        );
      })}
    </aside>
  );
}

export default ToastNotification;
