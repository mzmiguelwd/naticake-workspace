import { useState } from 'react';

import { toApiError } from '../../../../hooks/useRequest';
import { toast } from '../../../../lib/toast.store';
import { customersApi } from '../../customers.api';
import { CUSTOMERS_MESSAGES as M } from '../../customers.constants';
import type { UpdateCustomerInput } from '../../customers.types';

/** Editar cliente: dialog state and the update. A new phone moves the panel to that customer. */
export function useCustomerEdit(params: {
  phone: string;
  onPhoneChanged: (nextPhone: string) => void;
  onSameCustomerUpdated: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (input: UpdateCustomerInput) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await customersApi.update(params.phone, input);
      toast.success(M.updated);
      setIsOpen(false);
      params.onPhoneChanged(updated.phone);
      if (updated.phone === params.phone) params.onSameCustomerUpdated();
    } catch (err) {
      setError(toApiError(err, M.updateFailed).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isOpen,
    isSubmitting,
    error,
    open: () => {
      setError(null);
      setIsOpen(true);
    },
    close: () => {
      if (isSubmitting) return;
      setIsOpen(false);
      setError(null);
    },
    save: (input: UpdateCustomerInput) => void save(input),
  };
}
