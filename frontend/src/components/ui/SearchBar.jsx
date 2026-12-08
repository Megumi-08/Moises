import { forwardRef } from 'react';
import { Search, X } from 'lucide-react';

const SearchBar = forwardRef(function SearchBar(
  {
    value,
    onChange,
    onSubmit,
    onClear,
    placeholder = 'Search pieces...',
    ariaLabel = 'Search products',
    compact = false,
    className = '',
    autoFocus = false,
  },
  ref
) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(value, e);
    }
  };

  return (
    <div className={`ds-search ${compact ? 'ds-search--compact' : ''} ${className}`}>
      <form onSubmit={handleSubmit} className="ds-search__form" role="search">
        <Search size={15} strokeWidth={1.75} className="ds-search__icon" aria-hidden="true" />
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-label={ariaLabel}
          autoFocus={autoFocus}
          className="ds-search__input"
        />
        {value && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="ds-search__clear"
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        )}
      </form>
    </div>
  );
});

export default SearchBar;
