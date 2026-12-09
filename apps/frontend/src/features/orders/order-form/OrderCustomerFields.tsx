import { useState } from 'react';

import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { SearchInput } from '../../../components/ui/SearchInput';
import { CustomerCard } from '../../customers/components/CustomerCard';
import type { CustomerListItem } from '../../customers/customers.types';
import { CUSTOMER_NAME_MAX_LENGTH, ORDER_FORM_MESSAGES } from './order-form.constants';

const DEFAULT_DIAL_CODE = '57';
const MAX_DIAL_CODE_DIGITS = 4;
const MAX_LOCAL_DIGITS = 14;
const MIN_SEARCH_LENGTH = 3;

interface CustomerSearchState {
  search: string;
  setSearch: (value: string) => void;
  isSearching: boolean;
  error?: { message: string } | null;
  data?: {
    data: CustomerListItem[];
  } | null;
}

interface OrderCustomerFieldsProps {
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

export function OrderCustomerFields({
  searchHook,
  phone,
  onPhoneChange,
  name,
  onNameChange,
  selectedPhone,
  onSelect,
  isPhoneRequired,
  errors,
}: Readonly<OrderCustomerFieldsProps>) {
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
    <div className="space-y-4">
      <p className="text-xs text-on-surface-variant">
        {isPhoneRequired
          ? ORDER_FORM_MESSAGES.customer.hintRequired
          : ORDER_FORM_MESSAGES.customer.hintOptional}
      </p>

      <SearchInput
        value={searchHook.search.replace(/^\+57/, '')}
        onChange={(rawVal) => {
          const trimmed = rawVal.trimStart();
          const digitsOnly = trimmed.replace(/\s+/g, '');

          // Prepend +57 automatically when searching by local Colombian digits
          if (/^\d+$/.test(digitsOnly) && !digitsOnly.startsWith('57')) {
            searchHook.setSearch(`+57${digitsOnly}`);
            return;
          }

          searchHook.setSearch(trimmed);
        }}
        placeholder={ORDER_FORM_MESSAGES.customer.searchPlaceholder}
        ariaLabel={ORDER_FORM_MESSAGES.customer.searchLabel}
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
            <p className="rounded-xl border border-surface-variant/20 bg-surface-container-high/50 p-3 text-center text-xs font-medium text-on-surface-variant">
              {ORDER_FORM_MESSAGES.customer.notFound}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="order-phone"
          label={
            isPhoneRequired
              ? ORDER_FORM_MESSAGES.customer.phoneRequired
              : ORDER_FORM_MESSAGES.customer.phoneOptional
          }
          error={errors.customerPhone}
        >
          {(aria) => (
            <div className="flex overflow-hidden rounded-xl border border-surface-variant/40 bg-surface-container-lowest shadow-sm focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
              <div className="flex items-center border-r border-surface-variant/30 bg-surface-container-high/50 pl-2.5 pr-1">
                <span
                  aria-hidden="true"
                  className="select-none text-sm font-bold text-on-surface-variant/70"
                >
                  +
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  aria-label={ORDER_FORM_MESSAGES.customer.dialCodeLabel}
                  maxLength={MAX_DIAL_CODE_DIGITS}
                  value={dialCode}
                  onChange={(e) => handleDialCodeChange(e.target.value)}
                  placeholder={DEFAULT_DIAL_CODE}
                  className="w-9 bg-transparent py-2.5 text-base font-bold text-on-surface focus:outline-none"
                />
              </div>

              <input
                id="order-phone"
                type="tel"
                inputMode="numeric"
                {...aria}
                required={isPhoneRequired}
                value={localNumber}
                onChange={(e) => handleLocalNumberChange(e.target.value)}
                placeholder={
                  dialCode === DEFAULT_DIAL_CODE
                    ? ORDER_FORM_MESSAGES.customer.localPhonePlaceholder
                    : ORDER_FORM_MESSAGES.customer.localNumberPlaceholder
                }
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base text-on-surface focus:outline-none"
              />
            </div>
          )}
        </FormField>

        <FormField id="order-name" label={ORDER_FORM_MESSAGES.customer.name}>
          {(aria) => (
            <input
              id="order-name"
              type="text"
              {...aria}
              maxLength={CUSTOMER_NAME_MAX_LENGTH}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder={ORDER_FORM_MESSAGES.customer.namePlaceholder}
              className={FORM_CONTROL_CLASS}
            />
          )}
        </FormField>
      </div>
    </div>
  );
}
