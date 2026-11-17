import { CustomerCard } from '../../../customers/components/CustomerCard';
import { CustomerSearchInput } from '../../../customers/components/CustomerSearchInput';
import type { CustomerListItem } from '../../../customers/customers.types';

interface CustomerSearchState {
  search: string;
  setSearch: (value: string) => void;
  isSearching: boolean;
  error?: { message: string } | null;
  data?: {
    data: CustomerListItem[];
  } | null;
}

interface CheckoutCustomerProps {
  searchHook: CustomerSearchState;
  phone: string;
  onPhoneChange: (val: string) => void;
  name: string;
  onNameChange: (val: string) => void;
  selectedPhone: string | null;
  onSelect: (phone: string) => void;
  errors: Record<string, string>;
}

export function CheckoutCustomer({
  searchHook,
  phone,
  onPhoneChange,
  name,
  onNameChange,
  selectedPhone,
  onSelect,
  errors,
}: Readonly<CheckoutCustomerProps>) {
  return (
    <>
      <div>
        <h2 className="font-bold text-base text-on-surface">Datos del cliente</h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">
          Busca un cliente registrado o ingresa uno nuevo.
        </p>
      </div>
      <div className="space-y-4">
        <CustomerSearchInput
          value={searchHook.search.replace(/^\+57/, '')}
          onChange={(rawVal) => {
            const val = rawVal.trimStart();

            if (val === '') {
              searchHook.setSearch('');
            } else if (/^\d+$/.test(val)) {
              searchHook.setSearch(`+57${val}`);
            } else {
              searchHook.setSearch(val);
            }
          }}
          isSearching={searchHook.isSearching}
          placeholder="Buscar (ej. 3001234567 o Juan)..."
        />
        {searchHook.search.trim().length >= 3 && (
          <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
            {searchHook.error && <p className="text-xs text-error">{searchHook.error.message}</p>}
            {searchHook.data?.data.map((customer: CustomerListItem) => (
              <CustomerCard
                key={customer.phone}
                customer={customer}
                isSelected={selectedPhone === customer.phone}
                onSelect={onSelect}
              />
            ))}
            {!searchHook.isSearching && !searchHook.error && searchHook.data?.data.length === 0 && (
              <p className="rounded-xl border border-surface-variant/20 bg-surface-variant/10 p-3 text-center text-xs font-medium text-on-surface-variant">
                Cliente no encontrado. Se registrará como nuevo.
              </p>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
              htmlFor="order-phone"
            >
              Teléfono *
            </label>
            <div className="relative">
              {/* Prefijo visual fijo */}
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-on-surface-variant/70 select-none">
                +57
              </span>
              <input
                id="order-phone"
                type="tel"
                required
                maxLength={10}
                value={phone.replace('+57', '')}
                onChange={(e) => {
                  const onlyNumbers = e.target.value.replace(/\D/g, '');
                  if (onlyNumbers.length <= 10) {
                    onPhoneChange(onlyNumbers ? `+57${onlyNumbers}` : '');
                  }
                }}
                placeholder="300 123 4567"
                aria-invalid={Boolean(errors.customerPhone)}
                className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest py-2.5 pl-11 pr-3 text-sm text-on-surface shadow-sm focus:border-primary focus:outline-none"
              />
            </div>
            {errors.customerPhone && (
              <p className="mt-1 text-xs text-error">{errors.customerPhone}</p>
            )}
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
              htmlFor="order-name"
            >
              Nombre
            </label>
            <input
              id="order-name"
              type="text"
              maxLength={120}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Ej. Juan Pérez"
              className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface shadow-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </div>
    </>
  );
}
