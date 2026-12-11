import { forwardRef } from 'react';

const IconButton = forwardRef(function IconButton(
  {
    children,
    size = 'md',
    variant = 'surface',
    active = false,
    badgeCount = 0,
    type = 'button',
    className = '',
    ...props
  },
  ref
) {
  const classes = [
    'ds-icon-btn',
    `ds-icon-btn--${size}`,
    variant !== 'surface' ? `ds-icon-btn--${variant}` : '',
    active ? 'is-active' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} type={type} className={classes} {...props}>
      {children}
      {badgeCount > 0 && <span className="ds-icon-btn__count">{badgeCount}</span>}
    </button>
  );
});

export default IconButton;
