import { type SubmitEvent, useEffect, useState } from 'react';

import { toApiError } from '../../../../hooks/useRequest';
import { toast } from '../../../../lib/toast.store';
import { catalogApi } from '../../../catalog/catalog.api';
import { useCustomerSearch } from '../../../customers/customers.hooks';
import { useEvents } from '../../../events/events.hooks';
import {
  buildUpdateOrderInput,
  computeEditTotals,
  type EditOrderValues,
  initialEditValues,
  validateEditOrder,
} from '../../order-form/edit-order.utils';
import {
  focusFirstErrorField,
  type OrderFormSectionKey,
  sectionWithFirstError,
  toFieldErrorMap,
} from '../../order-form/order-form.sections';
import { buildSectionSummaries } from '../../order-form/order-form.summaries';
import type { OrderFormErrors } from '../../order-form/order-form.validation';
import { ordersApi } from '../../orders.api';
import type { DeliveryMethod, OrderDetail, PaymentMethod } from '../../orders.types';
import { formatOrderNumber } from '../../orders.utils';
import { EDIT_ORDER_MESSAGES as M } from './edit-order.constants';
import type { EditableCatalogProduct, EditableOrderItem } from './EditOrderItemsSection';

/** Loads the menu once when the caller did not pass the products. */
function useCatalogProducts(provided: EditableCatalogProduct[]) {
  const [loaded, setLoaded] = useState<EditableCatalogProduct[]>([]);
  const hasProvided = provided.length > 0;

  useEffect(() => {
    if (hasProvided) return;
    let active = true;
    void catalogApi
      .getMenu()
      .then((menu) => {
        if (active) setLoaded(menu.map(({ id, name, price }) => ({ id, name, price })));
      })
      .catch(() => {
        // Existing items stay editable if the menu fails to load.
      });
    return () => {
      active = false;
    };
  }, [hasProvided]);

  return hasProvided ? provided : loaded;
}

const toEditableItems = (order: OrderDetail): EditableOrderItem[] =>
  order.items.map((item) => ({
    productId: item.productId,
    name: item.name,
    quantity: item.quantity,
    unitPrice: item.unitPrice ?? 0,
  }));

/** State, derived totals and submit of Editar pedido. */
export function useEditOrderForm(params: {
  order: OrderDetail;
  availableProducts: EditableCatalogProduct[];
  onUpdated: () => Promise<void> | void;
  onClose: () => void;
}) {
  const { order, onUpdated, onClose } = params;
  const hasFinancials = order.total !== undefined;
  const customerSearch = useCustomerSearch();
  const { events: activeEvents } = useEvents(true);
  const catalogProducts = useCatalogProducts(params.availableProducts);

  const [values, setValues] = useState<EditOrderValues>(() => initialEditValues(order));
  const [items, setItems] = useState<EditableOrderItem[]>(() => toEditableItems(order));
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState(order.customerPhone);
  const [openSection, setOpenSection] = useState<OrderFormSectionKey | null>(null);
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('CASH');
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<OrderFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totals = computeEditTotals(order, values, subtotal);
  const addableProducts = catalogProducts.filter(
    (product) => !items.some((item) => item.productId === product.id),
  );

  const summaries = buildSectionSummaries({
    selectedCombos: [],
    totalDiscount: totals.discount,
    discountReason: values.discounts.map((d) => d.reason).join(' · '),
    customerName: values.customerName,
    customerPhone: values.customerPhone,
    deliveryMethod: values.deliveryMethod,
    deliveryFeeAmount: totals.deliveryFee,
    scheduleMode: 'future',
    scheduledFor: values.scheduledFor,
  });

  // The order may belong to an event that is no longer active: keep it as an option.
  const eventFallback =
    order.eventId && !activeEvents.some((item) => item.id === order.eventId)
      ? { id: order.eventId, label: M.inactiveEvent }
      : undefined;
  const selectedEventName = values.eventId
    ? (activeEvents.find((item) => item.id === values.eventId)?.name ?? eventFallback?.label)
    : undefined;

  const update = (patch: Partial<EditOrderValues>, clear: string[] = []) => {
    setValues((curr) => ({ ...curr, ...patch }));
    if (clear.length > 0) {
      setFieldErrors((curr) => ({ ...curr, ...Object.fromEntries(clear.map((key) => [key, ''])) }));
    }
  };

  const showErrors = (errors: OrderFormErrors) => {
    setFieldErrors(errors);
    const section = sectionWithFirstError(errors);
    if (section) setOpenSection(section);
    focusFirstErrorField(errors);
  };

  const actions = {
    update,
    toggleSection: (key: OrderFormSectionKey) =>
      setOpenSection((curr) => (curr === key ? null : key)),
    changeDeliveryMethod: (method: DeliveryMethod) =>
      // Same as the checkout: pickup clears the delivery fields.
      update(
        method === 'PICKUP'
          ? { deliveryMethod: method, deliveryAddress: '', deliveryNotes: '', deliveryFee: '' }
          : { deliveryMethod: method },
        ['customerPhone', 'deliveryAddress', 'deliveryFee'],
      ),
    changePhone: (customerPhone: string) => {
      update({ customerPhone }, ['customerPhone']);
      setSelectedCustomerPhone(null);
    },
    selectCustomer: (phone: string) => {
      const customer = customerSearch.data?.data.find((item) => item.phone === phone);
      if (!customer) return;
      update({ customerPhone: customer.phone, customerName: customer.name ?? '' }, [
        'customerPhone',
        'customerName',
      ]);
      setSelectedCustomerPhone(customer.phone);
    },
    changeQuantity: (productId: string, delta: number) =>
      setItems((curr) =>
        curr.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.max(1, item.quantity + delta) }
            : item,
        ),
      ),
    removeItem: (productId: string) =>
      setItems((curr) =>
        curr.length <= 1 ? curr : curr.filter((item) => item.productId !== productId),
      ),
    addProduct: (productId: string) => {
      const selected = catalogProducts.find((product) => product.id === productId);
      if (!selected) return;
      setItems((curr) => [
        ...curr,
        { productId: selected.id, name: selected.name, quantity: 1, unitPrice: selected.price },
      ]);
    },
    setRefundMethod,
    setRefundConfirmed,
  };

  const close = () => {
    if (!isSubmitting) onClose();
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const errors = validateEditOrder(values, totals, hasFinancials);
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      return;
    }
    if (totals.isBelowPaid && !refundConfirmed) {
      setSubmitError(M.refundRequired);
      return;
    }

    setIsSubmitting(true);
    try {
      await ordersApi.update(
        order.id,
        buildUpdateOrderInput({
          values,
          totals,
          items: items.map(({ productId, quantity }) => ({ productId, quantity })),
          hasFinancials,
          eventChanged: values.eventId !== (order.eventId ?? ''),
          refundMethod,
        }),
      );
      await onUpdated();
      toast.success(M.updated(formatOrderNumber(order)));
      onClose();
    } catch (err: unknown) {
      const apiError = toApiError(err, M.updateFailed);
      setSubmitError(apiError.message);
      showErrors(toFieldErrorMap(apiError.fieldErrors));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    order,
    hasFinancials,
    customerSearch,
    activeEvents,
    values,
    items,
    subtotal,
    totals,
    addableProducts,
    summaries,
    eventFallback,
    selectedEventName,
    selectedCustomerPhone,
    openSection,
    refundMethod,
    refundConfirmed,
    fieldErrors,
    submitError,
    isSubmitting,
    actions,
    close,
    submit,
  };
}

export type EditOrderForm = ReturnType<typeof useEditOrderForm>;
