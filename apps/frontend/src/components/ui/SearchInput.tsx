import { Search, X } from 'lucide-react';
import { UI_MESSAGES } from './ui.messages';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
}

/** Standard search input with leading icon and inline clear action. */
export function SearchInput({
  value,
  onChange,
  placeholder = UI_MESSAGES.search,
  ariaLabel,
  className = '',
}: Readonly<SearchInputProps>) {
  return (
    <div className={`relative flex-1 ${className}`.trim()}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-10 pr-9 text-base text-on-surface shadow-sm transition-all placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary lg:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={UI_MESSAGES.clearSearch}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
