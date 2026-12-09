import { CalendarClock, Sparkles, Tag, Truck, User } from 'lucide-react';
import { useEffect, useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { catalogApi } from '../../catalog/catalog.api';
import { useCustomerSearch } from '../../customers/customers.hooks';
import { useEvents } from '../../events/events.hooks';
import { ordersApi } from '../orders.api';
import type { DeliveryMethod, OrderDetail, PaymentMethod } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import {
  buildUpdateOrderInput,
  computeEditTotals,
  type EditOrderValues,
  initialEditValues,
  validateEditOrder,
} from '../order-form/edit-order.utils';
import { ManualDiscountsEditor } from '../order-form/ManualDiscountsEditor';
import {
  focusFirstErrorField,
  type OrderFormSectionKey,
  sectionWithFirstError,
  toFieldErrorMap,
} from '../order-form/order-form.sections';
import { buildSectionSummaries } from '../order-form/order-form.summaries';
import type { OrderFormErrors } from '../order-form/order-form.validation';
import { OrderCustomerFields } from '../order-form/OrderCustomerFields';
import { OrderDeliveryFields } from '../order-form/OrderDeliveryFields';
import { OrderEventField } from '../order-form/OrderEventField';
import { OrderFormSection } from '../order-form/OrderFormSection';
import { OrderScheduleFields } from '../order-form/OrderScheduleFields';
import {
  EditOrderItemsSection,
  type EditableCatalogProduct,
  type EditableOrderItem,
} from './EditOrderItemsSection';
import { EditOrderRefundSection } from './EditOrderRefundSection';
import { EditOrderSummary } from './EditOrderSummary';

export type { EditableCatalogProduct };

interface EditOrderDialogProps {
  order: OrderDetail;
  /** Optional list of active catalog products to allow adding new items. */
  availableProducts?: EditableCatalogProduct[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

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

/**
 * Edit order: the same sections, order, labels and components as the Caja checkout
 * (docs/architecture/ui-patterns.md, section 5). The payment block becomes the new total
 * against what was paid; payments are recorded from "Cobrar".
 */
export function EditOrderDialog({
  order,
  availableProducts = [],
  onClose,
  onUpdated,
}: Readonly<EditOrderDialogProps>) {
  const hasFinancials = order.total !== undefined;
  const customerSearch = useCustomerSearch();
  const { events: activeEvents } = useEvents(true);
  const catalogProducts = useCatalogProducts(availableProducts);

  const [values, setValues] = useState<EditOrderValues>(() => initialEditValues(order));
  const [items, setItems] = useState<EditableOrderItem[]>(() =>
    order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice ?? 0,
    })),
  );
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

  const update = (patch: Partial<EditOrderValues>, clear: string[] = []) => {
    setValues((curr) => ({ ...curr, ...patch }));
    if (clear.length > 0) {
      setFieldErrors((curr) => ({ ...curr, ...Object.fromEntries(clear.map((key) => [key, ''])) }));
    }
  };

  const toggleSection = (key: OrderFormSectionKey) =>
    setOpenSection((curr) => (curr === key ? null : key));

  const handleDeliveryMethodChange = (method: DeliveryMethod) => {
    // Same as the checkout: pickup clears the delivery fields.
    update(
      method === 'PICKUP'
        ? { deliveryMethod: method, deliveryAddress: '', deliveryNotes: '', deliveryFee: '' }
        : { deliveryMethod: method },
      ['customerPhone', 'deliveryAddress', 'deliveryFee'],
    );
  };

  const handleSelectCustomer = (phone: string) => {
    const customer = customerSearch.data?.data.find((item) => item.phone === phone);
    if (!customer) return;
    update({ customerPhone: customer.phone, customerName: customer.name ?? '' }, [
      'customerPhone',
      'customerName',
    ]);
    setSelectedCustomerPhone(customer.phone);
  };

  const showErrors = (errors: OrderFormErrors) => {
    setFieldErrors(errors);
    const section = sectionWithFirstError(errors);
    if (section) setOpenSection(section);
    focusFirstErrorField(errors);
  };

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const errors = validateEditOrder(values, totals, hasFinancials);
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      return;
    }
    if (totals.isBelowPaid && !refundConfirmed) {
      setSubmitError('Debes confirmar la devolución del excedente antes de guardar.');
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
      toast.success(`Pedido ${formatOrderNumber(order)} actualizado.`);
      onClose();
    } catch (err: unknown) {
      const apiError = toApiError(err, 'No se pudo actualizar el pedido.');
      setSubmitError(apiError.message);
      showErrors(toFieldErrorMap(apiError.fieldErrors));
    } finally {
      setIsSubmitting(false);
    }
  };

  const { discountSummary, customerSummary, deliverySummary, scheduleSummary, hasCustomer } =
    buildSectionSummaries({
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

  const currentEventMissing =
    Boolean(order.eventId) && !activeEvents.some((item) => item.id === order.eventId);
  const eventFallback =
    currentEventMissing && order.eventId
      ? { id: order.eventId, label: 'Evento actual (ya no está activo)' }
      : undefined;
  const selectedEventName = values.eventId
    ? (activeEvents.find((item) => item.id === values.eventId)?.name ?? eventFallback?.label)
    : undefined;

  return (
    <Dialog title={`Editar pedido ${formatOrderNumber(order)}`} size="lg" onClose={handleClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
        <EditOrderItemsSection
          items={items}
          addableProducts={addableProducts}
          showPrices={hasFinancials}
          disabled={isSubmitting}
          onQuantityChange={(productId, delta) =>
            setItems((curr) =>
              curr.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: Math.max(1, item.quantity + delta) }
                  : item,
              ),
            )
          }
          onRemoveItem={(productId) =>
            setItems((curr) =>
              curr.length <= 1 ? curr : curr.filter((item) => item.productId !== productId),
            )
          }
          onAddProduct={(productId) => {
            const selected = catalogProducts.find((product) => product.id === productId);
            if (!selected) return;
            setItems((curr) => [
              ...curr,
              {
                productId: selected.id,
                name: selected.name,
                quantity: 1,
                unitPrice: selected.price,
              },
            ]);
          }}
        />

        <div className="space-y-2">
          {hasFinancials && (
            <OrderFormSection
              title="Combo o descuento"
              summary={discountSummary}
              icon={<Tag className="h-4 w-4" />}
              isOpen={openSection === 'discount'}
              onToggle={() => toggleSection('discount')}
              hasError={Boolean(fieldErrors.discount || fieldErrors.discountReason)}
              isHighlighted={totals.discount > 0}
            >
              <p className="mb-3 text-xs text-on-surface-variant">
                Los combos del pedido ya están incluidos en el descuento.
              </p>
              <ManualDiscountsEditor
                discounts={values.discounts}
                maxTotalDiscount={subtotal}
                onChange={(discounts) => update({ discounts }, ['discount', 'discountReason'])}
                disabled={isSubmitting}
                error={fieldErrors.discount || fieldErrors.discountReason}
              />
            </OrderFormSection>
          )}

          <OrderFormSection
            title="Cliente"
            summary={customerSummary}
            icon={<User className="h-4 w-4" />}
            isOpen={openSection === 'customer'}
            onToggle={() => toggleSection('customer')}
            hasError={Boolean(fieldErrors.customerPhone || fieldErrors.customerName)}
            isHighlighted={hasCustomer}
          >
            <OrderCustomerFields
              searchHook={customerSearch}
              phone={values.customerPhone}
              onPhoneChange={(customerPhone) => {
                update({ customerPhone }, ['customerPhone']);
                setSelectedCustomerPhone(null);
              }}
              name={values.customerName}
              onNameChange={(customerName) => update({ customerName })}
              selectedPhone={selectedCustomerPhone}
              onSelect={handleSelectCustomer}
              isPhoneRequired={values.deliveryMethod === 'DELIVERY'}
              errors={fieldErrors}
            />
          </OrderFormSection>

          <OrderFormSection
            title="Entrega"
            summary={deliverySummary}
            icon={<Truck className="h-4 w-4" />}
            isOpen={openSection === 'delivery'}
            onToggle={() => toggleSection('delivery')}
            hasError={Boolean(fieldErrors.deliveryAddress || fieldErrors.deliveryFee)}
            isHighlighted={values.deliveryMethod === 'DELIVERY'}
          >
            <OrderDeliveryFields
              method={values.deliveryMethod}
              onMethodChange={handleDeliveryMethodChange}
              address={values.deliveryAddress}
              onAddressChange={(deliveryAddress) =>
                update({ deliveryAddress }, ['deliveryAddress'])
              }
              notes={values.deliveryNotes}
              onNotesChange={(deliveryNotes) => update({ deliveryNotes })}
              fee={values.deliveryFee}
              onFeeChange={(deliveryFee) => update({ deliveryFee }, ['deliveryFee'])}
              errors={fieldErrors}
            />
          </OrderFormSection>

          <OrderFormSection
            title="Programación"
            summary={scheduleSummary}
            icon={<CalendarClock className="h-4 w-4" />}
            isOpen={openSection === 'schedule'}
            onToggle={() => toggleSection('schedule')}
            hasError={Boolean(fieldErrors.scheduledFor)}
            isHighlighted
          >
            <OrderScheduleFields
              mode="future"
              onModeChange={() => undefined}
              scheduledFor={values.scheduledFor}
              onScheduledForChange={(scheduledFor) => update({ scheduledFor }, ['scheduledFor'])}
              maxPrepTime={0}
              errors={fieldErrors}
              showModeSelector={false}
            />
          </OrderFormSection>

          {(activeEvents.length > 0 || eventFallback) && (
            <OrderFormSection
              title="Evento o feria"
              summary={selectedEventName ?? 'Sin evento asociado'}
              icon={<Sparkles className="h-4 w-4" />}
              isOpen={openSection === 'event'}
              onToggle={() => toggleSection('event')}
              hasError={Boolean(fieldErrors.eventId)}
              isHighlighted={Boolean(values.eventId)}
            >
              <OrderEventField
                events={activeEvents}
                selectedEventId={values.eventId}
                onChange={(eventId) => update({ eventId }, ['eventId'])}
                error={fieldErrors.eventId}
                fallbackOption={eventFallback}
              />
            </OrderFormSection>
          )}
        </div>

        {hasFinancials && (
          <EditOrderSummary
            subtotal={totals.subtotal}
            discount={totals.discount}
            deliveryFee={totals.deliveryFee}
            nextTotal={totals.nextTotal}
            confirmedPaid={totals.confirmedPaid}
            isBelowPaid={totals.isBelowPaid}
          />
        )}

        {totals.isBelowPaid && (
          <EditOrderRefundSection
            refundAmount={totals.refundAmount}
            refundMethod={refundMethod}
            refundConfirmed={refundConfirmed}
            disabled={isSubmitting}
            onMethodChange={setRefundMethod}
            onConfirmedChange={setRefundConfirmed}
          />
        )}

        <FormField id="edit-order-reason" label="Motivo del cambio (opcional)">
          {(aria) => (
            <input
              id="edit-order-reason"
              type="text"
              {...aria}
              disabled={isSubmitting}
              value={values.reason}
              onChange={(e) => update({ reason: e.target.value })}
              placeholder="Ej. El cliente agregó un producto o cambió la dirección"
              className={FORM_CONTROL_CLASS}
            />
          )}
        </FormField>

        {submitError && <InlineAlert message={submitError} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            loadingText="Guardando…"
          >
            Guardar cambios
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
