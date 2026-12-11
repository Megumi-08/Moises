import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';

const Input = forwardRef(function Input(
  {
    label,
    hint,
    error,
    leftIcon = null,
    rightIcon = null,
    id,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const inputClasses = [
    'ds-input',
    leftIcon ? 'has-left-icon' : '',
    rightIcon ? 'has-right-icon' : '',
    error ? 'is-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`ds-field ${containerClassName}`}>
      {label && (
        <label htmlFor={inputId} className="ds-field__label">
          {label}
        </label>
      )}
      <div className="ds-field__control">
        {leftIcon && (
          <span className="ds-field__icon ds-field__icon--left" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          className={inputClasses}
          {...props}
        />
        {rightIcon && <span className="ds-field__icon ds-field__icon--right">{rightIcon}</span>}
      </div>
      {error ? (
        <span className="ds-field__error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      ) : (
        hint && <span className="ds-field__hint">{hint}</span>
      )}
    </div>
  );
});

export default Input;
