function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action = null,
  align = 'left',
  divider = true,
  className = '',
  as: HeadingTag = 'h2',
}) {
  const classes = [
    'ds-section-heading',
    align === 'center' ? 'ds-section-heading--center' : '',
    divider ? 'has-divider' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <div className="ds-section-heading__row">
        <div className="ds-section-heading__copy">
          {eyebrow && <span className="ds-section-heading__eyebrow">{eyebrow}</span>}
          <HeadingTag className="ds-section-heading__title">{title}</HeadingTag>
          {subtitle && <p className="ds-section-heading__subtitle">{subtitle}</p>}
        </div>
        {action && <div className="ds-section-heading__action">{action}</div>}
      </div>
    </div>
  );
}

export default SectionHeading;
