function Badge({
  children,
  tone = 'neutral',
  inline = false,
  icon = null,
  className = '',
}) {
  const classes = [
    'ds-badge',
    `ds-badge--${tone}`,
    inline ? 'ds-badge--inline' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      {icon}
      <span>{children}</span>
    </span>
  );
}

export default Badge;
