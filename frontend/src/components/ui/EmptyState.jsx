import { createElement, isValidElement } from 'react';
import Button from './Button';

function renderEmptyIcon(icon) {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  if (typeof icon === 'function' || typeof icon === 'object') {
    return createElement(icon, { size: 22, strokeWidth: 1.5 });
  }
  return icon;
}

function EmptyState({
  icon = null,
  title,
  description,
  action = null,
  actionLabel = '',
  onAction = null,
  secondaryAction = null,
  className = '',
}) {
  const resolvedAction =
    action ||
    (actionLabel && onAction ? (
      <Button variant="primary" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    ) : null);

  return (
    <div className={`ds-empty ${className}`}>
      {icon && (
        <div className="ds-empty__icon" aria-hidden="true">
          {renderEmptyIcon(icon)}
        </div>
      )}
      <h3 className="ds-empty__title">{title}</h3>
      {description && <p className="ds-empty__desc">{description}</p>}
      {(resolvedAction || secondaryAction) && (
        <div className="ds-empty__actions">
          {resolvedAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
