import { Loader2, Search, X } from 'lucide-react';

interface CustomerSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  isSearching?: boolean;
  placeholder?: string;
  onClear?: () => void;
}

export function CustomerSearchInput({
  value,
  onChange,
  isSearching = false,
  placeholder = 'Buscar por tel├®fono o nombre...',
  onClear,
}: CustomerSearchInputProps) {
  return (
    <div className="relative flex items-center w-full">
      <div className="absolute left-3.5 flex items-center pointer-events-none text-on-surface-variant/70">
        {isSearching ? (
          <Loader2
            className="w-5 h-5 text-primary animate-spin"
            data-testid="search-spinner"
            aria-label="Buscando..."
          />
        ) : (
          <Search className="w-5 h-5" aria-hidden="true" />
        )}
      </div>

      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-surface-container-lowest border border-surface-variant/30 rounded-2xl py-3 pl-11 pr-10 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm transition-all"
        aria-label="Buscar clientes"
      />

      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            onClear?.();
          }}
          className="absolute right-3 p-1 rounded-full text-on-surface-variant/60 hover:text-on-surface hover:bg-surface-variant/20 transition-colors"
          aria-label="Limpiar b├║squeda"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
