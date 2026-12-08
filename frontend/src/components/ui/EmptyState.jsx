function EmptyState({
  icon = null,
  title,
  description,
  action = null,
  secondaryAction = null,
  className = '',
}) {
  return (
    <div className={`ds-empty ${className}`}>
      {icon && (
        <div className="ds-empty__icon" aria-hidden="true">
          {icon}
        </div>
      )}
      <h3 className="ds-empty__title">{title}</h3>
      {description && <p className="ds-empty__desc">{description}</p>}
      {(action || secondaryAction) && (
        <div className="ds-empty__actions">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
