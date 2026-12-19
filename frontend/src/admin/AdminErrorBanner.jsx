import { AlertCircle, RefreshCw, LogIn } from 'lucide-react';

export default function AdminErrorBanner({
  error,
  isAuthError = false,
  onRetry,
  onReauth,
}) {
  if (!error) return null;

  return (
    <div className="moises-admin-error-banner" role="alert">
      <div className="moises-admin-error-banner__content">
        <AlertCircle size={18} aria-hidden="true" className="moises-admin-error-banner__icon" />
        <p className="moises-admin-error-banner__msg">{error}</p>
      </div>

      <div className="moises-admin-error-banner__actions">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="moises-admin-btn moises-admin-btn--ghost"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
        {isAuthError && onReauth && (
          <button
            type="button"
            onClick={onReauth}
            className="moises-admin-btn moises-admin-btn--primary"
          >
            <LogIn size={14} aria-hidden="true" />
            <span>Sign In Again</span>
          </button>
        )}
      </div>
    </div>
  );
}
