import { ToastContainer } from 'react-toastify';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const ICON_BY_TONE = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

export function ToastNotification({
  tone = 'info',
  surface = 'dark',
  title,
  message,
  onClose,
  className = '',
}) {
  const Icon = ICON_BY_TONE[tone] || Info;
  const classes = [
    'ds-toast',
    `ds-toast--${tone}`,
    surface === 'light' ? 'ds-toast--light' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role={tone === 'error' ? 'alert' : 'status'}>
      <div className="ds-toast__lead">
        <Icon size={17} strokeWidth={1.85} className="ds-toast__icon" aria-hidden="true" />
        <div>
          {title && <div className="ds-toast__title">{title}</div>}
          {message && <div className="ds-toast__message">{message}</div>}
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="ds-toast__close"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function AppToastContainer(props) {
  return (
    <ToastContainer
      position="top-right"
      autoClose={3000}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      pauseOnHover
      theme="dark"
      className="moises-toast-container"
      {...props}
    />
  );
}

export default ToastNotification;
