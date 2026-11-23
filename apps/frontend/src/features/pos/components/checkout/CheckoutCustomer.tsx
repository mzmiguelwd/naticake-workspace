import { useState } from 'react';

import { CustomerCard } from '../../../customers/components/CustomerCard';
import { CustomerSearchInput } from '../../../customers/components/CustomerSearchInput';
import type { CustomerListItem } from '../../../customers/customers.types';

const DEFAULT_DIAL_CODE = '57';
const MAX_DIAL_CODE_DIGITS = 4;
const MAX_LOCAL_DIGITS = 14;
const MIN_SEARCH_LENGTH = 3;
const MAX_CUSTOMER_NAME_LENGTH = 120;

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
  isPhoneRequired: boolean;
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
  isPhoneRequired,
  errors,
}: Readonly<CheckoutCustomerProps>) {
  const [dialCode, setDialCode] = useState(DEFAULT_DIAL_CODE);

  // Strip the active dial code (with or without leading "+") to display only the local digits
  const normalizedPhoneDigits = phone.replace(/\D/g, '');
  const localNumber =
    dialCode && normalizedPhoneDigits.startsWith(dialCode)
      ? normalizedPhoneDigits.slice(dialCode.length)
      : normalizedPhoneDigits;

  const handleDialCodeChange = (rawValue: string) => {
    const nextCode = rawValue.replace(/\D/g, '').slice(0, MAX_DIAL_CODE_DIGITS);
    setDialCode(nextCode);

    if (localNumber) {
      onPhoneChange(nextCode ? `+${nextCode}${localNumber}` : `+${localNumber}`);
    }
  };

  const handleLocalNumberChange = (rawValue: string) => {
    const maxDigits = dialCode === DEFAULT_DIAL_CODE ? 10 : MAX_LOCAL_DIGITS;
    const onlyNumbers = rawValue.replace(/\D/g, '').slice(0, maxDigits);

    if (!onlyNumbers) {
      onPhoneChange('');
      return;
    }

    onPhoneChange(dialCode ? `+${dialCode}${onlyNumbers}` : `+${onlyNumbers}`);
  };

  return (
    <>
      <div>
        <h2 className="text-base font-bold text-on-surface">Datos del cliente</h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">
          {isPhoneRequired
            ? 'Busca un cliente registrado o ingresa uno nuevo.'
            : 'Busca un cliente, ingresa uno nuevo o déjalo vacío para venta general.'}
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
              searchHook.setSearch(val);
            } else {
              searchHook.setSearch(val);
            }
          }}
          isSearching={searchHook.isSearching}
          placeholder="Buscar (ej. 3001234567 o Juan)..."
        />

        {searchHook.search.trim().length >= MIN_SEARCH_LENGTH && (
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
              {isPhoneRequired ? 'Teléfono *' : 'Teléfono (Opcional)'}
            </label>
            <div className="flex overflow-hidden rounded-xl border border-surface-variant/40 bg-surface-container-lowest shadow-sm focus-within:border-primary">
              {/* Editable country dial code */}
              <div className="flex items-center border-r border-surface-variant/30 bg-surface-variant/10 pl-2.5 pr-1">
                <span
                  aria-hidden="true"
                  className="select-none text-sm font-bold text-on-surface-variant/70"
                >
                  +
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  aria-label="Indicativo de país"
                  maxLength={MAX_DIAL_CODE_DIGITS}
                  value={dialCode}
                  onChange={(e) => handleDialCodeChange(e.target.value)}
                  placeholder={DEFAULT_DIAL_CODE}
                  className="w-9 bg-transparent py-2.5 text-sm font-bold text-on-surface focus:outline-none"
                />
              </div>

              {/* Local phone number */}
              <input
                id="order-phone"
                type="tel"
                inputMode="numeric"
                required={isPhoneRequired}
                value={localNumber}
                onChange={(e) => handleLocalNumberChange(e.target.value)}
                placeholder={dialCode === DEFAULT_DIAL_CODE ? '300 123 4567' : 'Número local'}
                aria-invalid={Boolean(errors.customerPhone)}
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-on-surface focus:outline-none"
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
              maxLength={MAX_CUSTOMER_NAME_LENGTH}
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
